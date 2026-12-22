-- Portal platform: affiliated clubs, club-scoped membership, and club-scoped content.
-- Additive migration. Existing parent-level content remains available.

create type public.club_status as enum ('active', 'inactive');

create type public.club_role as enum ('member', 'admin');

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (char_length(btrim(name)) between 1 and 160),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 120),
  description text not null default ''
    check (char_length(btrim(description)) <= 2000),
  website text,
  email text,
  logo_url text,
  parent_club_id uuid references public.clubs (id) on delete restrict,
  status public.club_status not null default 'active',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index clubs_parent_club_id_idx on public.clubs (parent_club_id);
create index clubs_status_idx on public.clubs (status);

create table public.club_memberships (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.club_role not null default 'member',
  status public.club_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint club_memberships_unique_club_user
    unique (club_id, user_id)
);

create index club_memberships_club_id_idx on public.club_memberships (club_id);
create index club_memberships_user_id_idx on public.club_memberships (user_id);
create index club_memberships_status_idx on public.club_memberships (status);

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger clubs_touch_updated_at
before update on public.clubs
for each row execute function private.touch_updated_at();

create trigger club_memberships_touch_updated_at
before update on public.club_memberships
for each row execute function private.touch_updated_at();

create or replace function private.club_role_for(p_club_id uuid)
returns public.club_role
language sql
stable
security definer
set search_path = ''
as $$
  select membership.role
  from public.club_memberships as membership
  where membership.club_id = p_club_id
    and membership.user_id = (select auth.uid())
    and membership.status = 'active'
  limit 1;
$$;

create or replace function private.is_club_admin(p_club_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.club_role_for(p_club_id) = 'admin', false);
$$;

create or replace function private.is_club_member(p_club_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.club_memberships as membership
    where membership.club_id = p_club_id
      and membership.user_id = (select auth.uid())
      and membership.status = 'active'
  );
$$;

revoke all on function private.club_role_for(uuid) from public, anon, authenticated;
revoke all on function private.is_club_admin(uuid) from public, anon, authenticated;
revoke all on function private.is_club_member(uuid) from public, anon, authenticated;
grant execute on function private.club_role_for(uuid) to authenticated, service_role;
grant execute on function private.is_club_admin(uuid) to authenticated, service_role;
grant execute on function private.is_club_member(uuid) to authenticated, service_role;

alter table public.clubs enable row level security;
revoke all on table public.clubs from public, anon, authenticated;
grant select on table public.clubs to authenticated;
grant insert, update, delete on table public.clubs to authenticated;

create policy clubs_read_active
on public.clubs for select to authenticated
using (status = 'active');

create policy clubs_main_admin_all
on public.clubs for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

create policy clubs_club_admin_update
on public.clubs for update to authenticated
using ((select private.is_club_admin(id)))
with check ((select private.is_club_admin(id)));

alter table public.club_memberships enable row level security;
revoke all on table public.club_memberships from public, anon, authenticated;
grant select on table public.club_memberships to authenticated;
grant insert, update, delete on table public.club_memberships to authenticated;

create policy club_memberships_read
on public.club_memberships for select to authenticated
using (
  user_id = (select auth.uid())
  or (select private.is_club_admin(club_id))
  or (select private.is_active_admin())
);

create policy club_memberships_write
on public.club_memberships for all to authenticated
using (
  (select private.is_club_admin(club_id))
  or (select private.is_active_admin())
)
with check (
  (select private.is_club_admin(club_id))
  or (select private.is_active_admin())
);

alter table public.projects add column if not exists club_id uuid references public.clubs (id) on delete set null;
alter table public.news_articles add column if not exists club_id uuid references public.clubs (id) on delete set null;
alter table public.announcements add column if not exists club_id uuid references public.clubs (id) on delete set null;
alter table public.events add column if not exists club_id uuid references public.clubs (id) on delete set null;
alter table public.media_assets add column if not exists club_id uuid references public.clubs (id) on delete set null;

create index if not exists projects_club_id_idx on public.projects (club_id);
create index if not exists news_articles_club_id_idx on public.news_articles (club_id);
create index if not exists announcements_club_id_idx on public.announcements (club_id);
create index if not exists events_club_id_idx on public.events (club_id);
create index if not exists media_assets_club_id_idx on public.media_assets (club_id);

-- Content reads: parent public/member content plus club content for club members.
drop policy if exists projects_read_public on public.projects;
drop policy if exists projects_read_members on public.projects;
drop policy if exists news_articles_read_public on public.news_articles;
drop policy if exists news_articles_read_members on public.news_articles;
drop policy if exists announcements_read_public on public.announcements;
drop policy if exists announcements_read_members on public.announcements;
drop policy if exists events_read_public on public.events;
drop policy if exists events_read_members on public.events;

create policy projects_read_parent_public
on public.projects for select to anon, authenticated
using (club_id is null and status = 'published' and visibility = 'public');

create policy projects_read_parent_members
on public.projects for select to authenticated
using (
  club_id is null
  and status = 'published'
  and visibility = 'members'
  and (select private.is_active_member())
);

create policy projects_read_club
on public.projects for select to authenticated
using (
  club_id is not null
  and status = 'published'
  and (select private.is_club_member(club_id))
);

create policy news_articles_read_parent_public
on public.news_articles for select to anon, authenticated
using (club_id is null and status = 'published' and visibility = 'public');

create policy news_articles_read_parent_members
on public.news_articles for select to authenticated
using (
  club_id is null
  and status = 'published'
  and visibility = 'members'
  and (select private.is_active_member())
);

create policy news_articles_read_club
on public.news_articles for select to authenticated
using (
  club_id is not null
  and status = 'published'
  and (select private.is_club_member(club_id))
);

create policy announcements_read_parent_public
on public.announcements for select to anon, authenticated
using (club_id is null and status = 'published' and visibility = 'public');

create policy announcements_read_parent_members
on public.announcements for select to authenticated
using (
  club_id is null
  and status = 'published'
  and visibility = 'members'
  and (select private.is_active_member())
);

create policy announcements_read_club
on public.announcements for select to authenticated
using (
  club_id is not null
  and status = 'published'
  and (select private.is_club_member(club_id))
);

create policy events_read_parent_public
on public.events for select to anon, authenticated
using (club_id is null and status = 'published' and visibility = 'public');

create policy events_read_parent_members
on public.events for select to authenticated
using (
  club_id is null
  and status = 'published'
  and visibility = 'members'
  and (select private.is_active_member())
);

create policy events_read_club
on public.events for select to authenticated
using (
  club_id is not null
  and status = 'published'
  and (select private.is_club_member(club_id))
);

-- Main admins manage all content; club admins manage only their own club.
drop policy if exists projects_admin_all on public.projects;
drop policy if exists news_articles_admin_all on public.news_articles;
drop policy if exists announcements_admin_all on public.announcements;
drop policy if exists events_admin_all on public.events;
drop policy if exists media_assets_admin_all on public.media_assets;

create policy projects_admin_all
on public.projects for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

create policy projects_club_admin_all
on public.projects for all to authenticated
using (club_id is not null and (select private.is_club_admin(club_id)))
with check (club_id is not null and (select private.is_club_admin(club_id)));

create policy news_articles_admin_all
on public.news_articles for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

create policy news_articles_club_admin_all
on public.news_articles for all to authenticated
using (club_id is not null and (select private.is_club_admin(club_id)))
with check (club_id is not null and (select private.is_club_admin(club_id)));

create policy announcements_admin_all
on public.announcements for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

create policy announcements_club_admin_all
on public.announcements for all to authenticated
using (club_id is not null and (select private.is_club_admin(club_id)))
with check (club_id is not null and (select private.is_club_admin(club_id)));

create policy events_admin_all
on public.events for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

create policy events_club_admin_all
on public.events for all to authenticated
using (club_id is not null and (select private.is_club_admin(club_id)))
with check (club_id is not null and (select private.is_club_admin(club_id)));

create policy media_assets_admin_all
on public.media_assets for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

create policy media_assets_club_admin_all
on public.media_assets for all to authenticated
using (club_id is not null and (select private.is_club_admin(club_id)))
with check (club_id is not null and (select private.is_club_admin(club_id)));

-- Security-definer club management functions.
create or replace function public.create_club(
  p_name text,
  p_slug text,
  p_description text default '',
  p_website text default null,
  p_email text default null,
  p_parent_club_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_club_id uuid;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;

  if p_parent_club_id is not null then
    if not exists (
      select 1 from public.clubs where id = p_parent_club_id and status = 'active'
    ) then
      raise exception using errcode = 'P0001', message = 'parent_club_not_found';
    end if;

    if not private.is_active_super_admin()
      and not private.is_club_admin(p_parent_club_id) then
      raise exception using errcode = '42501', message = 'not_authorized';
    end if;
  elsif not private.is_active_super_admin() then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  insert into public.clubs (
    name, slug, description, website, email, parent_club_id, created_by
  )
  values (
    p_name, p_slug, p_description, p_website, p_email, p_parent_club_id, v_actor
  )
  returning id into v_club_id;

  return v_club_id;
end;
$$;

revoke all on function public.create_club(text, text, text, text, text, uuid) from public, anon;
grant execute on function public.create_club(text, text, text, text, text, uuid) to authenticated;

create or replace function public.create_club_membership(
  p_club_id uuid,
  p_user_id uuid,
  p_role public.club_role,
  p_status public.club_status
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_membership_id uuid;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;

  if not exists (
    select 1 from public.clubs where id = p_club_id and status = 'active'
  ) then
    raise exception using errcode = 'P0001', message = 'club_not_found';
  end if;

  if not private.is_active_super_admin()
    and not private.is_club_admin(p_club_id) then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  insert into public.club_memberships (
    club_id, user_id, role, status
  )
  values (
    p_club_id, p_user_id, p_role, p_status
  )
  on conflict (club_id, user_id) do update
  set role = excluded.role,
      status = excluded.status,
      updated_at = now()
  returning id into v_membership_id;

  return v_membership_id;
end;
$$;

revoke all on function public.create_club_membership(uuid, uuid, public.club_role, public.club_status) from public, anon;
grant execute on function public.create_club_membership(uuid, uuid, public.club_role, public.club_status) to authenticated;
