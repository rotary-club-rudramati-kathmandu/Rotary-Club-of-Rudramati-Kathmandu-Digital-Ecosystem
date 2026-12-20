-- Split public and member read policies so anonymous requests never call
-- member-only helper functions. Applied to local Supabase.

drop policy if exists projects_read_published on public.projects;
drop policy if exists news_articles_read_published on public.news_articles;
drop policy if exists announcements_read_published on public.announcements;
drop policy if exists events_read_published on public.events;

create policy projects_read_public
on public.projects for select to anon, authenticated
using (status = 'published' and visibility = 'public');

create policy projects_read_members
on public.projects for select to authenticated
using (
  status = 'published'
  and visibility = 'members'
  and (select private.is_active_member())
);

create policy news_articles_read_public
on public.news_articles for select to anon, authenticated
using (status = 'published' and visibility = 'public');

create policy news_articles_read_members
on public.news_articles for select to authenticated
using (
  status = 'published'
  and visibility = 'members'
  and (select private.is_active_member())
);

create policy announcements_read_public
on public.announcements for select to anon, authenticated
using (status = 'published' and visibility = 'public');

create policy announcements_read_members
on public.announcements for select to authenticated
using (
  status = 'published'
  and visibility = 'members'
  and (select private.is_active_member())
);

create policy events_read_public
on public.events for select to anon, authenticated
using (status = 'published' and visibility = 'public');

create policy events_read_members
on public.events for select to authenticated
using (
  status = 'published'
  and visibility = 'members'
  and (select private.is_active_member())
);
