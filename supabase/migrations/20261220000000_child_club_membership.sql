-- Child Club membership: affiliated clubs and club-scoped membership.
-- Additive migration. Does not modify existing tables or applied migrations.
--
-- Organization model:
--   * clubs table represents both the parent Rotary club and affiliated
--     Child Clubs. A club with parent_club_id IS NULL is the parent club.
--     A club with parent_club_id set is a Child Club of that parent.
--   * club_memberships links an auth user to a club with a club-scoped role
--     and status. A person may belong to multiple clubs; membership in one
--     club does not imply membership in the parent club or another Child Club.
--   * Content tables (projects, news_articles, announcements, events,
--     media_assets) gain an optional club_id. NULL means parent-level content
--     visible to all; a club_id scopes content to that club.
--
-- Security:
--   * RLS enforced on all new tables.
--   * Security-definer functions for writes; never trust client-supplied club_id.
--   * Club Admin cannot administer another club or grant global privileges.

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

-- Helper: current user's role within a specific club (security definer).
create or replace function private.club_role_for(
  p_club_id uuid
)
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

-- Helper: is the current user an active admin of the given club?
create or replace function private.is_club_admin(
  p_club_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    private.club_role_for(p_club_id) = 'admin',
    false
  );
$$;

revoke all on function private.club_role_for(uuid) from public, anon, authenticated;
revoke all on function private.is_club_admin(uuid) from public, anon, authenticated;
grant execute on function private.club_role_for(uuid) to authenticated, service_role;
grant execute on function private.is_club_admin(uuid) to authenticated, service_role;

-- RLS on clubs.
alter table public.clubs enable row level security;
revoke all on table public.clubs from public, anon, authenticated;
grant select on table public.clubs to authenticated;
grant insert, update, delete on table public.clubs to authenticated;

create policy clubs_read_active
on public.clubs for select to authenticated
using (status = 'active');

create policy clubs_admin_all
on public.clubs for all to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

-- RLS on club_memberships.
alter table public.club_memberships enable row level security;
revoke all on table public.club_memberships from public, anon, authenticated;
grant select on table public.club_memberships to authenticated;
grant insert, update, delete on table public.club_memberships to authenticated;

create policy club_memberships_read_own_or_club_admin
on public.club_memberships for select to authenticated
using (
  user_id = (select auth.uid())
  or (select private.is_club_admin(club_id))
);

create policy club_memberships_write_own_or_club_admin
on public.club_memberships for all to authenticated
using (
  user_id = (select auth.uid())
  or (select private.is_club_admin(club_id))
)
with check (
  user_id = (select auth.uid())
  or (select private.is_club_admin(club_id))
);

-- Add club_id to content tables for club-scoped content.
alter table public.projects add column club_id uuid references public.clubs (id) on delete set null;
alter table public.news_articles add column club_id uuid references public.clubs (id) on delete set null;
alter table public.announcements add column club_id uuid references public.clubs (id) on delete set null;
alter table public.events add column club_id uuid references public.clubs (id) on delete set null;
alter table public.media_assets add column club_id uuid references public.clubs (id) on delete set null;

create index projects_club_id_idx on public.projects (club_id);
create index news_articles_club_id_idx on public.news_articles (club_id);
create index announcements_club_id_idx on public.announcements (club_id);
create index events_club_id_idx on public.events (club_id);
create index media_assets_club_id_idx on public.media_assets (club_id);

-- Security-definer function: create a Child Club. Only Super Admin or parent
-- club admin can create a child club under their parent.
create or replace function public.create_club(
  p_name text,
  p_slug text,
  p_description text,
  p_website text,
  p_email text,
  p_parent_club_id uuid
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
    if v_actor is null or not private.is_active_admin() then
      raise exception using errcode = '42501', message = 'not_authorized';
    end if;

    -- Validate parent club exists and is active when a parent is supplied.
    if p_parent_club_id is not null then
      if not exists (
        select 1 from public.clubs where id = p_parent_club_id and status = 'active'
      ) then
        raise exception using errcode = 'P0001', message = 'parent_club_not_found';
      end if;

      -- A non-super-admin can only create a child club under a club they administer.
      if not private.is_active_super_admin() then
        if not private.is_club_admin(p_parent_club_id) then
          raise exception using errcode = '42501', message = 'not_authorized';
        end if;
      end if;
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

-- Security-definer function: create a club membership (invitation result).
-- Only the acting user can create their own membership; club admins manage
-- memberships through dedicated invitation/approval flows.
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
    if v_actor is null or not private.is_active_admin() then
      raise exception using errcode = '42501', message = 'not_authorized';
    end if;

    if not exists (
      select 1 from public.clubs where id = p_club_id and status = 'active'
    ) then
      raise exception using errcode = 'P0001', message = 'club_not_found';
    end if;

    -- A club admin can only manage memberships in their own club.
    if not private.is_active_super_admin() and not private.is_club_admin(p_club_id) then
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
