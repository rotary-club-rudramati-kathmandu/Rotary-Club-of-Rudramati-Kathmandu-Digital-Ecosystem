begin;

select plan(19);

-- Repeatable fixtures: remove only fixed test rows inside this transaction.
-- Storage inserts are not deleted here because storage.objects protects direct
-- deletes; the closing rollback removes them.
delete from public.projects
where slug in ('rls-public', 'rls-members', 'rls-draft', 'rls-admin-created');

delete from public.announcements
where title in ('RLS public notice', 'RLS members notice');

delete from public.member_profiles
where id in (
  '00000000-0000-4000-8000-0000000000a1',
  '00000000-0000-4000-8000-0000000000a2'
);

delete from auth.users
where id in (
  '00000000-0000-4000-8000-0000000000a1',
  '00000000-0000-4000-8000-0000000000a2'
);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-0000000000a1', 'rls-admin@example.org', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-0000000000a2', 'rls-member@example.org', now(), '{}'::jsonb);

insert into public.member_profiles
  (id, email, display_name, role, status, approved_at, approved_by)
values
  ('00000000-0000-4000-8000-0000000000a1', 'rls-admin@example.org', 'RLS Admin', 'admin', 'active', now(), null),
  ('00000000-0000-4000-8000-0000000000a2', 'rls-member@example.org', 'RLS Member', 'member', 'active', now(), '00000000-0000-4000-8000-0000000000a1');

insert into public.projects
  (slug, title, summary, body, status, visibility, published_at, created_by)
values
  ('rls-public', 'RLS public project', 'Public summary', 'Body', 'published', 'public', now(), '00000000-0000-4000-8000-0000000000a1'),
  ('rls-members', 'RLS members project', 'Members summary', 'Body', 'published', 'members', now(), '00000000-0000-4000-8000-0000000000a1'),
  ('rls-draft', 'RLS draft project', 'Draft summary', 'Body', 'draft', 'public', null, '00000000-0000-4000-8000-0000000000a1');

insert into public.announcements
  (title, body, status, visibility, published_at, created_by)
values
  ('RLS public notice', 'Public body', 'published', 'public', now(), '00000000-0000-4000-8000-0000000000a1'),
  ('RLS members notice', 'Members body', 'published', 'members', now(), '00000000-0000-4000-8000-0000000000a1');

-- Anonymous visitor ---------------------------------------------------------
set local request.jwt.claim.role = 'anon';
set local role anon;

select is(
  (select count(*) from public.projects),
  1::bigint,
  'anonymous visitors see only the published public project'
);

select is(
  (select count(*) from public.projects where slug = 'rls-members'),
  0::bigint,
  'anonymous visitors cannot see member-only projects'
);

select is(
  (select count(*) from public.projects where slug = 'rls-draft'),
  0::bigint,
  'anonymous visitors cannot see draft projects'
);

select throws_ok(
  $$insert into public.projects (slug, title, summary)
    values ('rls-anon', 'Anon project', 'Not allowed')$$,
  '42501',
  NULL,
  'anonymous visitors cannot insert projects'
);

select is(
  (select count(*) from public.announcements),
  1::bigint,
  'anonymous visitors see only the public announcement'
);

select is(
  (select count(*) from public.announcements where title = 'RLS members notice'),
  0::bigint,
  'anonymous visitors cannot see member-only announcements'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('club-media', 'rls-anon-test.jpg')$$,
  '42501',
  NULL,
  'anonymous visitors cannot upload to the public media bucket'
);

-- Active member -------------------------------------------------------------
reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a2';
set local role authenticated;

select is(
  (select count(*) from public.projects),
  2::bigint,
  'active members see published public and member-only projects'
);

select is(
  (select count(*) from public.announcements),
  2::bigint,
  'active members see public and member-only announcements'
);

select throws_ok(
  $$insert into public.projects (slug, title, summary)
    values ('rls-member-created', 'Member project', 'Not allowed')$$,
  '42501',
  NULL,
  'active members cannot create projects'
);

select is_empty(
  $$delete from public.projects where slug = 'rls-public' returning id$$,
  'active members cannot delete projects'
);

select throws_ok(
  $$insert into public.media_assets (path, title, mime_type, size_bytes)
    values ('uploads/member.jpg', 'Member upload', 'image/jpeg', 100)$$,
  '42501',
  NULL,
  'active members cannot insert media records'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('club-media', 'rls-member-test.jpg')$$,
  '42501',
  NULL,
  'active members cannot upload to the club media bucket'
);

-- Active administrator ------------------------------------------------------
reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
set local role authenticated;

select is(
  (select count(*) from public.projects),
  3::bigint,
  'active administrators see published and draft projects'
);

select lives_ok(
  $$insert into public.projects (slug, title, summary, status, visibility, created_by)
    values ('rls-admin-created', 'Admin project', 'Admin summary', 'draft', 'public', '00000000-0000-4000-8000-0000000000a1')$$,
  'active administrators can create draft projects'
);

select lives_ok(
  $$update public.projects
      set title = 'Admin project updated'
    where slug = 'rls-admin-created'$$,
  'active administrators can update projects'
);

select lives_ok(
  $$delete from public.projects where slug = 'rls-admin-created'$$,
  'active administrators can delete projects'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('club-media', 'rls-admin-test.jpg')$$,
  'active administrators can upload to the club media bucket'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('private-other-bucket', 'rls-admin-other.jpg')$$,
  '42501',
  NULL,
  'administrators cannot write to storage buckets outside club-media'
);

select * from finish();
rollback;
