begin;

select plan(8);

insert into auth.users (
  id,
  email,
  email_confirmed_at,
  raw_user_meta_data
)
values (
  '00000000-0000-4000-8000-000000000051',
  'cooldown-admin@example.invalid',
  now(),
  '{}'::jsonb
);

insert into public.member_profiles (
  id,
  email,
  display_name,
  role,
  status
)
values (
  '00000000-0000-4000-8000-000000000051',
  'cooldown-admin@example.invalid',
  'Cooldown Test Admin',
  'admin',
  'active'
);

set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000051';
set local role authenticated;

select ok(
  public.create_membership_invitation(
    'cooldown-member@example.invalid',
    repeat('f', 64),
    now() + interval '7 days'
  ) is not null,
  'an active admin can create an invitation for cooldown tests'
);

reset role;
set local request.jwt.claim.role = 'service_role';
set local role service_role;

select public.set_invitation_delivery_status(
  (
    select id
    from public.membership_invitations
    where email = 'cooldown-member@example.invalid'
  ),
  true
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000051';
set local role authenticated;

select lives_ok(
  $$select public.reissue_membership_invitation(
      (
        select id
        from public.membership_invitations
        where email = 'cooldown-member@example.invalid'
      ),
      repeat('a', 64),
      now() + interval '7 days'
    )$$,
  'the first reissue succeeds'
);

reset role;
set local request.jwt.claim.role = 'service_role';
set local role service_role;

select public.set_invitation_delivery_status(
  (
    select id
    from public.membership_invitations
    where email = 'cooldown-member@example.invalid'
  ),
  true
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000051';
set local role authenticated;

select throws_ok(
  $$select public.reissue_membership_invitation(
      (
        select id
        from public.membership_invitations
        where email = 'cooldown-member@example.invalid'
      ),
      repeat('b', 64),
      now() + interval '7 days'
    )$$,
  'P0001',
  'invitation_reissue_cooldown',
  'an immediate repeated reissue is rejected'
);

reset role;

select is(
  (
    select token_hash
    from public.membership_invitations
    where email = 'cooldown-member@example.invalid'
  ),
  repeat('a', 64),
  'a rejected reissue does not rotate the latest token hash'
);

select is(
  (
    select delivery_status
    from public.membership_invitations
    where email = 'cooldown-member@example.invalid'
  ),
  'sent',
  'a rejected reissue leaves delivery status unchanged'
);

update public.membership_audit_events
set created_at = clock_timestamp() - interval '5 minutes 1 second'
where invitation_id = (
    select id
    from public.membership_invitations
    where email = 'cooldown-member@example.invalid'
  )
  and action = 'invitation_reissued';

set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000051';
set local role authenticated;

select lives_ok(
  $$select public.reissue_membership_invitation(
      (
        select id
        from public.membership_invitations
        where email = 'cooldown-member@example.invalid'
      ),
      repeat('c', 64),
      now() + interval '7 days'
    )$$,
  'a reissue succeeds after the cooldown'
);

reset role;
set local request.jwt.claim.role = 'service_role';
set local role service_role;

select public.set_invitation_delivery_status(
  (
    select id
    from public.membership_invitations
    where email = 'cooldown-member@example.invalid'
  ),
  true
);

reset role;

insert into auth.users (
  id,
  email,
  email_confirmed_at,
  raw_user_meta_data
)
values (
  '00000000-0000-4000-8000-000000000052',
  'cooldown-member@example.invalid',
  now(),
  '{}'::jsonb
);

set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000052';
set local role authenticated;

select is(
  public.validate_membership_invitation(repeat('c', 64)),
  'valid',
  'the latest token remains valid after a successful reissue'
);

select is(
  public.validate_membership_invitation(repeat('a', 64)),
  'invalid',
  'the superseded token is invalid after the cooldown reissue'
);

select * from finish();
rollback;
