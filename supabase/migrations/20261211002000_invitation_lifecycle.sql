-- Phase 3 invitation lifecycle corrections.
--
-- 1. An invitation may target a confirmed Auth user, a rejected membership, or
--    a revoked membership. Pending and active memberships stay blocked.
-- 2. Accepting an invitation re-registers a rejected or revoked membership as
--    pending instead of failing on the primary key.
-- 3. A reissue whose email delivery fails does not start the five-minute
--    cooldown.
-- 4. Revoking a membership clears stale approval and rejection metadata.
-- 5. Bootstrap and per-email invitation writes take a transaction lock, so
--    concurrent requests cannot interleave.

create or replace function public.create_membership_invitation(
  p_email text,
  p_token_hash text,
  p_expires_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_email text := lower(btrim(p_email));
  v_invitation_id uuid;
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  if v_email is null
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or char_length(v_email) > 254
     or p_token_hash is null
     or p_token_hash !~ '^[0-9a-f]{64}$'
     or p_expires_at is null
     or p_expires_at <= now()
     or p_expires_at > now() + interval '30 days' then
    raise exception using errcode = '22023', message = 'invalid_invitation';
  end if;

  -- One writer per email address.
  perform pg_advisory_xact_lock(hashtextextended(v_email, 0));

  -- Block only memberships that already grant, or may later grant, access.
  if exists (
    select 1
    from public.member_profiles as profile
    where lower(profile.email) = v_email
      and (profile.status in ('pending', 'active') or profile.role <> 'member')
  ) then
    raise exception using errcode = '23505', message = 'account_already_exists';
  end if;

  update public.membership_invitations
  set status = 'expired'
  where lower(email) = v_email
    and status = 'pending'
    and expires_at <= now();

  if exists (
    select 1
    from public.membership_invitations as invitation
    where lower(invitation.email) = v_email
      and invitation.status = 'pending'
  ) then
    raise exception using errcode = 'P0001', message = 'invitation_already_pending';
  end if;

  insert into public.membership_invitations (email, token_hash, expires_at, created_by)
  values (v_email, p_token_hash, p_expires_at, v_actor)
  returning id into v_invitation_id;

  insert into public.membership_audit_events (actor_id, action, invitation_id)
  values (v_actor, 'invitation_created', v_invitation_id);

  return v_invitation_id;
end;
$$;

create or replace function public.reissue_membership_invitation(
  p_invitation_id uuid,
  p_token_hash text,
  p_expires_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_email text;
  v_delivery_status text;
  v_last_reissued_at timestamptz;
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  if p_token_hash is null
     or p_token_hash !~ '^[0-9a-f]{64}$'
     or p_expires_at is null
     or p_expires_at <= now()
     or p_expires_at > now() + interval '30 days' then
    raise exception using errcode = '22023', message = 'invalid_invitation';
  end if;

  select invitation.email, invitation.delivery_status
  into v_email, v_delivery_status
  from public.membership_invitations as invitation
  where invitation.id = p_invitation_id
    and invitation.status in ('pending', 'expired')
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'invitation_not_reissuable';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(lower(v_email), 0));

  select event.created_at
  into v_last_reissued_at
  from public.membership_audit_events as event
  where event.invitation_id = p_invitation_id
    and event.action = 'invitation_reissued'
  order by event.created_at desc
  limit 1;

  -- Only a delivered reissue starts the cooldown. A failed delivery leaves
  -- delivery_status = 'failed' so the administrator can retry at once.
  if v_last_reissued_at is not null
     and v_last_reissued_at > clock_timestamp() - interval '5 minutes'
     and v_delivery_status <> 'failed' then
    raise exception using
      errcode = 'P0001',
      message = 'invitation_reissue_cooldown';
  end if;

  if exists (
    select 1
    from public.member_profiles as profile
    where lower(profile.email) = lower(v_email)
  ) then
    raise exception using errcode = '23505', message = 'account_already_exists';
  end if;

  update public.membership_invitations
  set token_hash = p_token_hash,
      status = 'pending',
      delivery_status = 'pending',
      expires_at = p_expires_at,
      delivered_at = null,
      accepted_at = null,
      accepted_by = null,
      revoked_at = null
  where id = p_invitation_id;

  insert into public.membership_audit_events (actor_id, action, invitation_id)
  values (v_actor, 'invitation_reissued', p_invitation_id);

  return p_invitation_id;
end;
$$;

create or replace function public.set_invitation_delivery_status(
  p_invitation_id uuid,
  p_sent boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  update public.membership_invitations
  set delivery_status = case when p_sent then 'sent' else 'failed' end,
      delivered_at = case when p_sent then now() else null end
  where id = p_invitation_id
    and status = 'pending';

  if not found then
    raise exception using errcode = 'P0001', message = 'invitation_not_deliverable';
  end if;

  insert into public.membership_audit_events (action, invitation_id)
  values (
    case when p_sent then 'invitation_delivery_sent' else 'invitation_delivery_failed' end,
    p_invitation_id
  );
end;
$$;

create or replace function public.accept_membership_invitation(
  p_token_hash text,
  p_display_name text
)
returns public.membership_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_existing_id uuid;
  v_existing_status public.membership_status;
  v_invitation public.membership_invitations%rowtype;
begin
  if v_user_id is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '42501', message = 'invitation_invalid';
  end if;

  if char_length(btrim(p_display_name)) not between 1 and 120 then
    raise exception using errcode = '22023', message = 'invalid_display_name';
  end if;

  select lower(auth_user.email)
  into v_email
  from auth.users as auth_user
  where auth_user.id = v_user_id
    and auth_user.email_confirmed_at is not null;

  if v_email is null then
    raise exception using errcode = '42501', message = 'email_not_verified';
  end if;

  select invitation.*
  into v_invitation
  from public.membership_invitations as invitation
  where invitation.token_hash = p_token_hash
    and lower(invitation.email) = v_email
    and invitation.status = 'pending'
    and invitation.delivery_status = 'sent'
    and invitation.expires_at > now()
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'invitation_invalid';
  end if;

  select profile.id, profile.status
  into v_existing_id, v_existing_status
  from public.member_profiles as profile
  where lower(profile.email) = v_email
  for update;

  -- The email may belong to one Auth user only.
  if v_existing_id is not null and v_existing_id <> v_user_id then
    raise exception using errcode = '23505', message = 'account_already_exists';
  end if;

  if v_existing_status in ('pending', 'active') then
    raise exception using errcode = '23505', message = 'account_already_exists';
  end if;

  -- Rejected and revoked memberships rejoin as pending and are reviewed again.
  insert into public.member_profiles (id, email, display_name, role, status)
  values (v_user_id, v_email, btrim(p_display_name), 'member', 'pending')
  on conflict (id) do update
  set email = excluded.email,
      display_name = excluded.display_name,
      role = 'member',
      status = 'pending',
      approved_at = null,
      approved_by = null,
      rejected_at = null,
      rejected_by = null
  where public.member_profiles.status in ('rejected', 'revoked');

  update public.membership_invitations
  set status = 'accepted',
      accepted_by = v_user_id,
      accepted_at = now()
  where id = v_invitation.id;

  insert into public.membership_audit_events (
    actor_id,
    action,
    target_user_id,
    invitation_id
  )
  values (v_user_id, 'invitation_accepted', v_user_id, v_invitation.id);

  return 'pending';
end;
$$;

create or replace function public.decide_membership(
  p_member_id uuid,
  p_decision public.membership_decision,
  p_reason text default null
)
returns public.membership_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_actor_role public.membership_role := private.current_membership_role();
  v_profile public.member_profiles%rowtype;
  v_status public.membership_status;
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  if p_member_id = v_actor then
    raise exception using errcode = '42501', message = 'self_approval_forbidden';
  end if;

  if p_decision not in ('approved', 'rejected', 'revoked')
     or (p_reason is not null and char_length(p_reason) > 1000) then
    raise exception using errcode = '22023', message = 'invalid_decision';
  end if;

  select profile.*
  into v_profile
  from public.member_profiles as profile
  where profile.id = p_member_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'member_not_found';
  end if;

  if v_profile.role <> 'member' and v_actor_role <> 'super_admin' then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  if p_decision = 'revoked' then
    if v_profile.status = 'revoked' then
      raise exception using errcode = 'P0001', message = 'membership_already_revoked';
    end if;
    v_status := 'revoked';
  elsif v_profile.status <> 'pending' then
    raise exception using errcode = 'P0001', message = 'membership_not_pending';
  else
    v_status := (case p_decision when 'approved' then 'active' else 'rejected' end)::public.membership_status;
  end if;

  -- Each decision keeps only its own metadata; a revoke clears both sides.
  update public.member_profiles
  set role = case when p_decision = 'revoked' then 'member' else role end,
      status = v_status,
      approved_at = case when p_decision = 'approved' then now() else null end,
      approved_by = case when p_decision = 'approved' then v_actor else null end,
      rejected_at = case when p_decision = 'rejected' then now() else null end,
      rejected_by = case when p_decision = 'rejected' then v_actor else null end
  where id = p_member_id;

  insert into public.membership_decisions (member_id, decided_by, decision, reason)
  values (p_member_id, v_actor, p_decision, nullif(btrim(p_reason), ''));

  insert into public.membership_audit_events (
    actor_id,
    action,
    target_user_id,
    details
  )
  values (
    v_actor,
    case p_decision
      when 'approved' then 'member_approved'
      when 'rejected' then 'member_rejected'
      else 'member_revoked'
    end,
    p_member_id,
    jsonb_build_object('status', v_status)
  );

  return v_status;
end;
$$;

create or replace function public.bootstrap_super_admin(
  p_user_id uuid,
  p_email text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
  v_auth_user auth.users%rowtype;
begin
  if auth.role() <> 'service_role' then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  -- Serialize concurrent bootstrap attempts.
  perform pg_advisory_xact_lock(hashtextextended('platform_bootstrap', 0));

  if exists (select 1 from public.platform_bootstrap where singleton) then
    raise exception using errcode = 'P0001', message = 'bootstrap_already_completed';
  end if;

  select auth_user.*
  into v_auth_user
  from auth.users as auth_user
  where auth_user.id = p_user_id
    and lower(auth_user.email) = v_email
    and auth_user.email_confirmed_at is not null
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'verified_account_required';
  end if;

  insert into public.member_profiles (
    id,
    email,
    display_name,
    role,
    status,
    approved_at
  )
  values (
    v_auth_user.id,
    v_email,
    left(coalesce(
      nullif(btrim(v_auth_user.raw_user_meta_data ->> 'full_name'), ''),
      split_part(v_email, '@', 1)
    ), 120),
    'super_admin',
    'active',
    now()
  )
  on conflict (id) do update
  set email = excluded.email,
      role = 'super_admin',
      status = 'active',
      approved_at = now(),
      approved_by = null;

  insert into public.platform_bootstrap (singleton, super_admin_id)
  values (true, v_auth_user.id);

  insert into public.membership_audit_events (action, target_user_id)
  values ('super_admin_bootstrapped', v_auth_user.id);

  return v_auth_user.id;
end;
$$;

revoke all on function public.create_membership_invitation(text, text, timestamptz) from public, anon;
revoke all on function public.reissue_membership_invitation(uuid, text, timestamptz) from public, anon;
revoke all on function public.set_invitation_delivery_status(uuid, boolean) from public, anon, authenticated;
revoke all on function public.accept_membership_invitation(text, text) from public, anon;
revoke all on function public.decide_membership(uuid, public.membership_decision, text) from public, anon;
revoke all on function public.bootstrap_super_admin(uuid, text) from public, anon, authenticated;

grant execute on function public.create_membership_invitation(text, text, timestamptz) to authenticated;
grant execute on function public.reissue_membership_invitation(uuid, text, timestamptz) to authenticated;
grant execute on function public.set_invitation_delivery_status(uuid, boolean) to service_role;
grant execute on function public.accept_membership_invitation(text, text) to authenticated;
grant execute on function public.decide_membership(uuid, public.membership_decision, text) to authenticated;
grant execute on function public.bootstrap_super_admin(uuid, text) to service_role;
