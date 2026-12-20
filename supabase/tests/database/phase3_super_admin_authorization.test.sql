begin;

select plan(15);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
values
  (
    '00000000-0000-4000-8000-000000000081',
    'authz-admin@example.invalid',
    now(),
    '{}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000082',
    'authz-admin-target@example.invalid',
    now(),
    '{}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000083',
    'authz-super-admin@example.invalid',
    now(),
    '{}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000091',
    'authz-pending@example.invalid',
    now(),
    '{}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000092',
    'authz-rejected@example.invalid',
    now(),
    '{}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000093',
    'authz-revoked@example.invalid',
    now(),
    '{}'::jsonb
  );

insert into public.member_profiles (id, email, display_name, role, status)
values
  (
    '00000000-0000-4000-8000-000000000081',
    'authz-admin@example.invalid',
    'Authorization Admin',
    'admin',
    'active'
  ),
  (
    '00000000-0000-4000-8000-000000000082',
    'authz-admin-target@example.invalid',
    'Authorization Admin Target',
    'admin',
    'active'
  ),
  (
    '00000000-0000-4000-8000-000000000083',
    'authz-super-admin@example.invalid',
    'Authorization Super Admin',
    'super_admin',
    'active'
  ),
  (
    '00000000-0000-4000-8000-000000000091',
    'authz-pending@example.invalid',
    'Authorization Pending',
    'member',
    'pending'
  ),
  (
    '00000000-0000-4000-8000-000000000092',
    'authz-rejected@example.invalid',
    'Authorization Rejected',
    'member',
    'rejected'
  ),
  (
    '00000000-0000-4000-8000-000000000093',
    'authz-revoked@example.invalid',
    'Authorization Revoked',
    'member',
    'revoked'
  );

-- Use a dummy identity with no member_profiles row.
-- This must never affect a real account.
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000099';
set local role authenticated;

select throws_ok(
  $$select public.grant_admin_role(
      '00000000-0000-4000-8000-000000000098'
    )$$,
  '42501',
  'not_authorized',
  'an identity without active membership cannot grant administrator privileges'
);

select throws_ok(
  $$select public.revoke_admin_role(
      '00000000-0000-4000-8000-000000000097'
    )$$,
  '42501',
  'not_authorized',
  'an identity without active membership cannot revoke administrator privileges'
);

select throws_ok(
  $$select public.create_membership_invitation(
      'authz-profileless-target@example.invalid',
      repeat('1', 64),
      now() + interval '7 days'
    )$$,
  '42501',
  'not_authorized',
  'an identity without active membership cannot create invitations'
);

select throws_ok(
  $$select public.decide_membership(
      '00000000-0000-4000-8000-000000000082',
      'approved'
    )$$,
  '42501',
  'not_authorized',
  'an identity without active membership cannot decide on members'
);

-- An active regular admin can manage ordinary members but not elevated roles.
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000081';
set local role authenticated;

select throws_ok(
  $$select public.decide_membership(
      '00000000-0000-4000-8000-000000000082',
      'revoked'
    )$$,
  '42501',
  'not_authorized',
  'a regular admin cannot decide on another active admin'
);

select throws_ok(
  $$select public.decide_membership(
      '00000000-0000-4000-8000-000000000083',
      'rejected'
    )$$,
  '42501',
  'not_authorized',
  'a regular admin cannot decide on the active Super Admin'
);

select throws_ok(
  $$select public.grant_admin_role(
      '00000000-0000-4000-8000-000000000082'
    )$$,
  '42501',
  'not_authorized',
  'a regular admin cannot grant administrator privileges'
);

select throws_ok(
  $$select public.revoke_admin_role(
      '00000000-0000-4000-8000-000000000082'
    )$$,
  '42501',
  'not_authorized',
  'a regular admin cannot revoke administrator privileges'
);

select throws_ok(
  $$select public.transfer_super_admin(
      '00000000-0000-4000-8000-000000000082'
    )$$,
  '42501',
  'not_authorized',
  'a regular admin cannot transfer the Super Admin role'
);

-- Current profile state, not merely an Auth session, gates privileged RPCs.
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000091';
set local role authenticated;

select throws_ok(
  $$select public.create_membership_invitation(
      'authz-pending-target@example.invalid',
      repeat('2', 64),
      now() + interval '7 days'
    )$$,
  '42501',
  'not_authorized',
  'a pending member cannot create invitations'
);

select throws_ok(
  $$select public.decide_membership(
      '00000000-0000-4000-8000-000000000082',
      'approved'
    )$$,
  '42501',
  'not_authorized',
  'a pending member cannot decide on members'
);

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000092';
set local role authenticated;

select throws_ok(
  $$select public.create_membership_invitation(
      'authz-rejected-target@example.invalid',
      repeat('3', 64),
      now() + interval '7 days'
    )$$,
  '42501',
  'not_authorized',
  'a rejected member cannot create invitations'
);

select throws_ok(
  $$select public.decide_membership(
      '00000000-0000-4000-8000-000000000082',
      'approved'
    )$$,
  '42501',
  'not_authorized',
  'a rejected member cannot decide on members'
);

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000093';
set local role authenticated;

select throws_ok(
  $$select public.create_membership_invitation(
      'authz-revoked-target@example.invalid',
      repeat('4', 64),
      now() + interval '7 days'
    )$$,
  '42501',
  'not_authorized',
  'a revoked member cannot create invitations'
);

select throws_ok(
  $$select public.decide_membership(
      '00000000-0000-4000-8000-000000000082',
      'approved'
    )$$,
  '42501',
  'not_authorized',
  'a revoked member cannot decide on members'
);

reset role;

select * from finish();
rollback;
