-- Release 1 content backend: projects, news, announcements, events and media.
-- Public visitors read published public rows. Active members also read
-- published member-only rows. Active administrators (admin, super_admin) can
-- write every row. Authorization stays in PostgreSQL RLS.

create type public.content_status as enum ('draft', 'published', 'archived');
create type public.content_visibility as enum ('public', 'members');

create or replace function private.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_membership_role() is not null, false);
$$;

revoke all on function private.is_active_member() from public, anon;
grant execute on function private.is_active_member() to authenticated, service_role;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null
    check (char_length(btrim(title)) between 1 and 160),
  summary text not null
    check (char_length(btrim(summary)) between 1 and 600),
  body text not null default '',
  category text not null default 'Community Service'
    check (char_length(btrim(category)) between 1 and 80),
  location text,
  project_date date,
  image_url text,
  status public.content_status not null default 'draft',
  visibility public.content_visibility not null default 'public',
  featured boolean not null default false,
  published_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_status_published_idx
  on public.projects (status, visibility, published_at desc);

create table public.news_articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null
    check (char_length(btrim(title)) between 1 and 160),
  summary text not null
    check (char_length(btrim(summary)) between 1 and 600),
  body text not null default '',
  category text not null default 'Club News'
    check (char_length(btrim(category)) between 1 and 80),
  cover_image_url text,
  status public.content_status not null default 'draft',
  visibility public.content_visibility not null default 'public',
  published_at timestamptz,
  author_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index news_articles_status_published_idx
  on public.news_articles (status, visibility, published_at desc);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null
    check (char_length(btrim(title)) between 1 and 160),
  body text not null
    check (char_length(btrim(body)) between 1 and 4000),
  status public.content_status not null default 'draft',
  visibility public.content_visibility not null default 'public',
  pinned boolean not null default false,
  published_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index announcements_status_published_idx
  on public.announcements (status, visibility, published_at desc);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null
    check (char_length(btrim(title)) between 1 and 160),
  description text not null
    check (char_length(btrim(description)) between 1 and 4000),
  location text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  status public.content_status not null default 'draft',
  visibility public.content_visibility not null default 'public',
  published_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_end_after_start
    check (ends_at is null or ends_at >= starts_at)
);

create index events_status_starts_idx
  on public.events (status, visibility, starts_at);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket text not null default 'club-media',
  path text not null unique,
  title text not null
    check (char_length(btrim(title)) between 1 and 160),
  alt_text text not null default ''
    check (char_length(alt_text) <= 300),
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create trigger projects_touch_updated_at
before update on public.projects
for each row execute function private.touch_updated_at();

create trigger news_articles_touch_updated_at
before update on public.news_articles
for each row execute function private.touch_updated_at();

create trigger announcements_touch_updated_at
before update on public.announcements
for each row execute function private.touch_updated_at();

create trigger events_touch_updated_at
before update on public.events
for each row execute function private.touch_updated_at();

alter table public.projects enable row level security;
alter table public.news_articles enable row level security;
alter table public.announcements enable row level security;
alter table public.events enable row level security;
alter table public.media_assets enable row level security;

revoke all on table
  public.projects,
  public.news_articles,
  public.announcements,
  public.events,
  public.media_assets
from public, anon, authenticated;

grant select on table
  public.projects,
  public.news_articles,
  public.announcements,
  public.events,
  public.media_assets
to anon, authenticated;

grant insert, update, delete on table
  public.projects,
  public.news_articles,
  public.announcements,
  public.events,
  public.media_assets
to authenticated;

-- Read policies -------------------------------------------------------------

create policy projects_read_published
on public.projects for select to anon, authenticated
using (
  (status = 'published' and visibility = 'public')
  or (status = 'published' and visibility = 'members' and (select private.is_active_member()))
);

create policy projects_admin_all
on public.projects for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

create policy news_articles_read_published
on public.news_articles for select to anon, authenticated
using (
  (status = 'published' and visibility = 'public')
  or (status = 'published' and visibility = 'members' and (select private.is_active_member()))
);

create policy news_articles_admin_all
on public.news_articles for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

create policy announcements_read_published
on public.announcements for select to anon, authenticated
using (
  (status = 'published' and visibility = 'public')
  or (status = 'published' and visibility = 'members' and (select private.is_active_member()))
);

create policy announcements_admin_all
on public.announcements for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

create policy events_read_published
on public.events for select to anon, authenticated
using (
  (status = 'published' and visibility = 'public')
  or (status = 'published' and visibility = 'members' and (select private.is_active_member()))
);

create policy events_admin_all
on public.events for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

create policy media_assets_read_all
on public.media_assets for select to anon, authenticated
using (true);

create policy media_assets_admin_all
on public.media_assets for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

-- Active member directory RPC: exposes only display name, role and join date.
create or replace function public.list_member_directory()
returns table (
  display_name text,
  role public.membership_role,
  approved_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_active_member() then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  return query
  select profile.display_name, profile.role, profile.approved_at
  from public.member_profiles as profile
  where profile.status = 'active'
  order by profile.display_name;
end;
$$;

revoke all on function public.list_member_directory() from public, anon;
grant execute on function public.list_member_directory() to authenticated;

-- Media storage bucket ------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('club-media', 'club-media', true, 5242880)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit;

create policy club_media_public_read
on storage.objects for select to anon, authenticated
using (bucket_id = 'club-media');

create policy club_media_admin_insert
on storage.objects for insert to authenticated
with check (bucket_id = 'club-media' and (select private.is_active_admin()));

create policy club_media_admin_update
on storage.objects for update to authenticated
using (bucket_id = 'club-media' and (select private.is_active_admin()))
with check (bucket_id = 'club-media' and (select private.is_active_admin()));

create policy club_media_admin_delete
on storage.objects for delete to authenticated
using (bucket_id = 'club-media' and (select private.is_active_admin()));
