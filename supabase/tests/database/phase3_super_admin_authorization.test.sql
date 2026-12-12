begin;

select plan(2);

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

reset role;

select * from finish();
rollback;
