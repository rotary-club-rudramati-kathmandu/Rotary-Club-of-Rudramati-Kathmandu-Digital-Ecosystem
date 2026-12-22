-- PROPOSAL ONLY — DO NOT APPLY.
--
-- This file is deliberately stored under docs/proposals/, NOT under
-- supabase/migrations/. It has not been applied to any database (local or
-- hosted), and no production database was changed by this work. Applying it
-- requires explicit review/approval and an operational plan for the worker,
-- retention, and monitoring described in docs/proposals/email-outbox.md.

create table if not exists public.email_delivery_outbox (
  id uuid primary key default gen_random_uuid(),
  -- Same deterministic value passed to the provider Idempotency-Key header.
  -- Unique at the database layer to prevent duplicate queued work.
  dedupe_key text not null unique,
  template_id text not null,
  -- Recipient and rendered payload are personal data: apply the approved
  -- retention/purge policy before enabling this table in any environment.
  recipient text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'sending', 'sent', 'failed', 'dead')),
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  provider_name text,
  provider_message_id text,
  -- Safe, provider-neutral error code only. Never store tokens or bodies here.
  last_error_code text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists email_delivery_outbox_due_idx
  on public.email_delivery_outbox (status, next_attempt_at);

alter table public.email_delivery_outbox enable row level security;

-- No policies are granted: only the service role (bypassing RLS) may read or
-- write outbox rows. Do not expose this table to anon or authenticated users.
