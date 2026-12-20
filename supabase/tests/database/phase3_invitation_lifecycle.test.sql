begin;

select plan(30);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
values
  (
    '00000000-0000-4000-8000-000000000071',
    'lifecycle-admin@example.invalid',
    now(),
    '{}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000072',
    'returning-member@example.invalid',
    now(),
    '{}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000074',
    'edge-cases@example.invalid',
    now(),
    '{}'::jsonb
  );

insert into public.member_profiles (id, email, display_name, role, status)
values (
  '00000000-0000-4000-8000-000000000071',
  'lifecycle-admin@example.invalid',
  'Lifecycle Admin',
  'admin',
  'active'
);

-- Test 1: an existing confirmed Auth user can be invited again.
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000071';
set local role authenticated;

select lives_ok(
  $$select public.create_membership_invitation(
      'returning-member@example.invalid',
      repeat('a', 64),
      now() + interval '7 days'
    )$$,
  'an existing confirmed Auth user without a profile can be invited'
);

reset role;
set local request.jwt.claim.role = 'service_role';
set local role service_role;

select public.set_invitation_delivery_status(
  (
    select id
    from public.membership_invitations
    where email = 'returning-member@example.invalid'
  ),
  true
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000072';
set local role authenticated;

-- Test 2: the returning user joins as pending.
select is(
  public.accept_membership_invitation(repeat('a', 64), 'Returning Member')::text,
  'pending',
  'a returning Auth user accepts an invitation into pending status'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000071';
set local role authenticated;

-- Test 3: the administrator declines the membership.
select is(
  public.decide_membership(
    '00000000-0000-4000-8000-000000000072',
    'rejected',
    'phase 3 lifecycle test'
  )::text,
  'rejected',
  'an administrator can decline the returning membership'
);

-- Test 4: a rejected member can be invited again.
select lives_ok(
  $$select public.create_membership_invitation(
      'returning-member@example.invalid',
      repeat('b', 64),
      now() + interval '7 days'
    )$$,
  'a rejected membership can receive a new invitation'
);

reset role;
set local request.jwt.claim.role = 'service_role';
set local role service_role;

select public.set_invitation_delivery_status(
  (
    select id
    from public.membership_invitations
    where email = 'returning-member@example.invalid'
      and token_hash = repeat('b', 64)
  ),
  true
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000072';
set local role authenticated;

-- Test 5: acceptance re-registers the rejected membership as pending.
select is(
  public.accept_membership_invitation(repeat('b', 64), 'Returning Member')::text,
  'pending',
  'accepting again re-registers a rejected membership as pending'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000071';
set local role authenticated;

-- Test 6: a pending membership still blocks a new invitation.
select throws_ok(
  $$select public.create_membership_invitation(
      'returning-member@example.invalid',
      repeat('c', 64),
      now() + interval '7 days'
    )$$,
  '23505',
  'account_already_exists',
  'a pending membership cannot be invited again'
);

-- Test 7: a second address can be invited.
select lives_ok(
  $$select public.create_membership_invitation(
      'cooldown-retry@example.invalid',
      repeat('d', 64),
      now() + interval '7 days'
    )$$,
  'a fresh address receives an invitation'
);

-- Test 8: only one pending invitation per address.
select throws_ok(
  $$select public.create_membership_invitation(
      'cooldown-retry@example.invalid',
      repeat('e', 64),
      now() + interval '7 days'
    )$$,
  'P0001',
  'invitation_already_pending',
  'a duplicate pending invitation is refused'
);

select lives_ok(
  $$select public.reissue_membership_invitation(
      (select id from public.membership_invitations
        where email = 'cooldown-retry@example.invalid'),
      repeat('f', 64),
      now() + interval '7 days'
    )$$,
  'the invitation can be reissued once'
);

reset role;
set local request.jwt.claim.role = 'service_role';
set local role service_role;

select public.set_invitation_delivery_status(
  (
    select id
    from public.membership_invitations
    where email = 'cooldown-retry@example.invalid'
  ),
  false
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000071';
set local role authenticated;

-- Test 9: a failed delivery does not consume the cooldown.
select lives_ok(
  $$select public.reissue_membership_invitation(
      (select id from public.membership_invitations
        where email = 'cooldown-retry@example.invalid'),
      repeat('1', 64),
      now() + interval '7 days'
    )$$,
  'a reissue after a failed delivery is allowed at once'
);

reset role;
set local request.jwt.claim.role = 'service_role';
set local role service_role;

select public.set_invitation_delivery_status(
  (
    select id
    from public.membership_invitations
    where email = 'cooldown-retry@example.invalid'
  ),
  true
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000071';
set local role authenticated;

-- Test 10: a delivered reissue still starts the cooldown.
select throws_ok(
  $$select public.reissue_membership_invitation(
      (select id from public.membership_invitations
        where email = 'cooldown-retry@example.invalid'),
      repeat('2', 64),
      now() + interval '7 days'
    )$$,
  'P0001',
  'invitation_reissue_cooldown',
  'a delivered reissue starts the five-minute cooldown'
);

-- Test 11: the administrator approves, then revokes, the returning member.
select is(
  public.decide_membership(
    '00000000-0000-4000-8000-000000000072',
    'approved'
  )::text,
  'active',
  'the returning membership can be approved'
);

select is(
  public.decide_membership(
    '00000000-0000-4000-8000-000000000072',
    'revoked',
    'phase 3 lifecycle test'
  )::text,
  'revoked',
  'an active membership can be revoked'
);

-- Test 13: revocation clears approval metadata.
select is(
  (
    select count(*)
    from public.member_profiles
    where id = '00000000-0000-4000-8000-000000000072'
      and status = 'revoked'
      and approved_at is null
      and approved_by is null
      and rejected_at is null
  ),
  1::bigint,
  'revocation clears stale approval and rejection metadata'
);

-- Test 14: a revoked membership can be invited again.
select lives_ok(
  $$select public.create_membership_invitation(
      'returning-member@example.invalid',
      repeat('3', 64),
      now() + interval '7 days'
    )$$,
  'a revoked membership can receive a new invitation'
);

-- Test 16: an accepted invitation cannot be reopened.
reset role;

select id as accepted_invitation_id
from public.membership_invitations
where token_hash = repeat('a', 64)
\gset

set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000071';
set local role authenticated;

select throws_ok(
  format(
    $$select public.reissue_membership_invitation('%s', repeat('4', 64), now() + interval '7 days')$$,
    :'accepted_invitation_id'
  ),
  'P0001',
  'invitation_not_reissuable',
  'an accepted invitation cannot be reissued'
);

-- Test 17: an accepted invitation validates as used for its own email.
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000072';
set local role authenticated;

select is(
  public.validate_membership_invitation(repeat('a', 64)),
  'used',
  'an accepted invitation validates as used'
);

select is(
  public.validate_membership_invitation('bad'),
  'invalid',
  'a malformed token validates as invalid'
);

select throws_ok(
  $$select public.accept_membership_invitation(
      repeat('a', 64),
      'Wrong Email'
    )$$,
  'P0001',
  'invitation_invalid',
  'an accepted invitation cannot be accepted again'
);

select throws_ok(
  $$select public.accept_membership_invitation('bad', 'Bad Token')$$,
  '42501',
  'invitation_invalid',
  'a malformed token cannot be accepted'
);

-- Test 18: the same token is invalid for a different confirmed email.
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000071';
set local role authenticated;

select is(
  public.validate_membership_invitation(repeat('a', 64)),
  'invalid',
  'a confirmed user cannot validate an invitation for another email'
);

select throws_ok(
  $$select public.accept_membership_invitation(
      repeat('a', 64),
      'Wrong Email'
    )$$,
  'P0001',
  'invitation_invalid',
  'a confirmed user cannot accept an invitation for another email'
);

-- Test 19: failed delivery and expiry make an invitation unusable.
select lives_ok(
  $$select public.create_membership_invitation(
      'edge-cases@example.invalid',
      repeat('5', 64),
      now() + interval '7 days'
    )$$,
  'an edge-case invitation can be created for a confirmed Auth user'
);

reset role;
set local request.jwt.claim.role = 'service_role';
set local role service_role;

select public.set_invitation_delivery_status(
  (
    select id
    from public.membership_invitations
    where token_hash = repeat('5', 64)
  ),
  false
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000074';
set local role authenticated;

select is(
  public.validate_membership_invitation(repeat('5', 64)),
  'unavailable',
  'a failed-delivery invitation validates as unavailable'
);

select throws_ok(
  $$select public.accept_membership_invitation(
      repeat('5', 64),
      'Edge Member'
    )$$,
  'P0001',
  'invitation_invalid',
  'a failed-delivery invitation cannot be accepted'
);

reset role;

update public.membership_invitations
set expires_at = now() - interval '1 second'
where token_hash = repeat('5', 64);

set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000074';
set local role authenticated;

select is(
  public.validate_membership_invitation(repeat('5', 64)),
  'expired',
  'an expired invitation validates as expired'
);

select throws_ok(
  $$select public.accept_membership_invitation(
      repeat('5', 64),
      'Edge Member'
    )$$,
  'P0001',
  'invitation_invalid',
  'an expired invitation cannot be accepted'
);

-- Test 20: revoking an invitation changes its validation state.
reset role;

select id as revoked_invitation_id
from public.membership_invitations
where token_hash = repeat('3', 64)
\gset

set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000071';
set local role authenticated;

select lives_ok(
  format(
    $$select public.revoke_membership_invitation('%s')$$,
    :'revoked_invitation_id'
  ),
  'an administrator can revoke a pending invitation'
);

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000072';
set local role authenticated;

select is(
  public.validate_membership_invitation(repeat('3', 64)),
  'revoked',
  'a revoked invitation validates as revoked'
);

select throws_ok(
  $$select public.accept_membership_invitation(
      repeat('3', 64),
      'Returning Member'
    )$$,
  'P0001',
  'invitation_invalid',
  'a revoked invitation cannot be accepted'
);

select * from finish();
rollback;
