begin;

select plan(66);

-- Fixed portal content fixtures. The closing rollback removes all test data.
delete from public.club_memberships
where club_id in (select id from public.clubs where slug like 'portal-content-%')
   or user_id in (
     '00000000-0000-4000-8000-000000000301',
     '00000000-0000-4000-8000-000000000302',
     '00000000-0000-4000-8000-000000000303',
     '00000000-0000-4000-8000-000000000304',
     '00000000-0000-4000-8000-000000000305',
     '00000000-0000-4000-8000-000000000306',
     '00000000-0000-4000-8000-000000000307',
     '00000000-0000-4000-8000-000000000308'
   );
delete from public.projects where slug like 'portal-content-%';
delete from public.news_articles where slug like 'portal-content-%';
delete from public.announcements where title like 'Portal Content %';
delete from public.events where slug like 'portal-content-%';
delete from public.media_assets
where path like 'clubs/00000000-0000-4000-8000-00000000033%'
   or title like 'Portal Content %';
delete from public.clubs
where slug like 'portal-content-%' and parent_club_id is not null;
delete from public.clubs where slug like 'portal-content-%';
delete from public.member_profiles
where id in (
  '00000000-0000-4000-8000-000000000301',
  '00000000-0000-4000-8000-000000000302',
  '00000000-0000-4000-8000-000000000303',
  '00000000-0000-4000-8000-000000000304',
  '00000000-0000-4000-8000-000000000305',
  '00000000-0000-4000-8000-000000000306',
  '00000000-0000-4000-8000-000000000307',
  '00000000-0000-4000-8000-000000000308'
);
delete from auth.users
where id in (
  '00000000-0000-4000-8000-000000000301',
  '00000000-0000-4000-8000-000000000302',
  '00000000-0000-4000-8000-000000000303',
  '00000000-0000-4000-8000-000000000304',
  '00000000-0000-4000-8000-000000000305',
  '00000000-0000-4000-8000-000000000306',
  '00000000-0000-4000-8000-000000000307',
  '00000000-0000-4000-8000-000000000308'
);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000301', 'portal-content-super@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000302', 'portal-content-admin@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000303', 'portal-content-member@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000304', 'portal-content-child-a-admin@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000305', 'portal-content-child-a-member@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000306', 'portal-content-child-b-admin@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000307', 'portal-content-parent-member@example.invalid', now(), '{}'::jsonb),
  ('00000000-0000-4000-8000-000000000308', 'portal-content-child-b-member@example.invalid', now(), '{}'::jsonb);

insert into public.member_profiles
  (id, email, display_name, role, status, approved_at)
values
  ('00000000-0000-4000-8000-000000000301', 'portal-content-super@example.invalid', 'Portal Content Super Admin', 'super_admin', 'active', now()),
  ('00000000-0000-4000-8000-000000000302', 'portal-content-admin@example.invalid', 'Portal Content Main Admin', 'admin', 'active', now()),
  ('00000000-0000-4000-8000-000000000303', 'portal-content-member@example.invalid', 'Portal Content Member', 'member', 'active', now()),
  ('00000000-0000-4000-8000-000000000307', 'portal-content-parent-member@example.invalid', 'Portal Content Parent Member', 'member', 'active', now());

insert into public.clubs
  (id, name, slug, description, parent_club_id, status, created_by)
values
  ('00000000-0000-4000-8000-000000000331', 'Portal Content Parent', 'portal-content-parent', '', null, 'active', '00000000-0000-4000-8000-000000000301'),
  ('00000000-0000-4000-8000-000000000332', 'Portal Content Child A', 'portal-content-child-a', '', '00000000-0000-4000-8000-000000000331', 'active', '00000000-0000-4000-8000-000000000301'),
  ('00000000-0000-4000-8000-000000000333', 'Portal Content Child B', 'portal-content-child-b', '', '00000000-0000-4000-8000-000000000331', 'active', '00000000-0000-4000-8000-000000000301');

insert into public.club_memberships (club_id, user_id, role, status)
values
  ('00000000-0000-4000-8000-000000000331', '00000000-0000-4000-8000-000000000307', 'member', 'active'),
  ('00000000-0000-4000-8000-000000000332', '00000000-0000-4000-8000-000000000304', 'admin', 'active'),
  ('00000000-0000-4000-8000-000000000332', '00000000-0000-4000-8000-000000000305', 'member', 'active'),
  ('00000000-0000-4000-8000-000000000333', '00000000-0000-4000-8000-000000000306', 'admin', 'active'),
  ('00000000-0000-4000-8000-000000000333', '00000000-0000-4000-8000-000000000308', 'member', 'active');

insert into public.projects
  (slug, title, summary, body, status, visibility, published_at, created_by, club_id)
values
  ('portal-content-parent-public', 'Portal Content Parent Public', 'Summary', 'Body', 'published', 'public', now(), '00000000-0000-4000-8000-000000000301', null),
  ('portal-content-parent-members', 'Portal Content Parent Members', 'Summary', 'Body', 'published', 'members', now(), '00000000-0000-4000-8000-000000000301', null),
  ('portal-content-parent-draft', 'Portal Content Parent Draft', 'Summary', 'Body', 'draft', 'public', null, '00000000-0000-4000-8000-000000000301', null),
  ('portal-content-child-a-public', 'Portal Content Child A Public', 'Summary', 'Body', 'published', 'public', now(), '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000332'),
  ('portal-content-child-a-members', 'Portal Content Child A Members', 'Summary', 'Body', 'published', 'members', now(), '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000332'),
  ('portal-content-child-a-draft', 'Portal Content Child A Draft', 'Summary', 'Body', 'draft', 'public', null, '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000332'),
  ('portal-content-child-b-public', 'Portal Content Child B Public', 'Summary', 'Body', 'published', 'public', now(), '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000333'),
  ('portal-content-child-b-members', 'Portal Content Child B Members', 'Summary', 'Body', 'published', 'members', now(), '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000333'),
  ('portal-content-child-b-draft', 'Portal Content Child B Draft', 'Summary', 'Body', 'draft', 'public', null, '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000333');

insert into public.news_articles
  (slug, title, summary, body, status, visibility, published_at, author_id, club_id)
values
  ('portal-content-news-a', 'Portal Content News A', 'Summary', 'Body', 'published', 'public', now(), '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000332'),
  ('portal-content-news-b', 'Portal Content News B', 'Summary', 'Body', 'published', 'public', now(), '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000333');

insert into public.announcements
  (title, body, status, visibility, published_at, created_by, club_id)
values
  ('Portal Content Notice A', 'Body', 'published', 'public', now(), '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000332'),
  ('Portal Content Notice B', 'Body', 'published', 'public', now(), '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000333');

insert into public.events
  (slug, title, description, location, starts_at, ends_at, status, visibility, published_at, created_by, club_id)
values
  ('portal-content-event-a', 'Portal Content Event A', 'Description', 'Kathmandu', now() + interval '1 day', now() + interval '1 day 2 hours', 'published', 'public', now(), '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000332'),
  ('portal-content-event-b', 'Portal Content Event B', 'Description', 'Kathmandu', now() + interval '1 day', now() + interval '1 day 2 hours', 'published', 'public', now(), '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000333');

insert into public.media_assets
  (path, title, alt_text, mime_type, size_bytes, uploaded_by, club_id)
values
  ('clubs/00000000-0000-4000-8000-000000000332/seed.jpg', 'Portal Content Media A', 'Seed image', 'image/jpeg', 1024, '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000332'),
  ('clubs/00000000-0000-4000-8000-000000000333/seed.jpg', 'Portal Content Media B', 'Seed image', 'image/jpeg', 1024, '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000333');

-- Content read visibility ---------------------------------------------------
set local request.jwt.claim.role = 'anon';
set local role anon;

select is(
  (select count(*) from public.projects where slug like 'portal-content-%'),
  1::bigint,
  'anonymous visitors see only published public parent projects'
);

select is(
  (
    select count(*)
    from public.projects
    where slug like 'portal-content-%' and club_id is not null
  ),
  0::bigint,
  'anonymous visitors cannot see any club-scoped projects'
);

select is(
  (
    select count(*)
    from public.projects
    where slug in (
      'portal-content-parent-members',
      'portal-content-parent-draft'
    )
  ),
  0::bigint,
  'anonymous visitors cannot see member-only or draft parent projects'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000303';
set local role authenticated;

select is(
  (select count(*) from public.projects where slug like 'portal-content-%'),
  2::bigint,
  'an active main member sees only parent public and member-only projects'
);

select is(
  (
    select count(*)
    from public.projects
    where slug like 'portal-content-%' and club_id is not null
  ),
  0::bigint,
  'main membership alone does not expose any club-scoped projects'
);

select is(
  (
    select count(*)
    from public.news_articles
    where slug like 'portal-content-%' and club_id is not null
  ),
  0::bigint,
  'main membership alone does not expose club-scoped news'
);

select is(
  (
    select count(*)
    from public.announcements
    where title like 'Portal Content Notice %' and club_id is not null
  ),
  0::bigint,
  'main membership alone does not expose club-scoped announcements'
);

select is(
  (
    select count(*)
    from public.events
    where slug like 'portal-content-%' and club_id is not null
  ),
  0::bigint,
  'main membership alone does not expose club-scoped events'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000307';
set local role authenticated;

select is(
  (
    select count(*)
    from public.projects
    where slug like 'portal-content-%' and club_id = '00000000-0000-4000-8000-000000000332'
  ),
  0::bigint,
  'parent club membership does not expose child club content'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000305';
set local role authenticated;

select is(
  (
    select count(*)
    from public.projects
    where slug like 'portal-content-%' and club_id = '00000000-0000-4000-8000-000000000332'
  ),
  2::bigint,
  'a child club member sees only published content for their club'
);

select is(
  (
    select count(*)
    from public.projects
    where slug = 'portal-content-child-a-draft'
  ),
  0::bigint,
  'a child club member cannot see draft club content'
);

select is(
  (
    select count(*)
    from public.projects
    where slug like 'portal-content-%' and club_id = '00000000-0000-4000-8000-000000000333'
  ),
  0::bigint,
  'a child club member cannot see sibling club projects'
);

select is(
  (
    select count(*)
    from public.projects
    where slug = 'portal-content-parent-members'
  ),
  0::bigint,
  'child club membership does not imply main membership access to parent member content'
);

select is(
  (
    select count(*)
    from public.news_articles
    where slug = 'portal-content-news-b'
  ),
  0::bigint,
  'a child club member cannot see sibling club news'
);

select is(
  (
    select count(*)
    from public.news_articles
    where slug = 'portal-content-news-a'
  ),
  1::bigint,
  'a child club member can see their own club news'
);

select is(
  (
    select count(*)
    from public.announcements
    where title = 'Portal Content Notice B'
  ),
  0::bigint,
  'a child club member cannot see sibling club announcements'
);

select is(
  (
    select count(*)
    from public.events
    where slug = 'portal-content-event-b'
  ),
  0::bigint,
  'a child club member cannot see sibling club events'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000304';
set local role authenticated;

select is(
  (
    select count(*)
    from public.projects
    where slug like 'portal-content-%' and club_id = '00000000-0000-4000-8000-000000000332'
  ),
  3::bigint,
  'a child club admin sees published and draft content for their club'
);

select is(
  (
    select count(*)
    from public.projects
    where slug like 'portal-content-%' and club_id = '00000000-0000-4000-8000-000000000333'
  ),
  0::bigint,
  'a child club admin cannot see sibling club projects'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000306';
set local role authenticated;

select is(
  (
    select count(*)
    from public.projects
    where slug like 'portal-content-%' and club_id = '00000000-0000-4000-8000-000000000332'
  ),
  0::bigint,
  'a sibling club admin cannot see another child club projects'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000301';
set local role authenticated;

select is(
  (select count(*) from public.projects where slug like 'portal-content-%'),
  9::bigint,
  'a Super Admin can see drafts and all parent and club projects'
);

-- Project write boundaries --------------------------------------------------
reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000305';
set local role authenticated;

select throws_ok(
  $$insert into public.projects (slug, title, summary, club_id)
    values (
      'portal-content-member-insert',
      'Portal Content Member Insert',
      'Summary',
      '00000000-0000-4000-8000-000000000332'
    )$$,
  '42501',
  NULL,
  'a club member cannot create projects for their club'
);

select is_empty(
  $$update public.projects
      set title = 'Portal Content Member Update'
    where slug = 'portal-content-child-a-public'
    returning id$$,
  'a club member cannot update their club projects'
);

select is_empty(
  $$delete from public.projects
    where slug = 'portal-content-child-a-public'
    returning id$$,
  'a club member cannot delete their club projects'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000303';
set local role authenticated;

select throws_ok(
  $$insert into public.projects (slug, title, summary)
    values ('portal-content-main-insert', 'Portal Content Main Insert', 'Summary')$$,
  '42501',
  NULL,
  'an active main member cannot create parent projects'
);

select throws_ok(
  $$insert into public.projects (slug, title, summary, club_id)
    values (
      'portal-content-main-club-insert',
      'Portal Content Main Club Insert',
      'Summary',
      '00000000-0000-4000-8000-000000000332'
    )$$,
  '42501',
  NULL,
  'an active main member cannot create club projects'
);

select is_empty(
  $$update public.projects
      set title = 'Portal Content Main Update'
    where slug = 'portal-content-parent-public'
    returning id$$,
  'an active main member cannot update parent projects'
);

select is_empty(
  $$update public.projects
      set title = 'Portal Content Main Club Update'
    where slug = 'portal-content-child-a-public'
    returning id$$,
  'an active main member cannot update club projects'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000307';
set local role authenticated;

select throws_ok(
  $$insert into public.projects (slug, title, summary, club_id)
    values (
      'portal-content-parent-member-insert',
      'Portal Content Parent Member Insert',
      'Summary',
      '00000000-0000-4000-8000-000000000331'
    )$$,
  '42501',
  NULL,
  'a parent club member cannot create parent club content'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000304';
set local role authenticated;

select lives_ok(
  $$insert into public.projects
      (slug, title, summary, body, status, visibility, club_id, created_by)
    values (
      'portal-content-child-a-created',
      'Portal Content Child A Created',
      'Summary',
      'Body',
      'draft',
      'public',
      '00000000-0000-4000-8000-000000000332',
      '00000000-0000-4000-8000-000000000304'
    )$$,
  'a child club admin can create projects for their own club'
);

select is(
  (
    select club_id::text
    from public.projects
    where slug = 'portal-content-child-a-created'
  ),
  '00000000-0000-4000-8000-000000000332',
  'a club admin-created project is owned by the requested club'
);

select lives_ok(
  $$update public.projects
      set title = 'Portal Content Child A Created Updated'
    where slug = 'portal-content-child-a-created'$$,
  'a child club admin can update their own club projects'
);

select is(
  (
    select title
    from public.projects
    where slug = 'portal-content-child-a-created'
  ),
  'Portal Content Child A Created Updated',
  'the club admin project update is persisted'
);

select throws_ok(
  $$update public.projects
      set club_id = '00000000-0000-4000-8000-000000000333'
    where slug = 'portal-content-child-a-created'$$,
  '42501',
  NULL,
  'a club admin cannot move a project to another club'
);

select lives_ok(
  $$delete from public.projects
    where slug = 'portal-content-child-a-created'$$,
  'a child club admin can delete their own club projects'
);

select is(
  (
    select count(*)
    from public.projects
    where slug = 'portal-content-child-a-created'
  ),
  0::bigint,
  'the club admin project deletion is persisted'
);

select throws_ok(
  $$insert into public.projects (slug, title, summary, club_id)
    values (
      'portal-content-child-a-forged',
      'Portal Content Child A Forged',
      'Summary',
      '00000000-0000-4000-8000-000000000333'
    )$$,
  '42501',
  NULL,
  'a child club admin cannot create projects for another club'
);

select throws_ok(
  $$insert into public.projects (slug, title, summary)
    values (
      'portal-content-child-a-parent',
      'Portal Content Child A Parent',
      'Summary'
    )$$,
  '42501',
  NULL,
  'a child club admin cannot create parent-level projects'
);

select is_empty(
  $$update public.projects
      set title = 'Portal Content Child B Hijacked'
    where slug = 'portal-content-child-b-public'
    returning id$$,
  'a child club admin cannot update another club projects'
);

select is_empty(
  $$delete from public.projects
    where slug = 'portal-content-child-b-public'
    returning id$$,
  'a child club admin cannot delete another club projects'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000306';
set local role authenticated;

select is_empty(
  $$update public.projects
      set title = 'Portal Content Child A Hijacked'
    where slug = 'portal-content-child-a-public'
    returning id$$,
  'a sibling club admin cannot update another club projects'
);

select is_empty(
  $$delete from public.projects
    where slug = 'portal-content-child-a-public'
    returning id$$,
  'a sibling club admin cannot delete another club projects'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000301';
set local role authenticated;

select lives_ok(
  $$insert into public.projects (slug, title, summary, status, visibility)
    values (
      'portal-content-super-created',
      'Portal Content Super Created',
      'Summary',
      'draft',
      'public'
    )$$,
  'a Super Admin can create parent projects'
);

select lives_ok(
  $$update public.projects
      set title = 'Portal Content Super Created Updated'
    where slug = 'portal-content-super-created'$$,
  'a Super Admin can update parent projects'
);

select lives_ok(
  $$delete from public.projects
    where slug = 'portal-content-super-created'$$,
  'a Super Admin can delete parent projects'
);

-- Other content tables enforce the same club boundaries ---------------------
reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000305';
set local role authenticated;

select throws_ok(
  $$insert into public.news_articles (slug, title, summary, club_id)
    values (
      'portal-content-news-member',
      'Portal Content News Member',
      'Summary',
      '00000000-0000-4000-8000-000000000332'
    )$$,
  '42501',
  NULL,
  'a club member cannot create club news'
);

select throws_ok(
  $$insert into public.announcements (title, body, club_id)
    values (
      'Portal Content Notice Member',
      'Body',
      '00000000-0000-4000-8000-000000000332'
    )$$,
  '42501',
  NULL,
  'a club member cannot create club announcements'
);

select throws_ok(
  $$insert into public.events
      (slug, title, description, location, starts_at, ends_at, club_id)
    values (
      'portal-content-event-member',
      'Portal Content Event Member',
      'Description',
      'Kathmandu',
      now() + interval '1 day',
      now() + interval '1 day 2 hours',
      '00000000-0000-4000-8000-000000000332'
    )$$,
  '42501',
  NULL,
  'a club member cannot create club events'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000304';
set local role authenticated;

select lives_ok(
  $$insert into public.news_articles (slug, title, summary, body, club_id)
    values (
      'portal-content-news-a-created',
      'Portal Content News A Created',
      'Summary',
      'Body',
      '00000000-0000-4000-8000-000000000332'
    )$$,
  'a club admin can create news for their own club'
);

select throws_ok(
  $$insert into public.news_articles (slug, title, summary, club_id)
    values (
      'portal-content-news-b-forged',
      'Portal Content News B Forged',
      'Summary',
      '00000000-0000-4000-8000-000000000333'
    )$$,
  '42501',
  NULL,
  'a club admin cannot create news for another club'
);

select is_empty(
  $$update public.news_articles
      set title = 'Portal Content News B Hijacked'
    where slug = 'portal-content-news-b'
    returning id$$,
  'a club admin cannot update another club news'
);

select lives_ok(
  $$insert into public.announcements (title, body, club_id)
    values (
      'Portal Content Notice A Created',
      'Body',
      '00000000-0000-4000-8000-000000000332'
    )$$,
  'a club admin can create announcements for their own club'
);

select throws_ok(
  $$insert into public.announcements (title, body)
    values ('Portal Content Notice Parent Forged', 'Body')$$,
  '42501',
  NULL,
  'a club admin cannot create parent-level announcements'
);

select is_empty(
  $$update public.announcements
      set title = 'Portal Content Notice B Hijacked'
    where title = 'Portal Content Notice B'
    returning id$$,
  'a club admin cannot update another club announcements'
);

select lives_ok(
  $$insert into public.events
      (slug, title, description, location, starts_at, ends_at, club_id)
    values (
      'portal-content-event-a-created',
      'Portal Content Event A Created',
      'Description',
      'Kathmandu',
      now() + interval '1 day',
      now() + interval '1 day 2 hours',
      '00000000-0000-4000-8000-000000000332'
    )$$,
  'a club admin can create events for their own club'
);

select throws_ok(
  $$insert into public.events
      (slug, title, description, location, starts_at, ends_at, club_id)
    values (
      'portal-content-event-b-forged',
      'Portal Content Event B Forged',
      'Description',
      'Kathmandu',
      now() + interval '1 day',
      now() + interval '1 day 2 hours',
      '00000000-0000-4000-8000-000000000333'
    )$$,
  '42501',
  NULL,
  'a club admin cannot create events for another club'
);

select is_empty(
  $$delete from public.events
    where slug = 'portal-content-event-b'
    returning id$$,
  'a club admin cannot delete another club events'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000306';
set local role authenticated;

select is_empty(
  $$update public.events
      set title = 'Portal Content Event A Hijacked'
    where slug = 'portal-content-event-a'
    returning id$$,
  'a sibling club admin cannot update another club events'
);

-- Media metadata write authorization ----------------------------------------
reset role;
set local request.jwt.claim.role = 'anon';
set local role anon;

select throws_ok(
  $$insert into public.media_assets (path, title, mime_type, size_bytes)
    values ('clubs/00000000-0000-4000-8000-000000000332/anon.jpg', 'Portal Content Anon', 'image/jpeg', 100)$$,
  '42501',
  NULL,
  'anonymous visitors cannot insert media metadata'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000305';
set local role authenticated;

select throws_ok(
  $$insert into public.media_assets (path, title, mime_type, size_bytes, club_id)
    values (
      'clubs/00000000-0000-4000-8000-000000000332/member.jpg',
      'Portal Content Member Media',
      'image/jpeg',
      100,
      '00000000-0000-4000-8000-000000000332'
    )$$,
  '42501',
  NULL,
  'a club member cannot insert media metadata'
);

select is_empty(
  $$update public.media_assets
      set title = 'Portal Content Media A Updated By Member'
    where path = 'clubs/00000000-0000-4000-8000-000000000332/seed.jpg'
    returning id$$,
  'a club member cannot update club media metadata'
);

reset role;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000304';
set local role authenticated;

select lives_ok(
  $$insert into public.media_assets
      (path, title, alt_text, mime_type, size_bytes, uploaded_by, club_id)
    values (
      'clubs/00000000-0000-4000-8000-000000000332/admin.jpg',
      'Portal Content Media A Created',
      'Club image',
      'image/jpeg',
      512,
      '00000000-0000-4000-8000-000000000304',
      '00000000-0000-4000-8000-000000000332'
    )$$,
  'a club admin can insert media metadata for their own club'
);

select throws_ok(
  $$insert into public.media_assets (path, title, mime_type, size_bytes, club_id)
    values (
      'clubs/00000000-0000-4000-8000-000000000333/forged.jpg',
      'Portal Content Media B Forged',
      'image/jpeg',
      512,
      '00000000-0000-4000-8000-000000000333'
    )$$,
  '42501',
  NULL,
  'a club admin cannot insert media metadata for another club'
);

select is_empty(
  $$update public.media_assets
      set title = 'Portal Content Media B Hijacked'
    where path = 'clubs/00000000-0000-4000-8000-000000000333/seed.jpg'
    returning id$$,
  'a club admin cannot update another club media metadata'
);

select is_empty(
  $$delete from public.media_assets
    where path = 'clubs/00000000-0000-4000-8000-000000000333/seed.jpg'
    returning id$$,
  'a club admin cannot delete another club media metadata'
);

select is(
  (
    select title
    from public.media_assets
    where path = 'clubs/00000000-0000-4000-8000-000000000332/admin.jpg'
  ),
  'Portal Content Media A Created',
  'the club admin media metadata insert is persisted'
);

select * from finish();
rollback;
