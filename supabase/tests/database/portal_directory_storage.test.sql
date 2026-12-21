begin;

set local storage.allow_delete_query = 'true';

select plan(32);

-- Clear membership state inside this transaction so directory counts are exact.
-- The closing rollback restores any local developer data.
delete from public.platform_bootstrap;
delete from public.membership_decisions;
delete from public.membership_audit_events;
delete from public.membership_invitations;
delete from public.member_profiles;
delete from public.club_memberships
where club_id in (select id from public.clubs where slug like 'portal-dir-%')
   or user_id in (
     '00000000-0000-4000-8000-000000000401',
     '00000000-0000-4000-8000-000000000402',
     '00000000-0000-4000-8000-000000000403',
     '00000000-0000-4000-8000-000000000404',
     '00000000-0000-4000-8000-000000000405',
     '00000000-0000-4000-8000-000000000406',
     '00000000-0000-4000-8000-000000000407',
     '00000000-0000-4000-8000-000000000408',
     '00000000-0000-4000-8000-000000000409'
   );
delete from public.clubs
where slug like 'portal-dir-%' and parent_club_id is not null;
delete from public.clubs where slug like 'portal-dir-%';
delete from auth.users
where id in (
  '00000000-0000-4000-8000-000000000401',
  '00000000-0000-4000-8000-000000000402',
  '00000000-0000-4000-8000-000000000403',
  '00000000-0000-4000-8000-000000000404',
  '00000000-0000-4000-8000-000000000405',
  '00000000-0000-4000-8000-000000000406',
  '00000000-0000-4000-8000-000000000407',
  '00000000-0000-4000-8000-000000000408',
  '00000000-0000-4000-8000-000000000409'
);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000401', 'portal-dir-super@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000402', 'portal-dir-active@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000403', 'portal-dir-pending@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000404', 'portal-dir-rejected@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000405', 'portal-dir-revoked@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000406', 'portal-dir-club-admin@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000407', 'portal-dir-main-admin@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000408', 'portal-dir-second@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000409', 'portal-dir-club-member@example.invalid', now(), '{}'::jsonb);

insert into public.member_profiles
  (id, email, display_name, role, status, approved_at)
values
  ('00000000-0000-4000-8000-000000000401', 'portal-dir-super@example.invalid', 'Portal Directory Super Admin', 'super_admin', 'active', now()),
  ('00000000-0000-4000-8000-000000000402', 'portal-dir-active@example.invalid', 'Portal Directory Active Member', 'member', 'active', now()),
  ('00000000-0000-4000-8000-000000000403', 'portal-dir-pending@example.invalid', 'Portal Directory Pending Member', 'member', 'pending', null),
  ('00000000-0000-4000-8000-000000000404', 'portal-dir-rejected@example.invalid', 'Portal Directory Rejected Member', 'member', 'rejected', null),
  ('00000000-0000-4000-8000-000000000405', 'portal-dir-revoked@example.invalid', 'Portal Directory Revoked Member', 'member', 'revoked', null),
  ('00000000-0000-4000-8000-000000000407', 'portal-dir-main-admin@example.invalid', 'Portal Directory Main Admin', 'admin', 'active', now()),
  ('00000000-0000-4000-8000-000000000408', 'portal-dir-second@example.invalid', 'Portal Directory Second Member', 'member', 'active', now());

insert into public.clubs
  (id, name, slug, description, parent_club_id, status, created_by)
values
  ('00000000-0000-4000-8000-000000000431', 'Portal Directory Parent', 'portal-dir-parent', '', null, 'active', '00000000-0000-4000-8000-000000000401'),
  ('00000000-0000-4000-8000-000000000432', 'Portal Directory Child A', 'portal-dir-child-a', '', '00000000-0000-4000-8000-000000000431', 'active', '00000000-0000-4000-8000-000000000401'),
  ('00000000-0000-4000-8000-000000000433', 'Portal Directory Child B', 'portal-dir-child-b', '', '00000000-0000-4000-8000-000000000431', 'active', '00000000-0000-4000-8000-000000000401');

insert into public.club_memberships (club_id, user_id, role, status)
values
  ('00000000-0000-4000-8000-000000000432', '00000000-0000-4000-8000-000000000406', 'admin', 'active'),
  ('00000000-0000-4000-8000-000000000432', '00000000-0000-4000-8000-000000000409', 'member', 'active');

insert into storage.objects (bucket_id, name)
values
  ('club-media', 'clubs/00000000-0000-4000-8000-000000000432/portal-dir-seed.jpg'),
  ('club-media', 'clubs/00000000-0000-4000-8000-000000000433/portal-dir-seed.jpg'),
  ('club-media', 'clubs/00000000-0000-4000-8000-000000000432/portal-dir-delete.jpg');

-- Member directory least-privilege exposure --------------------------------
set local request.jwt.claim.role = 'anon';
set local role anon;

select throws_ok(
  $$select * from public.list_member_directory()$$,
  '42501',
  NULL,
  'anonymous visitors cannot execute the member directory RPC'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000403';
set local role authenticated;

select throws_ok(
  $$select * from public.list_member_directory()$$,
  '42501',
  'not_authorized',
  'a pending member cannot execute the member directory RPC'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000404';
set local role authenticated;

select throws_ok(
  $$select * from public.list_member_directory()$$,
  '42501',
  'not_authorized',
  'a rejected member cannot execute the member directory RPC'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000405';
set local role authenticated;

select throws_ok(
  $$select * from public.list_member_directory()$$,
  '42501',
  'not_authorized',
  'a revoked member cannot execute the member directory RPC'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000406';
set local role authenticated;

select throws_ok(
  $$select * from public.list_member_directory()$$,
  '42501',
  'not_authorized',
  'child club admin status without main membership cannot execute the directory RPC'
);

select is(
  (select count(*) from public.member_profiles),
  0::bigint,
  'a child club admin without main membership cannot read member profile rows'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000402';
set local role authenticated;

select is(
  (select count(*) from public.list_member_directory()),
  4::bigint,
  'an active main member sees only active main profiles in the directory'
);

select is(
  (
    select count(*)
    from public.list_member_directory()
    where display_name like '%Pending%'
       or display_name like '%Rejected%'
       or display_name like '%Revoked%'
  ),
  0::bigint,
  'the member directory excludes pending, rejected and revoked profiles'
);

select throws_ok(
  $$select email from public.list_member_directory()$$,
  '42703',
  NULL,
  'the member directory RPC does not expose email addresses'
);

select throws_ok(
  $$select id from public.list_member_directory()$$,
  '42703',
  NULL,
  'the member directory RPC does not expose profile identifiers'
);

select lives_ok(
  $$select display_name, role, approved_at from public.list_member_directory()$$,
  'the member directory RPC exposes only display name, role and approval date'
);

select is(
  (select count(*) from public.member_profiles),
  1::bigint,
  'active member RLS exposes only the current profile row'
);

select is_empty(
  $$update public.member_profiles
      set display_name = 'Portal Directory Hijacked'
    where id = '00000000-0000-4000-8000-000000000408'
    returning id$$,
  'an active member cannot update another member profile'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000407';
set local role authenticated;

select is(
  (select count(*) from public.member_profiles),
  7::bigint,
  'a main admin can read all member profile rows for oversight'
);

-- Club media Storage isolation ----------------------------------------------
reset role;
set local request.jwt.claim.role = 'anon';
set local role anon;

select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values (
      'club-media',
      'clubs/00000000-0000-4000-8000-000000000432/portal-dir-anon.jpg'
    )$$,
  '42501',
  NULL,
  'anonymous visitors cannot upload to a club media path'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000402';
set local role authenticated;

select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values (
      'club-media',
      'clubs/00000000-0000-4000-8000-000000000432/portal-dir-main-member.jpg'
    )$$,
  '42501',
  NULL,
  'a non-admin main member cannot upload to a club media path'
);

select is_empty(
  $$update storage.objects
      set metadata = '{"portalTest":"main-member"}'::jsonb
    where bucket_id = 'club-media'
      and name = 'clubs/00000000-0000-4000-8000-000000000432/portal-dir-seed.jpg'
    returning name$$,
  'a non-admin main member cannot update club media storage objects'
);

select is_empty(
  $$delete from storage.objects
    where bucket_id = 'club-media'
      and name = 'clubs/00000000-0000-4000-8000-000000000432/portal-dir-seed.jpg'
    returning name$$,
  'a non-admin main member cannot delete club media storage objects'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000409';
set local role authenticated;

select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values (
      'club-media',
      'clubs/00000000-0000-4000-8000-000000000432/portal-dir-club-member.jpg'
    )$$,
  '42501',
  NULL,
  'a child club member cannot upload to their club media path'
);

select is_empty(
  $$update storage.objects
      set metadata = '{"portalTest":"club-member"}'::jsonb
    where bucket_id = 'club-media'
      and name = 'clubs/00000000-0000-4000-8000-000000000432/portal-dir-seed.jpg'
    returning name$$,
  'a child club member cannot update club media storage objects'
);

select is_empty(
  $$delete from storage.objects
    where bucket_id = 'club-media'
      and name = 'clubs/00000000-0000-4000-8000-000000000432/portal-dir-seed.jpg'
    returning name$$,
  'a child club member cannot delete club media storage objects'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000406';
set local role authenticated;

select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values (
      'club-media',
      'clubs/00000000-0000-4000-8000-000000000432/portal-dir-club-admin.jpg'
    )$$,
  'a child club admin can upload to their own club media path'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values (
      'club-media',
      'clubs/00000000-0000-4000-8000-000000000433/portal-dir-forged.jpg'
    )$$,
  '42501',
  NULL,
  'a child club admin cannot upload to another club media path'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('other-bucket', 'clubs/00000000-0000-4000-8000-000000000432/portal-dir-wrong-bucket.jpg')$$,
  '42501',
  NULL,
  'a child club admin cannot upload outside the club-media bucket'
);

select lives_ok(
  $$update storage.objects
      set metadata = '{"portalTest":"club-admin"}'::jsonb
    where bucket_id = 'club-media'
      and name = 'clubs/00000000-0000-4000-8000-000000000432/portal-dir-seed.jpg'$$,
  'a child club admin can update a storage object under their own club prefix'
);

select is(
  (
    select metadata ->> 'portalTest'
    from storage.objects
    where bucket_id = 'club-media'
      and name = 'clubs/00000000-0000-4000-8000-000000000432/portal-dir-seed.jpg'
  ),
  'club-admin',
  'a club admin update is persisted for their own club storage object'
);

update storage.objects
set metadata = '{"portalTest":"hijacked"}'::jsonb
where bucket_id = 'club-media'
  and name = 'clubs/00000000-0000-4000-8000-000000000433/portal-dir-seed.jpg';

select is(
  (
    select count(*)
    from storage.objects
    where bucket_id = 'club-media'
      and name = 'clubs/00000000-0000-4000-8000-000000000433/portal-dir-seed.jpg'
      and metadata ->> 'portalTest' = 'hijacked'
  ),
  0::bigint,
  'a child club admin cannot update another club storage object'
);

delete from storage.objects
where bucket_id = 'club-media'
  and name = 'clubs/00000000-0000-4000-8000-000000000433/portal-dir-seed.jpg';

select is(
  (
    select count(*)
    from storage.objects
    where bucket_id = 'club-media'
      and name = 'clubs/00000000-0000-4000-8000-000000000433/portal-dir-seed.jpg'
  ),
  1::bigint,
  'a child club admin cannot delete another club storage object'
);

delete from storage.objects
where bucket_id = 'club-media'
  and name = 'clubs/00000000-0000-4000-8000-000000000432/portal-dir-delete.jpg';

select is(
  (
    select count(*)
    from storage.objects
    where bucket_id = 'club-media'
      and name = 'clubs/00000000-0000-4000-8000-000000000432/portal-dir-delete.jpg'
  ),
  0::bigint,
  'a child club admin can delete a storage object under their own club prefix'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000407';
set local role authenticated;

select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values (
      'club-media',
      'clubs/00000000-0000-4000-8000-000000000433/portal-dir-main-admin.jpg'
    )$$,
  'a main admin can upload to a club media path for oversight'
);

update storage.objects
set metadata = '{"portalTest":"main-admin"}'::jsonb
where bucket_id = 'club-media'
  and name = 'clubs/00000000-0000-4000-8000-000000000433/portal-dir-seed.jpg';

select is(
  (
    select metadata ->> 'portalTest'
    from storage.objects
    where bucket_id = 'club-media'
      and name = 'clubs/00000000-0000-4000-8000-000000000433/portal-dir-seed.jpg'
  ),
  'main-admin',
  'a main admin can update any club media storage object'
);

delete from storage.objects
where bucket_id = 'club-media'
  and name = 'clubs/00000000-0000-4000-8000-000000000433/portal-dir-main-admin.jpg';

select is(
  (
    select count(*)
    from storage.objects
    where bucket_id = 'club-media'
      and name = 'clubs/00000000-0000-4000-8000-000000000433/portal-dir-main-admin.jpg'
  ),
  0::bigint,
  'a main admin can delete any club media storage object'
);

select * from finish();
rollback;
