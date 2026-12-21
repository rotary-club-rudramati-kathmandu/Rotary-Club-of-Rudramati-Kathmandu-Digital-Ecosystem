#!/usr/bin/env bash
# Seeds safe DEMO data into the LOCAL Supabase stack only.
# Usage: bash supabase/seed-local-demo.sh
# It refuses to run unless the local API URL is 127.0.0.1 or localhost.
set -euo pipefail

eval "$(supabase status -o env | sed 's/^/export /')"

case "$API_URL" in
  http://127.0.0.1:54321|http://localhost:54321) ;;
  *) echo "Refusing to seed: this script only targets local Supabase."; exit 1 ;;
esac

PASSWORD='RudramatiDemo!2026'
declare -a EMAILS=(
  "superadmin@rudramati.demo"
  "admin@rudramati.demo"
  "member@rudramati.demo"
  "pending@rudramati.demo"
)

for email in "${EMAILS[@]}"; do
  status=$(curl -s -o /tmp/seed-user.json -w '%{http_code}' \
    -X POST "$API_URL/auth/v1/admin/users" \
    -H "apikey: $SERVICE_ROLE_KEY" \
    -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
    -H 'Content-Type: application/json' \
    -d "{\"email\":\"$email\",\"password\":\"$PASSWORD\",\"email_confirm\":true,\"user_metadata\":{\"full_name\":\"${email%%@*}\"}}")
  if [ "$status" != "200" ] && [ "$status" != "201" ] && [ "$status" != "422" ]; then
    echo "Could not create $email (HTTP $status)"; cat /tmp/seed-user.json; exit 1
  fi
done

uid() {
  PGPASSWORD=postgres psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -Atc \
    "select id from auth.users where email = '$1' limit 1"
}

SUPER_ID=$(uid superadmin@rudramati.demo)
ADMIN_ID=$(uid admin@rudramati.demo)
MEMBER_ID=$(uid member@rudramati.demo)
PENDING_ID=$(uid pending@rudramati.demo)

if [ -z "$SUPER_ID" ] || [ -z "$ADMIN_ID" ] || [ -z "$MEMBER_ID" ] || [ -z "$PENDING_ID" ]; then
  echo "Demo users could not be resolved."; exit 1
fi

PGPASSWORD=postgres psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -v ON_ERROR_STOP=1 <<SQL
-- Local demo only: step aside any earlier test Super Admin so the known demo
-- account can hold the single active Super Admin role.
update public.member_profiles
set role = 'admin'
where role = 'super_admin'
  and email <> 'superadmin@rudramati.demo';

insert into public.member_profiles (id, email, display_name, role, status, approved_at, approved_by)
values
  ('$SUPER_ID', 'superadmin@rudramati.demo', 'Demo Super Admin', 'super_admin', 'active', now(), null),
  ('$ADMIN_ID', 'admin@rudramati.demo', 'Demo Club Admin', 'admin', 'active', now(), '$SUPER_ID'),
  ('$MEMBER_ID', 'member@rudramati.demo', 'Demo Member', 'member', 'active', now(), '$SUPER_ID'),
  ('$PENDING_ID', 'pending@rudramati.demo', 'Demo Pending Member', 'member', 'pending', null, null)
on conflict (id) do update
set display_name = excluded.display_name,
    role = excluded.role,
    status = excluded.status,
    approved_at = excluded.approved_at;

insert into public.platform_bootstrap (singleton, super_admin_id)
values (true, '$SUPER_ID')
on conflict (singleton) do update set super_admin_id = excluded.super_admin_id;

insert into public.projects
  (slug, title, summary, body, category, location, project_date, image_url, status, visibility, featured, published_at, created_by)
values
  ('library-training', 'Library and literacy training', 'Teacher and librarian training to build stronger reading communities in local schools.', 'The club supported a library training programme for teachers and school librarians. Participants learned practical ways to organise reading corners, choose age-appropriate books and run reading sessions with children.

This demo record is seeded locally for the mobile demonstration. Update or replace it from the admin dashboard.', 'Basic Education and Literacy', 'Kathmandu', '2026-11-15', '/images/project-education.webp', 'published', 'public', true, now(), '$SUPER_ID'),
  ('bhotekoshi-flood-relief', 'Bhotekoshi flood relief', 'Emergency relief supplies and recovery support for families affected by flooding.', 'Club members coordinated relief materials for families affected by flooding in the Bhotekoshi area.

This demo record is seeded locally for the mobile demonstration.', 'Disaster Response', 'Bhotekoshi', '2026-09-20', '/images/project-environment.webp', 'published', 'public', true, now(), '$SUPER_ID'),
  ('community-health-checkup', 'Community health check-up', 'Free health screening and awareness sessions for local residents.', 'Volunteer health professionals and club members organised a community health check-up with blood pressure, blood sugar and general wellness screening.

This demo record is seeded locally for the mobile demonstration.', 'Disease Prevention and Treatment', 'Baneshwor, Kathmandu', '2026-10-05', '/images/project-health.webp', 'published', 'public', false, now(), '$SUPER_ID')
on conflict (slug) do nothing;

insert into public.news_articles
  (slug, title, summary, body, category, cover_image_url, status, visibility, published_at, author_id)
values
  ('club-supports-library-training', 'Club supports library training for local schools', 'Teachers and librarians completed a practical training programme on reading corners and book selection.', 'Members of Rotary Club of Rudramati Kathmandu joined teachers and school librarians for a hands-on training session focused on reading corners and book selection.

This demo article is seeded locally for the mobile demonstration and can be edited or removed from the admin dashboard.', 'Project update', '/images/news-fellowship.webp', 'published', 'public', now(), '$ADMIN_ID')
on conflict (slug) do nothing;

insert into public.announcements (title, body, status, visibility, pinned, published_at, created_by)
select 'Welcome to the new member app', 'Use the tabs below to read the latest projects, news, announcements and events. Pull down to refresh any screen.', 'published', 'public', true, now(), '$ADMIN_ID'
where not exists (select 1 from public.announcements where title = 'Welcome to the new member app');

insert into public.announcements (title, body, status, visibility, pinned, published_at, created_by)
select 'Members-only: next board meeting', 'The next club board meeting is open to active members. Please email the secretary if you plan to attend.', 'published', 'members', false, now(), '$ADMIN_ID'
where not exists (select 1 from public.announcements where title = 'Members-only: next board meeting');

insert into public.events
  (slug, title, description, location, starts_at, ends_at, status, visibility, published_at, created_by)
values
  ('weekly-club-meeting', 'Weekly club meeting', 'Regular Monday meeting with fellowship, club updates and project planning.', 'Ananda Bhumi Events, Baneshwor', '2026-12-21T11:45:00Z', '2026-12-21T13:00:00Z', 'published', 'public', now(), '$ADMIN_ID'),
  ('community-cleanup-drive', 'Community cleanup drive', 'Join members and volunteers for a clean-up drive in the neighbourhood.', 'Baneshwor', '2026-11-15T02:00:00Z', '2026-11-15T05:00:00Z', 'published', 'public', now(), '$ADMIN_ID')
on conflict (slug) do nothing;
SQL

echo "Local demo data seeded."
echo "Accounts (password: $PASSWORD):"
for email in "${EMAILS[@]}"; do echo "  - $email"; done
