begin;

select plan(71);

-- Fixed portal fixtures. The closing rollback removes all test data.
delete from public.club_memberships
where club_id in (select id from public.clubs where slug like 'portal-%')
   or user_id in (
     '00000000-0000-4000-8000-000000000201',
     '00000000-0000-4000-8000-000000000202',
     '00000000-0000-4000-8000-000000000203',
     '00000000-0000-4000-8000-000000000204',
     '00000000-0000-4000-8000-000000000205',
     '00000000-0000-4000-8000-000000000206',
     '00000000-0000-4000-8000-000000000210',
     '00000000-0000-4000-8000-000000000211',
     '00000000-0000-4000-8000-000000000212'
   );
delete from public.clubs
where slug like 'portal-%' and parent_club_id is not null;
delete from public.clubs where slug like 'portal-%';
delete from public.member_profiles
where id in (
  '00000000-0000-4000-8000-000000000201',
  '00000000-0000-4000-8000-000000000202',
  '00000000-0000-4000-8000-000000000203',
  '00000000-0000-4000-8000-000000000204',
  '00000000-0000-4000-8000-000000000205',
  '00000000-0000-4000-8000-000000000206',
  '00000000-0000-4000-8000-000000000210',
  '00000000-0000-4000-8000-000000000211',
  '00000000-0000-4000-8000-000000000212'
);
delete from auth.users
where id in (
  '00000000-0000-4000-8000-000000000201',
  '00000000-0000-4000-8000-000000000202',
  '00000000-0000-4000-8000-000000000203',
  '00000000-0000-4000-8000-000000000204',
  '00000000-0000-4000-8000-000000000205',
  '00000000-0000-4000-8000-000000000206',
  '00000000-0000-4000-8000-000000000210',
  '00000000-0000-4000-8000-000000000211',
  '00000000-0000-4000-8000-000000000212'
);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000201', 'portal-club-super@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000202', 'portal-club-parent-admin@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000203', 'portal-club-child-a-admin@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000204', 'portal-club-child-a-member@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000205', 'portal-club-child-b-member@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000206', 'portal-club-main-member@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000210', 'portal-club-parent-member@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000211', 'portal-club-child-b-admin@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000212', 'portal-club-assignment-target@example.invalid', now(), '{}'::jsonb);

insert into public.member_profiles
  (id, email, display_name, role, status, approved_at)
values
  ('00000000-0000-4000-8000-000000000201', 'portal-club-super@example.invalid', 'Portal Club Super Admin', 'super_admin', 'active', now()),
  ('00000000-0000-4000-8000-000000000202', 'portal-club-parent-admin@example.invalid', 'Portal Parent Club Admin', 'member', 'active', now()),
  ('00000000-0000-4000-8000-000000000203', 'portal-club-child-a-admin@example.invalid', 'Portal Child A Admin', 'member', 'active', now()),
  ('00000000-0000-4000-8000-000000000205', 'portal-club-child-b-member@example.invalid', 'Portal Child B Member', 'member', 'active', now()),
  ('00000000-0000-4000-8000-000000000206', 'portal-club-main-member@example.invalid', 'Portal Main Member', 'member', 'active', now()),
  ('00000000-0000-4000-8000-000000000210', 'portal-club-parent-member@example.invalid', 'Portal Parent Member', 'member', 'active', now()),
  ('00000000-0000-4000-8000-000000000211', 'portal-club-child-b-admin@example.invalid', 'Portal Child B Admin', 'member', 'active', now());

insert into public.clubs
  (id, name, slug, description, parent_club_id, status, created_by)
values
  ('00000000-0000-4000-8000-000000000301', 'Portal Parent Club', 'portal-parent-club', '', null, 'active', '00000000-0000-4000-8000-000000000201'),
  ('00000000-0000-4000-8000-000000000302', 'Portal Child A', 'portal-child-a', '', '00000000-0000-4000-8000-000000000301', 'active', '00000000-0000-4000-8000-000000000201'),
  ('00000000-0000-4000-8000-000000000303', 'Portal Child B', 'portal-child-b', '', '00000000-0000-4000-8000-000000000301', 'active', '00000000-0000-4000-8000-000000000201'),
  ('00000000-0000-4000-8000-000000000304', 'Portal Inactive Club', 'portal-inactive-club', '', null, 'inactive', '00000000-0000-4000-8000-000000000201');

insert into public.club_memberships (club_id, user_id, role, status)
values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000202', 'admin', 'active'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000203', 'admin', 'active'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000204', 'member', 'active'),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000205', 'member', 'active'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000210', 'member', 'active'),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000211', 'admin', 'active');

-- Schema constraints and defaults -----------------------------------------
select is(
  (select status::text from public.clubs where id = '00000000-0000-4000-8000-000000000301'),
  'active',
  'clubs default to active status'
);

select is(
  (select description from public.clubs where id = '00000000-0000-4000-8000-000000000301'),
  '',
  'clubs default to an empty description'
);

select is(
  (
    select role::text || '/' || status::text
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000302'
      and user_id = '00000000-0000-4000-8000-000000000204'
  ),
  'member/active',
  'club memberships default to active member'
);

select throws_ok(
  $$insert into public.clubs (name, slug)
    values ('   ', 'portal-invalid-name')$$,
  '23514',
  NULL,
  'club names cannot be blank after trimming'
);

select throws_ok(
  $$insert into public.clubs (name, slug)
    values ('Portal Invalid Slug', 'Portal-Upper')$$,
  '23514',
  NULL,
  'club slugs must be lowercase kebab-case'
);

select throws_ok(
  $$insert into public.clubs (name, slug)
    values ('Portal Invalid Slug', 'portal_bad_slug')$$,
  '23514',
  NULL,
  'club slugs cannot contain underscores'
);

select throws_ok(
  $$insert into public.clubs (name, slug)
    values ('Portal Duplicate Slug', 'portal-child-a')$$,
  '23505',
  NULL,
  'club slugs are unique'
);

select throws_ok(
  $$insert into public.clubs (name, slug, description)
    values ('Portal Long Description', 'portal-long-description', repeat('x', 2001))$$,
  '23514',
  NULL,
  'club descriptions are limited to 2000 characters'
);

select throws_ok(
  $$insert into public.clubs (name, slug, parent_club_id)
    values ('Portal Missing Parent', 'portal-missing-parent', '00000000-0000-4000-8000-00000000ffff')$$,
  '23503',
  NULL,
  'a child club must reference an existing parent club'
);

select throws_ok(
  $$delete from public.clubs where id = '00000000-0000-4000-8000-000000000301'$$,
  '23503',
  NULL,
  'a parent club with children cannot be deleted'
);

select throws_ok(
  $$insert into public.club_memberships (club_id, user_id)
    values ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000204')$$,
  '23505',
  NULL,
  'a user can have only one membership row per club'
);

select throws_ok(
  $$insert into public.club_memberships (club_id, user_id, role)
    values ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000212', 'owner')$$,
  '22P02',
  NULL,
  'club membership roles are restricted to the club_role enum'
);

select throws_ok(
  $$insert into public.club_memberships (club_id, user_id)
    values ('00000000-0000-4000-8000-000000000301', null)$$,
  '23502',
  NULL,
  'club memberships require a user id'
);

insert into public.clubs (id, name, slug)
values ('00000000-0000-4000-8000-000000000305', 'Portal Cascade Club', 'portal-cascade-club');

insert into public.club_memberships (club_id, user_id)
values ('00000000-0000-4000-8000-000000000305', '00000000-0000-4000-8000-000000000212');

delete from public.clubs where id = '00000000-0000-4000-8000-000000000305';

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000305'
  ),
  0::bigint,
  'deleting a club cascades its club memberships'
);

-- Anonymous and ordinary main member boundaries --------------------------
set local request.jwt.claim.role = 'anon';
set local role anon;

select throws_ok(
  $$select count(*) from public.clubs$$,
  '42501',
  NULL,
  'anonymous visitors cannot read club rows directly'
);

select throws_ok(
  $$select public.create_club(
      'Portal Anonymous Root',
      'portal-anonymous-root'
    )$$,
  '42501',
  NULL,
  'anonymous visitors cannot invoke create_club'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000206';
set local role authenticated;

select is(
  (select count(*) from public.clubs where slug like 'portal-%'),
  3::bigint,
  'an active main member sees only active clubs'
);

select is(
  (select count(*) from public.clubs where id = '00000000-0000-4000-8000-000000000304'),
  0::bigint,
  'an active main member cannot see an inactive club'
);

select is_empty(
  $$update public.clubs
      set name = 'Hijacked Parent Club'
    where id = '00000000-0000-4000-8000-000000000301'
    returning id$$,
  'a main member without club admin rights cannot update a club'
);

select throws_ok(
  $$insert into public.clubs (name, slug)
    values ('Portal Main Member Club', 'portal-main-member-club')$$,
  '42501',
  NULL,
  'a main member cannot insert clubs directly'
);

select is_empty(
  $$delete from public.clubs where id = '00000000-0000-4000-8000-000000000301' returning id$$,
  'a main member cannot delete clubs directly'
);

select throws_ok(
  $$select public.create_club(
      'Portal Main Member Root',
      'portal-main-member-root'
    )$$,
  '42501',
  'not_authorized',
  'a main member cannot invoke create_club for a root club'
);

select throws_ok(
  $$select public.create_club(
      'Portal Main Member Child',
      'portal-main-member-child',
      '',
      null,
      null,
      '00000000-0000-4000-8000-000000000301'
    )$$,
  '42501',
  'not_authorized',
  'a main member cannot invoke create_club for a child club'
);

-- Parent club admin boundaries and protected fields ------------------------
reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000202';
set local role authenticated;

select lives_ok(
  $$update public.clubs
      set name = 'Portal Parent Club Updated'
    where id = '00000000-0000-4000-8000-000000000301'$$,
  'a club admin can update their own club display fields'
);

select is(
  (
    select name
    from public.clubs
    where id = '00000000-0000-4000-8000-000000000301'
  ),
  'Portal Parent Club Updated',
  'the club admin update is persisted on their own club'
);

select throws_ok(
  $$insert into public.clubs (name, slug)
    values ('Portal Admin Direct Root', 'portal-admin-direct-root')$$,
  '42501',
  NULL,
  'a club admin cannot insert a root club directly'
);

select is_empty(
  $$update public.clubs
      set name = 'Portal Child A Hijacked'
    where id = '00000000-0000-4000-8000-000000000302'
    returning id$$,
  'a club admin cannot update another club'
);

select is_empty(
  $$delete from public.clubs where id = '00000000-0000-4000-8000-000000000301' returning id$$,
  'a club admin cannot delete their club'
);

select throws_ok(
  $$update public.clubs
      set status = 'inactive'
    where id = '00000000-0000-4000-8000-000000000301'$$,
  '42501',
  NULL,
  'a club admin cannot change the protected club status field'
);

reset role;
update public.clubs
set status = 'active'
where id = '00000000-0000-4000-8000-000000000301';
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000202';
set local role authenticated;

select throws_ok(
  $$update public.clubs
      set created_by = '00000000-0000-4000-8000-000000000202'
    where id = '00000000-0000-4000-8000-000000000301'$$,
  '42501',
  NULL,
  'a club admin cannot forge the protected club creator field'
);

reset role;
update public.clubs
set created_by = '00000000-0000-4000-8000-000000000201'
where id = '00000000-0000-4000-8000-000000000301';
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000202';
set local role authenticated;

select throws_ok(
  $$update public.clubs
      set parent_club_id = '00000000-0000-4000-8000-000000000303'
    where id = '00000000-0000-4000-8000-000000000301'$$,
  '42501',
  NULL,
  'a club admin cannot change the protected parent club relationship'
);

reset role;
update public.clubs
set parent_club_id = null
where id = '00000000-0000-4000-8000-000000000301';
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000202';
set local role authenticated;

-- create_club authorization ------------------------------------------------
select ok(
  public.create_club(
    'Portal RPC Child',
    'portal-rpc-child',
    '',
    null,
    null,
    '00000000-0000-4000-8000-000000000301'
  ) is not null,
  'a parent club admin can create an affiliated child club through create_club'
);

select is(
  (
    select parent_club_id::text || '/' || created_by::text
    from public.clubs
    where slug = 'portal-rpc-child'
  ),
  '00000000-0000-4000-8000-000000000301/00000000-0000-4000-8000-000000000202',
  'create_club stores the parent relationship and authenticated creator'
);

select throws_ok(
  $$select public.create_club(
      'Portal Admin Root',
      'portal-admin-root'
    )$$,
  '42501',
  'not_authorized',
  'a club admin cannot create a root club through create_club'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000203';
set local role authenticated;

select throws_ok(
  $$select public.create_club(
      'Portal Foreign Child',
      'portal-foreign-child',
      '',
      null,
      null,
      '00000000-0000-4000-8000-000000000301'
    )$$,
  '42501',
  'not_authorized',
  'a child club admin cannot create a club under the parent club'
);

select ok(
  public.create_club(
    'Portal RPC Grandchild',
    'portal-rpc-grandchild',
    '',
    null,
    null,
    '00000000-0000-4000-8000-000000000302'
  ) is not null,
  'a child club admin can create an affiliated club under their own club'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000211';
set local role authenticated;

select throws_ok(
  $$select public.create_club(
      'Portal Sibling Child',
      'portal-sibling-child',
      '',
      null,
      null,
      '00000000-0000-4000-8000-000000000301'
    )$$,
  '42501',
  'not_authorized',
  'a sibling child club admin cannot create a club under the parent club'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000201';
set local role authenticated;

select ok(
  public.create_club(
    'Portal RPC Root',
    'portal-rpc-root'
  ) is not null,
  'a Super Admin can create a root club through create_club'
);

select is(
  (
    select coalesce(parent_club_id::text, 'null') || '/' || created_by::text
    from public.clubs
    where slug = 'portal-rpc-root'
  ),
  'null/00000000-0000-4000-8000-000000000201',
  'a Super Admin-created root club has no parent and records the creator'
);

select throws_ok(
  $$select public.create_club(
      'Portal RPC Root Duplicate',
      'portal-rpc-root'
    )$$,
  '23505',
  NULL,
  'create_club rejects duplicate club slugs'
);

select throws_ok(
  $$select public.create_club(
      'Portal Inactive Parent Child',
      'portal-inactive-parent-child',
      '',
      null,
      null,
      '00000000-0000-4000-8000-000000000304'
    )$$,
  'P0001',
  'parent_club_not_found',
  'create_club rejects an inactive parent club'
);

-- create_club_membership authorization and role assignment -----------------
reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000204';
set local role authenticated;

select throws_ok(
  $$select public.create_club_membership(
      '00000000-0000-4000-8000-000000000302',
      '00000000-0000-4000-8000-000000000204',
      'admin',
      'active'
    )$$,
  '42501',
  'not_authorized',
  'a club member cannot promote themselves through create_club_membership'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000206';
set local role authenticated;

select throws_ok(
  $$select public.create_club_membership(
      '00000000-0000-4000-8000-000000000301',
      '00000000-0000-4000-8000-000000000206',
      'member',
      'active'
    )$$,
  '42501',
  'not_authorized',
  'a main member without a club role cannot add club members'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000202';
set local role authenticated;

select ok(
  public.create_club_membership(
    '00000000-0000-4000-8000-000000000301',
    '00000000-0000-4000-8000-000000000212',
    'member',
    'active'
  ) is not null,
  'a club admin can add a member to their own club'
);

select is(
  (
    select role::text || '/' || status::text
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000301'
      and user_id = '00000000-0000-4000-8000-000000000212'
  ),
  'member/active',
  'create_club_membership persists the requested member role and status'
);

select throws_ok(
  $$select public.create_club_membership(
      '00000000-0000-4000-8000-000000000302',
      '00000000-0000-4000-8000-000000000212',
      'member',
      'active'
    )$$,
  '42501',
  'not_authorized',
  'a club admin cannot add members to another club'
);

select throws_ok(
  $$select public.create_club_membership(
      '00000000-0000-4000-8000-000000000304',
      '00000000-0000-4000-8000-000000000212',
      'member',
      'active'
    )$$,
  'P0001',
  'club_not_found',
  'create_club_membership rejects an inactive club'
);

select throws_ok(
  $$select public.create_club_membership(
      '00000000-0000-4000-8000-000000000301',
      '00000000-0000-4000-8000-000000000212',
      'admin',
      'active'
    )$$,
  '42501',
  'not_authorized',
  'a club admin cannot grant the club admin role through create_club_membership'
);

reset role;
delete from public.club_memberships
where club_id = '00000000-0000-4000-8000-000000000301'
  and user_id = '00000000-0000-4000-8000-000000000212';
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000202';
set local role authenticated;

select throws_ok(
  $$update public.club_memberships
      set role = 'admin'
    where club_id = '00000000-0000-4000-8000-000000000301'
      and user_id = '00000000-0000-4000-8000-000000000210'$$,
  '42501',
  NULL,
  'a club admin cannot promote a member to club admin through a direct update'
);

reset role;
update public.club_memberships
set role = 'member'
where club_id = '00000000-0000-4000-8000-000000000301'
  and user_id = '00000000-0000-4000-8000-000000000210';
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000202';
set local role authenticated;

select throws_ok(
  $$select public.grant_admin_role('00000000-0000-4000-8000-000000000212')$$,
  '42501',
  'not_authorized',
  'a club admin cannot grant a main-club admin role'
);

select throws_ok(
  $$update public.member_profiles
      set role = 'super_admin'
    where id = '00000000-0000-4000-8000-000000000202'$$,
  '42501',
  NULL,
  'a club admin cannot promote their main membership role directly'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000210';
set local role authenticated;

select is_empty(
  $$update public.club_memberships
      set role = 'admin'
    where club_id = '00000000-0000-4000-8000-000000000301'
      and user_id = '00000000-0000-4000-8000-000000000210'
    returning id$$,
  'a club member cannot promote themselves by updating their own membership row'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000204';
set local role authenticated;

select throws_ok(
  $$insert into public.club_memberships (club_id, user_id, role, status)
    values (
      '00000000-0000-4000-8000-000000000303',
      '00000000-0000-4000-8000-000000000204',
      'admin',
      'active'
    )$$,
  '42501',
  NULL,
  'a club member cannot insert an admin membership in another club'
);

-- Parent/child and cross-club read isolation -------------------------------
reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000206';
set local role authenticated;

select is(
  (select count(*) from public.club_memberships),
  0::bigint,
  'main membership alone exposes no club membership rows'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000204';
set local role authenticated;

select is(
  (select count(*) from public.club_memberships),
  1::bigint,
  'a child club member reads only their own club membership row'
);

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000301'
  ),
  0::bigint,
  'child club membership does not expose parent club membership rows'
);

select is_empty(
  $$update public.clubs
      set name = 'Portal Parent Hijacked By Child Member'
    where id = '00000000-0000-4000-8000-000000000301'
    returning id$$,
  'child club membership does not allow updating the parent club'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000210';
set local role authenticated;

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000302'
  ),
  0::bigint,
  'parent club membership does not expose child club membership rows'
);

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000301'
  ),
  1::bigint,
  'a parent club member reads only their own parent membership row'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000202';
set local role authenticated;

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000301'
  ),
  2::bigint,
  'a parent club admin reads their own club memberships'
);

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000302'
  ),
  0::bigint,
  'a parent club admin cannot read child club memberships'
);

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000303'
  ),
  0::bigint,
  'a parent club admin cannot read sibling child club memberships'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000203';
set local role authenticated;

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000302'
  ),
  2::bigint,
  'a child club admin reads their own club memberships'
);

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000303'
  ),
  0::bigint,
  'a child club admin cannot read a sibling club memberships'
);

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000301'
  ),
  0::bigint,
  'a child club admin cannot read parent club memberships'
);

select lives_ok(
  $$update public.clubs
      set description = 'Portal Child A updated'
    where id = '00000000-0000-4000-8000-000000000302'$$,
  'a child club admin can update their own club'
);

select is(
  (
    select description
    from public.clubs
    where id = '00000000-0000-4000-8000-000000000302'
  ),
  'Portal Child A updated',
  'the child club admin update is persisted on their own club'
);

select is_empty(
  $$update public.clubs
      set name = 'Portal Parent Hijacked By Child Admin'
    where id = '00000000-0000-4000-8000-000000000301'
    returning id$$,
  'a child club admin cannot update the parent club'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000211';
set local role authenticated;

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id = '00000000-0000-4000-8000-000000000302'
  ),
  0::bigint,
  'a sibling club admin cannot read another child club memberships'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000201';
set local role authenticated;

select is(
  (
    select count(*)
    from public.club_memberships
    where club_id in (
      '00000000-0000-4000-8000-000000000301',
      '00000000-0000-4000-8000-000000000302',
      '00000000-0000-4000-8000-000000000303'
    )
  ),
  6::bigint,
  'a Super Admin can read all club memberships across clubs'
);

select ok(
  public.create_club_membership(
    '00000000-0000-4000-8000-000000000302',
    '00000000-0000-4000-8000-000000000206',
    'member',
    'active'
  ) is not null,
  'a Super Admin can add members to any active club'
);

select * from finish();
rollback;
