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

  if p_decision is null
     or p_decision not in ('approved', 'rejected', 'revoked')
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

  if p_decision in ('approved', 'rejected') then
    if v_profile.status <> 'pending' then
      raise exception using errcode = 'P0001', message = 'membership_not_pending';
    end if;

    if p_decision = 'approved' then
      v_status := 'active'::public.membership_status;

      update public.member_profiles
      set status = v_status,
          approved_at = now(),
          approved_by = v_actor,
          rejected_at = null,
          rejected_by = null
      where id = p_member_id;
    else
      v_status := 'rejected'::public.membership_status;

      update public.member_profiles
      set status = v_status,
          rejected_at = now(),
          rejected_by = v_actor,
          approved_at = null,
          approved_by = null
      where id = p_member_id;
    end if;
  else
    if v_profile.status = 'revoked' then
      raise exception using errcode = 'P0001', message = 'membership_already_revoked';
    end if;

    v_status := 'revoked'::public.membership_status;

    update public.member_profiles
    set role = 'member',
        status = v_status
    where id = p_member_id;
  end if;

  insert into public.membership_decisions (
    member_id,
    decided_by,
    decision,
    reason
  )
  values (
    p_member_id,
    v_actor,
    p_decision,
    nullif(btrim(p_reason), '')
  );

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

  if exists (
    select 1
    from public.platform_bootstrap
    where singleton
  ) then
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
  on conflict (id) do nothing;

  if not found then
    raise exception using
      errcode = 'P0001',
      message = 'member_profile_already_exists';
  end if;

  insert into public.platform_bootstrap (singleton, super_admin_id)
  values (true, v_auth_user.id);

  insert into public.membership_audit_events (
    action,
    target_user_id
  )
  values (
    'super_admin_bootstrapped',
    v_auth_user.id
  );

  return v_auth_user.id;
end;
$$;