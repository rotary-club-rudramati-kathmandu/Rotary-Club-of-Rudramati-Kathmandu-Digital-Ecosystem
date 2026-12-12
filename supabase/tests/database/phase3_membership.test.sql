begin;

select plan(15);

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
