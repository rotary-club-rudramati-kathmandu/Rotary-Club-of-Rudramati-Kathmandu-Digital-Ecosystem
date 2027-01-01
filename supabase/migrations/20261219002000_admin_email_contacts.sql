-- Admin-managed email contacts.
--
-- Stores email addresses added by administrators for email-related workflows.
-- This is intentionally separate from membership, invitations, auth users, and
-- delivery logs. Removing a contact deletes only this row.

create table public.email_contacts (
  id uuid primary key default gen_random_uuid(),
  email text not null
    check (char_length(btrim(email)) between 3 and 254),
  email_normalized text not null
    generated always as (lower(btrim(email))) stored,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint email_contacts_email_normalized_key unique (email_normalized)
);

comment on table public.email_contacts is
  'Administrator-managed email addresses for email workflows. Not member accounts, invitations, or auth identities.';

alter table public.email_contacts enable row level security;

create policy "Active administrators can read email contacts"
  on public.email_contacts
  for select
  to authenticated
  using (private.is_active_admin());

create policy "Active administrators can add email contacts"
  on public.email_contacts
  for insert
  to authenticated
  with check (private.is_active_admin());

create policy "Active administrators can remove email contacts"
  on public.email_contacts
  for delete
  to authenticated
  using (private.is_active_admin());
