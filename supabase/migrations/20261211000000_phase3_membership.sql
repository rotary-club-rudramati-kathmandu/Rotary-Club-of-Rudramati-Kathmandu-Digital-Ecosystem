create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated, service_role;

create type public.membership_role as enum (
  'member',
  'admin',
  'super_admin'
);

create type public.membership_status as enum (
  'pending',
  'active',
  'rejected',
  'revoked'
);

create type public.invitation_status as enum (
  'pending',
  'accepted',
  'expired',
  'revoked'
);

create type public.membership_decision as enum (
  'approved',
  'rejected',
  'revoked'
);

create table public.member_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text not null
    check (char_length(btrim(display_name)) between 1 and 120),
  role public.membership_role not null default 'member',
  status public.membership_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references auth.users (id) on delete set null,
  rejected_at timestamptz,
  rejected_by uuid references auth.users (id) on delete set null,
  constraint member_profiles_email_format
    check (
      email = lower(btrim(email))
      and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    ),
  constraint elevated_roles_must_be_active
    check (role = 'member' or status = 'active')
);

create unique index member_profiles_email_unique
  on public.member_profiles (lower(email));

create unique index member_profiles_single_super_admin
  on public.member_profiles (role)
  where role = 'super_admin' and status = 'active';

create table public.membership_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null
    check (
      email = lower(btrim(email))
      and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    ),
  token_hash text not null unique
    check (token_hash ~ '^[0-9a-f]{64}$'),
  status public.invitation_status not null default 'pending',
  delivery_status text not null default 'pending'
    check (delivery_status in ('pending', 'sent', 'failed')),
  expires_at timestamptz not null,
  created_by uuid not null references auth.users (id) on delete restrict,
  accepted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  delivered_at timestamptz,
  accepted_at timestamptz,
  revoked_at timestamptz,
  constraint invitation_delivery_timestamp_consistent
    check (
      (delivery_status = 'sent' and delivered_at is not null)
      or (delivery_status <> 'sent' and delivered_at is null)
    ),
  constraint invitation_acceptance_timestamp_consistent
    check (
      (status = 'accepted' and accepted_at is not null and accepted_by is not null)
      or (status <> 'accepted' and accepted_at is null and accepted_by is null)
    )
);

create unique index membership_invitations_one_pending_per_email
  on public.membership_invitations (lower(email))
  where status = 'pending';

create index membership_invitations_expiry_idx
  on public.membership_invitations (expires_at)
  where status = 'pending';

create table public.membership_decisions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.member_profiles (id) on delete cascade,
  decided_by uuid references auth.users (id) on delete set null,
  decision public.membership_decision not null,
  reason text
    check (reason is null or char_length(reason) <= 1000),
  created_at timestamptz not null default now()
);

create index membership_decisions_member_created_idx
  on public.membership_decisions (member_id, created_at desc);

create table public.membership_audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null
    check (
      action in (
        'invitation_created',
        'invitation_accepted',
        'invitation_delivery_failed',
        'invitation_delivery_sent',
        'invitation_reissued',
        'invitation_revoked',
        'member_approved',
        'member_rejected',
        'member_revoked',
        'admin_granted',
        'admin_revoked',
        'super_admin_bootstrapped',
        'super_admin_transferred'
      )
    ),
  target_user_id uuid references auth.users (id) on delete set null,
  invitation_id uuid references public.membership_invitations (id) on delete set null,
  details jsonb not null default '{}'::jsonb
    check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);

create index membership_audit_events_created_idx
  on public.membership_audit_events (created_at desc);

create table public.platform_bootstrap (
  singleton boolean primary key default true check (singleton),
  super_admin_id uuid not null references auth.users (id) on delete restrict,
  initialized_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger member_profiles_touch_updated_at
before update on public.member_profiles
for each row execute function private.touch_updated_at();

create trigger membership_invitations_touch_updated_at
before update on public.membership_invitations
for each row execute function private.touch_updated_at();

create or replace function private.current_membership_role()
returns public.membership_role
language sql
stable
security definer
set search_path = ''
as $$
  select profile.role
  from public.member_profiles as profile
  where profile.id = (select auth.uid())
    and profile.status = 'active';
$$;

create or replace function private.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    private.current_membership_role() in ('admin', 'super_admin'),
    false
  );
$$;

create or replace function private.is_active_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_membership_role() = 'super_admin';
$$;

revoke all on function private.touch_updated_at() from public, anon, authenticated;
revoke all on function private.current_membership_role() from public, anon;
revoke all on function private.is_active_admin() from public, anon;
revoke all on function private.is_active_super_admin() from public, anon;
grant execute on function private.current_membership_role() to authenticated, service_role;
grant execute on function private.is_active_admin() to authenticated, service_role;
grant execute on function private.is_active_super_admin() to authenticated, service_role;

alter table public.member_profiles enable row level security;
alter table public.membership_invitations enable row level security;
alter table public.membership_decisions enable row level security;
alter table public.membership_audit_events enable row level security;
alter table public.platform_bootstrap enable row level security;

revoke all on table
  public.member_profiles,
  public.membership_invitations,
  public.membership_decisions,
  public.membership_audit_events,
  public.platform_bootstrap
from public, anon, authenticated;

grant select on public.member_profiles to authenticated;
grant update (display_name) on public.member_profiles to authenticated;
grant select (
  id,
  email,
  status,
  delivery_status,
  expires_at,
  created_by,
  created_at,
  delivered_at
) on public.membership_invitations to authenticated;
grant select on public.membership_decisions to authenticated;
grant select on public.membership_audit_events to authenticated;

create policy member_profiles_read_self_or_admin
on public.member_profiles
for select
to authenticated
using (id = (select auth.uid()) or (select private.is_active_admin()));

create policy member_profiles_update_own_name
on public.member_profiles
for update
to authenticated
using (
  id = (select auth.uid())
  and status in ('pending', 'active')
)
with check (
  id = (select auth.uid())
  and status in ('pending', 'active')
);

create policy membership_invitations_read_admin
on public.membership_invitations
for select
to authenticated
using ((select private.is_active_admin()));

create policy membership_decisions_read_member_or_admin
on public.membership_decisions
for select
to authenticated
using (
  member_id = (select auth.uid())
  or (select private.is_active_admin())
);

create policy membership_audit_events_read_admin
on public.membership_audit_events
for select
to authenticated
using ((select private.is_active_admin()));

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

  if exists (
    select 1
    from public.member_profiles as profile
    where lower(profile.email) = v_email
  ) or exists (
    select 1
    from auth.users as auth_user
    where lower(auth_user.email) = v_email
  ) then
    raise exception using errcode = '23505', message = 'account_already_exists';
  end if;

  update public.membership_invitations
  set status = 'expired'
  where lower(email) = v_email
    and status = 'pending'
    and expires_at <= now();

  insert into public.membership_invitations (
    email,
    token_hash,
    expires_at,
    created_by
  )
  values (
    v_email,
    p_token_hash,
    p_expires_at,
    v_actor
  )
  returning id into v_invitation_id;

  insert into public.membership_audit_events (
    actor_id,
    action,
    invitation_id
  )
  values (
    v_actor,
    'invitation_created',
    v_invitation_id
  );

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

create or replace function public.revoke_membership_invitation(
  p_invitation_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  update public.membership_invitations
  set status = 'revoked',
      revoked_at = now()
  where id = p_invitation_id
    and status = 'pending';

  if not found then
    raise exception using errcode = 'P0001', message = 'invitation_not_revocable';
  end if;

  insert into public.membership_audit_events (
    actor_id,
    action,
    invitation_id
  )
  values (
    v_actor,
    'invitation_revoked',
    p_invitation_id
  );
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

  insert into public.membership_audit_events (
    action,
    invitation_id
  )
  values (
    case when p_sent then 'invitation_delivery_sent' else 'invitation_delivery_failed' end,
    p_invitation_id
  );
end;
$$;

create or replace function public.find_unconfirmed_auth_user_id(
  p_email text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if auth.role() <> 'service_role' then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  select auth_user.id
  into v_user_id
  from auth.users as auth_user
  where lower(auth_user.email) = lower(btrim(p_email))
    and auth_user.email_confirmed_at is null
  limit 1;

  return v_user_id;
end;
$$;

create or replace function public.find_auth_user_id(
  p_email text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if auth.role() <> 'service_role' then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  select auth_user.id
  into v_user_id
  from auth.users as auth_user
  where lower(auth_user.email) = lower(btrim(p_email))
  limit 1;

  return v_user_id;
end;
$$;

create or replace function public.validate_membership_invitation(
  p_token_hash text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_status text;
begin
  if auth.uid() is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    return 'invalid';
  end if;

  select lower(auth_user.email)
  into v_email
  from auth.users as auth_user
  where auth_user.id = auth.uid()
    and auth_user.email_confirmed_at is not null;

  if v_email is null then
    return 'invalid';
  end if;

  select case
    when invitation.status = 'accepted' then 'used'
    when invitation.status = 'revoked' then 'revoked'
    when invitation.status = 'expired' or invitation.expires_at <= now() then 'expired'
    when invitation.status = 'pending' and invitation.delivery_status <> 'sent' then 'unavailable'
    else 'valid'
  end
  into v_status
  from public.membership_invitations as invitation
  where invitation.token_hash = p_token_hash
    and lower(invitation.email) = v_email;

  return coalesce(v_status, 'invalid');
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

  insert into public.member_profiles (
    id,
    email,
    display_name,
    role,
    status
  )
  values (
    v_user_id,
    v_email,
    btrim(p_display_name),
    'member',
    'pending'
  );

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
  values (
    v_user_id,
    'invitation_accepted',
    v_user_id,
    v_invitation.id
  );

  return 'pending'::public.membership_status;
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
        status = v_status,
        approved_at = null,
        approved_by = null,
        rejected_at = null,
        rejected_by = null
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

create or replace function public.grant_admin_role(
  p_member_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not private.is_active_super_admin() then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  if p_member_id = v_actor then
    raise exception using errcode = '22023', message = 'invalid_target';
  end if;

  update public.member_profiles
  set role = 'admin'
  where id = p_member_id
    and role = 'member'
    and status = 'active';

  if not found then
    raise exception using errcode = 'P0001', message = 'member_not_promotable';
  end if;

  insert into public.membership_audit_events (
    actor_id,
    action,
    target_user_id
  )
  values (
    v_actor,
    'admin_granted',
    p_member_id
  );
end;
$$;

create or replace function public.revoke_admin_role(
  p_member_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not private.is_active_super_admin() then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  if p_member_id = v_actor then
    raise exception using errcode = '22023', message = 'transfer_super_admin_first';
  end if;

  update public.member_profiles
  set role = 'member'
  where id = p_member_id
    and role = 'admin'
    and status = 'active';

  if not found then
    raise exception using errcode = 'P0001', message = 'admin_not_revocable';
  end if;

  insert into public.membership_audit_events (
    actor_id,
    action,
    target_user_id
  )
  values (
    v_actor,
    'admin_revoked',
    p_member_id
  );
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

create or replace function public.transfer_super_admin(
  p_new_super_admin_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not private.is_active_super_admin() then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  if p_new_super_admin_id = v_actor then
    raise exception using errcode = '22023', message = 'invalid_target';
  end if;

  perform 1
  from public.platform_bootstrap
  where singleton
    and super_admin_id = v_actor
  for update;

  if not found then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  update public.member_profiles
  set role = 'admin'
  where id = v_actor
    and role = 'super_admin'
    and status = 'active';

  update public.member_profiles
  set role = 'super_admin'
  where id = p_new_super_admin_id
    and role = 'admin'
    and status = 'active';

  if not found then
    raise exception using errcode = 'P0001', message = 'active_admin_required';
  end if;

  update public.platform_bootstrap
  set super_admin_id = p_new_super_admin_id,
      updated_at = now()
  where singleton;

  insert into public.membership_audit_events (
    actor_id,
    action,
    target_user_id
  )
  values (
    v_actor,
    'super_admin_transferred',
    p_new_super_admin_id
  );
end;
$$;

revoke all on function public.create_membership_invitation(text, text, timestamptz) from public, anon;
revoke all on function public.reissue_membership_invitation(uuid, text, timestamptz) from public, anon;
revoke all on function public.revoke_membership_invitation(uuid) from public, anon;
revoke all on function public.set_invitation_delivery_status(uuid, boolean) from public, anon, authenticated;
revoke all on function public.find_unconfirmed_auth_user_id(text) from public, anon, authenticated;
revoke all on function public.find_auth_user_id(text) from public, anon, authenticated;
revoke all on function public.validate_membership_invitation(text) from public, anon;
revoke all on function public.accept_membership_invitation(text, text) from public, anon;
revoke all on function public.decide_membership(uuid, public.membership_decision, text) from public, anon;
revoke all on function public.grant_admin_role(uuid) from public, anon;
revoke all on function public.revoke_admin_role(uuid) from public, anon;
revoke all on function public.bootstrap_super_admin(uuid, text) from public, anon, authenticated;
revoke all on function public.transfer_super_admin(uuid) from public, anon;

grant execute on function public.create_membership_invitation(text, text, timestamptz) to authenticated;
grant execute on function public.reissue_membership_invitation(uuid, text, timestamptz) to authenticated;
grant execute on function public.revoke_membership_invitation(uuid) to authenticated;
grant execute on function public.set_invitation_delivery_status(uuid, boolean) to service_role;
grant execute on function public.find_unconfirmed_auth_user_id(text) to service_role;
grant execute on function public.find_auth_user_id(text) to service_role;
grant execute on function public.validate_membership_invitation(text) to authenticated;
grant execute on function public.accept_membership_invitation(text, text) to authenticated;
grant execute on function public.decide_membership(uuid, public.membership_decision, text) to authenticated;
grant execute on function public.grant_admin_role(uuid) to authenticated;
grant execute on function public.revoke_admin_role(uuid) to authenticated;
grant execute on function public.bootstrap_super_admin(uuid, text) to service_role;
grant execute on function public.transfer_super_admin(uuid) to authenticated;