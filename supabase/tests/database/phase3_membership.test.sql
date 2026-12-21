begin;

select plan(40);

-- A local development database can already contain accounts from manual
-- testing, including a bootstrapped Super Admin. Clear the membership state
-- inside this transaction so the suite is repeatable. The final rollback
-- restores the developer's local data. Do not run this file against a
-- hosted/production Supabase database outside a controlled local test flow.
delete from public.platform_bootstrap;
delete from public.membership_decisions;
delete from public.membership_audit_events;
delete from public.membership_invitations;
delete from public.member_profiles;
delete from auth.users
where email in (
  'superadmin@example.org',
  'member@example.org',
  'unauthorized@example.org'
)
or id in (
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000003'
);

insert into auth.users (
  id,
  email,
  email_confirmed_at,
  raw_user_meta_data
)
values (
  '00000000-0000-4000-8000-000000000001',
  'superadmin@example.org',
  now(),
  '{}'::jsonb
);

set local request.jwt.claim.role = 'service_role';
set local role service_role;

select is(
  public.bootstrap_super_admin(
    '00000000-0000-4000-8000-000000000001',
    'superadmin@example.org'
  )::text,
  '00000000-0000-4000-8000-000000000001',
  'a verified Auth user can bootstrap the first Super Admin'
);

select throws_ok(
  $$select public.bootstrap_super_admin(
      '00000000-0000-4000-8000-000000000001',
      'superadmin@example.org'
    )$$,
  'P0001',
  'bootstrap_already_completed',
  'bootstrap cannot be repeated'
);

select ok(
  not has_column_privilege(
    'authenticated',
    'public.member_profiles',
    'email',
    'UPDATE'
  ),
  'authenticated users cannot directly change membership email addresses'
);

select ok(
  not has_column_privilege(
    'authenticated',
    'public.member_profiles',
    'status',
    'UPDATE'
  ),
  'authenticated users cannot directly change membership status'
);

select ok(
  not has_column_privilege(
    'authenticated',
    'public.member_profiles',
    'approved_by',
    'UPDATE'
  ),
  'authenticated users cannot directly change approval metadata'
);

select ok(
  has_column_privilege(
    'authenticated',
    'public.member_profiles',
    'display_name',
    'UPDATE'
  ),
  'authenticated users can update only the permitted profile column'
);

select ok(
  not has_table_privilege('authenticated', 'public.member_profiles', 'INSERT'),
  'authenticated users cannot insert member profiles'
);

select ok(
  not has_table_privilege('authenticated', 'public.member_profiles', 'DELETE'),
  'authenticated users cannot delete member profiles'
);

select ok(
  not has_column_privilege(
    'authenticated',
    'public.membership_invitations',
    'token_hash',
    'SELECT'
  ),
  'authenticated users cannot select invitation token hashes'
);

select ok(
  has_column_privilege(
    'authenticated',
    'public.membership_invitations',
    'id',
    'SELECT'
  ),
  'authenticated users can select explicitly granted invitation columns'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'public.set_invitation_delivery_status(uuid,boolean)',
    'EXECUTE'
  ),
  'authenticated users cannot execute the service-role delivery status RPC'
);

select ok(
  not has_function_privilege(
    'anon',
    'public.bootstrap_super_admin(uuid,text)',
    'EXECUTE'
  ),
  'anonymous users cannot execute the bootstrap RPC'
);

select ok(
  has_function_privilege(
    'service_role',
    'public.find_auth_user_id(text)',
    'EXECUTE'
  ),
  'the service role can execute the Auth lookup RPC'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
set local role authenticated;

select ok(
  public.create_membership_invitation(
    'member@example.org',
    'f9e3c47d452a8fab2dc56ef07d766534cb2cd31c5f63de7107412acc65daa5b8',
    now() + interval '7 days'
  ) is not null,
  'an active administrator can create an invitation'
);

reset role;
set local request.jwt.claim.role = 'service_role';

select public.set_invitation_delivery_status(
  (
    select id
    from public.membership_invitations
    where email = 'member@example.org'
  ),
  true
);

insert into auth.users (
  id,
  email,
  email_confirmed_at,
  raw_user_meta_data
)
values (
  '00000000-0000-4000-8000-000000000002',
  'member@example.org',
  now(),
  '{}'::jsonb
);

set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
set local role authenticated;

select is(
  public.validate_membership_invitation(
    'f9e3c47d452a8fab2dc56ef07d766534cb2cd31c5f63de7107412acc65daa5b8'
  ),
  'valid',
  'a verified invitee can validate their email-matched invitation'
);

select is(
  public.accept_membership_invitation(
    'f9e3c47d452a8fab2dc56ef07d766534cb2cd31c5f63de7107412acc65daa5b8',
    'Rotary Member'
  )::text,
  'pending',
  'an invitee joins in pending state'
);

select is(
  (select count(*) from public.member_profiles),
  1::bigint,
  'row-level security exposes only the current member profile'
);

select lives_ok(
  $$update public.member_profiles
      set display_name = 'Renamed Member'
    where id = '00000000-0000-4000-8000-000000000002'$$,
  'a member can update the permitted profile column on their own row'
);

select throws_ok(
  $$update public.member_profiles
      set role = 'admin'
    where id = '00000000-0000-4000-8000-000000000002'$$,
  '42501',
  NULL,
  'a member cannot escalate their role through a direct profile update'
);

select throws_ok(
  $$update public.member_profiles
      set status = 'active'
    where id = '00000000-0000-4000-8000-000000000002'$$,
  '42501',
  NULL,
  'a member cannot change their status through a direct profile update'
);

select throws_ok(
  $$update public.member_profiles
      set approved_by = '00000000-0000-4000-8000-000000000001'
    where id = '00000000-0000-4000-8000-000000000002'$$,
  '42501',
  NULL,
  'a member cannot write approval metadata through a direct profile update'
);

select is(
  (select count(*) from public.membership_invitations),
  0::bigint,
  'a member cannot see invitation rows'
);

select is(
  (select count(*) from public.membership_audit_events),
  0::bigint,
  'a member cannot see audit events'
);

select throws_ok(
  $$select token_hash from public.membership_invitations$$,
  '42501',
  NULL,
  'a member cannot read raw invitation token hashes'
);

select ok(
  not has_column_privilege(
    'authenticated',
    'public.member_profiles',
    'role',
    'UPDATE'
  ),
  'authenticated users cannot directly change membership roles'
);

select throws_ok(
  $$select public.create_membership_invitation(
      'unauthorized@example.org',
      repeat('0', 64),
      now() + interval '7 days'
    )$$,
  '42501',
  'not_authorized',
  'a pending member cannot create invitations'
);

reset role;

set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
set local role authenticated;

select throws_ok(
  $$select public.decide_membership(
      '00000000-0000-4000-8000-000000000001',
      'approved'
    )$$,
  '42501',
  'self_approval_forbidden',
  'an administrator cannot approve their own account'
);

select is(
  public.decide_membership(
    '00000000-0000-4000-8000-000000000002',
    'approved'
  )::text,
  'active',
  'an administrator can approve a pending member'
);

select lives_ok(
  $$select public.grant_admin_role(
      '00000000-0000-4000-8000-000000000002'
    )$$,
  'the Super Admin can grant an active member the admin role'
);

reset role;

select count(*) as total_profiles from public.member_profiles \gset
select count(*) as total_invitations from public.membership_invitations \gset
select count(*) as total_audit_events from public.membership_audit_events \gset

set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
set local role authenticated;

select is(
  (select count(*) from public.member_profiles),
  :'total_profiles'::bigint,
  'an active administrator can see all member profiles'
);

select is(
  (select count(*) from public.membership_invitations),
  :'total_invitations'::bigint,
  'an active administrator can see all invitations'
);

select is(
  (select count(*) from public.membership_audit_events),
  :'total_audit_events'::bigint,
  'an active administrator can see all audit events'
);

select throws_ok(
  $$select token_hash from public.membership_invitations$$,
  '42501',
  NULL,
  'even an active administrator cannot select raw invitation token hashes'
);

select throws_ok(
  $$select public.set_invitation_delivery_status(
      '00000000-0000-4000-8000-0000000000ff',
      true
    )$$,
  '42501',
  NULL,
  'an authenticated identity cannot execute the service-role delivery status RPC'
);

select throws_ok(
  $$select public.find_auth_user_id('member@example.org')$$,
  '42501',
  NULL,
  'an authenticated identity cannot execute the service-role Auth lookup RPC'
);

select throws_ok(
  $$select public.bootstrap_super_admin(
      '00000000-0000-4000-8000-0000000000ff',
      'nobody@example.org'
    )$$,
  '42501',
  NULL,
  'an authenticated identity cannot execute the service-role bootstrap RPC'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
set local role authenticated;

select throws_ok(
  $$select public.grant_admin_role(
      '00000000-0000-4000-8000-000000000002'
    )$$,
  '42501',
  'not_authorized',
  'an administrator cannot grant administrator privileges'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
set local role authenticated;

select lives_ok(
  $$select public.transfer_super_admin(
      '00000000-0000-4000-8000-000000000002'
    )$$,
  'the current Super Admin can transfer the role to an active admin'
);

reset role;

select is(
  (
    select count(*)
    from public.member_profiles
    where role = 'super_admin'
      and status = 'active'
  ),
  1::bigint,
  'exactly one active Super Admin remains after transfer'
);

select is(
  (
    select super_admin_id::text
    from public.platform_bootstrap
    where singleton
  ),
  '00000000-0000-4000-8000-000000000002',
  'the bootstrap record tracks the transferred Super Admin'
);

select * from finish();
rollback;
