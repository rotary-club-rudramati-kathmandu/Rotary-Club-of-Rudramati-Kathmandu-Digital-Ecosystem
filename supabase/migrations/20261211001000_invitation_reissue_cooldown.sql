create index membership_audit_events_invitation_reissue_idx
  on public.membership_audit_events (invitation_id, created_at desc)
  where action = 'invitation_reissued';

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

  select invitation.email
  into v_email
  from public.membership_invitations as invitation
  where invitation.id = p_invitation_id
    and invitation.status in ('pending', 'expired')
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'invitation_not_reissuable';
  end if;

  select event.created_at
  into v_last_reissued_at
  from public.membership_audit_events as event
  where event.invitation_id = p_invitation_id
    and event.action = 'invitation_reissued'
  order by event.created_at desc
  limit 1;

  if v_last_reissued_at is not null
     and v_last_reissued_at > clock_timestamp() - interval '5 minutes' then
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

  insert into public.membership_audit_events (
    actor_id,
    action,
    invitation_id
  )
  values (
    v_actor,
    'invitation_reissued',
    p_invitation_id
  );

  return p_invitation_id;
end;
$$;
