-- Centralized Rotary email notification center.
--
-- Additive migration. It does not modify existing content or membership rows.
-- All privileged queue tables are service-role only and have RLS enabled with
-- no client policies. Event creation is attached to committed mutations so a
-- request crash after publication cannot lose the notification.

create table if not exists public.email_notification_settings (
  singleton boolean primary key default true check (singleton),
  delivery_enabled boolean not null default false,
  event_overrides jsonb not null default '{}'::jsonb
    check (jsonb_typeof(event_overrides) = 'object'),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.email_notification_settings (singleton)
values (true)
on conflict (singleton) do nothing;

create table if not exists public.email_notification_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null
    check (
      event_type in (
        'membership.invitation_created',
        'membership.invitation_reissued',
        'membership.invitation_accepted',
        'membership.approved',
        'membership.rejected',
        'membership.revoked',
        'admin.invitation_delivery_failed',
        'event.published',
        'event.updated',
        'event.cancelled',
        'project.published',
        'project.updated',
        'news.published',
        'news.updated',
        'announcement.published',
        'announcement.updated'
      )
    ),
  entity_type text not null
    check (
      entity_type in (
        'invitation',
        'member',
        'event',
        'project',
        'news',
        'announcement',
        'admin'
      )
    ),
  entity_id uuid,
  idempotency_key text not null unique,
  payload jsonb not null default '{}'::jsonb
    check (jsonb_typeof(payload) = 'object'),
  status text not null default 'queued'
    check (
      status in (
        'queued',
        'processing',
        'dispatched',
        'completed',
        'failed',
        'dead',
        'skipped'
      )
    ),
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 5 check (max_attempts between 1 and 20),
  next_attempt_at timestamptz not null default now(),
  locked_at timestamptz,
  locked_by text,
  last_error_code text,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists email_notification_events_due_idx
  on public.email_notification_events (status, next_attempt_at);
create index if not exists email_notification_events_created_idx
  on public.email_notification_events (created_at desc);

create table if not exists public.email_notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.email_notification_events (id) on delete cascade,
  recipient_email text not null
    check (
      recipient_email = lower(btrim(recipient_email))
      and recipient_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    ),
  recipient_name text,
  template_id text not null,
  variables jsonb not null default '{}'::jsonb
    check (jsonb_typeof(variables) = 'object'),
  idempotency_key text not null unique,
  status text not null default 'queued'
    check (
      status in (
        'queued',
        'processing',
        'sent',
        'delivered',
        'bounced',
        'complained',
        'failed',
        'dead',
        'skipped',
        'suppressed'
      )
    ),
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 5 check (max_attempts between 1 and 20),
  next_attempt_at timestamptz not null default now(),
  locked_at timestamptz,
  locked_by text,
  provider_name text,
  provider_message_id text,
  last_error_code text,
  sent_at timestamptz,
  delivered_at timestamptz,
  bounced_at timestamptz,
  complained_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, recipient_email)
);

create index if not exists email_notification_deliveries_due_idx
  on public.email_notification_deliveries (status, next_attempt_at);
create index if not exists email_notification_deliveries_event_idx
  on public.email_notification_deliveries (event_id, created_at desc);
create index if not exists email_notification_deliveries_provider_idx
  on public.email_notification_deliveries (provider_message_id);
create index if not exists email_notification_deliveries_created_idx
  on public.email_notification_deliveries (created_at desc);

create table if not exists public.email_suppressions (
  email text primary key
    check (email = lower(btrim(email)) and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  reason text not null
    check (reason in ('bounce', 'complaint', 'manual')),
  provider_message_id text,
  created_at timestamptz not null default now()
);

create trigger email_notification_settings_touch_updated_at
before update on public.email_notification_settings
for each row execute function private.touch_updated_at();

create trigger email_notification_events_touch_updated_at
before update on public.email_notification_events
for each row execute function private.touch_updated_at();

create trigger email_notification_deliveries_touch_updated_at
before update on public.email_notification_deliveries
for each row execute function private.touch_updated_at();

alter table public.email_notification_settings enable row level security;
alter table public.email_notification_events enable row level security;
alter table public.email_notification_deliveries enable row level security;
alter table public.email_suppressions enable row level security;

revoke all on table
  public.email_notification_settings,
  public.email_notification_events,
  public.email_notification_deliveries,
  public.email_suppressions
from public, anon, authenticated;

grant select, insert, update, delete on table
  public.email_notification_settings,
  public.email_notification_events,
  public.email_notification_deliveries,
  public.email_suppressions
to service_role;

-- Content event trigger ------------------------------------------------------

create or replace function private.enqueue_content_email_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prefix text;
  v_event text;
  v_key text;
  v_old jsonb;
  v_new jsonb;
  v_old_material jsonb;
  v_new_material jsonb;
  v_payload jsonb;
begin
  if TG_TABLE_NAME = 'projects' then
    v_prefix := 'project';
  elsif TG_TABLE_NAME = 'news_articles' then
    v_prefix := 'news';
  elsif TG_TABLE_NAME = 'announcements' then
    v_prefix := 'announcement';
  elsif TG_TABLE_NAME = 'events' then
    v_prefix := 'event';
  else
    raise exception using errcode = 'P0001', message = 'unsupported_content_table';
  end if;

  if TG_OP = 'DELETE' then
    if TG_TABLE_NAME = 'events' and OLD.status = 'published' then
      v_old := to_jsonb(OLD);
      v_event := 'event.cancelled';
      v_key := v_event || ':' || OLD.id::text || ':delete:' || extract(epoch from OLD.updated_at)::text;
      v_payload := jsonb_build_object(
        'id', v_old ->> 'id',
        'title', v_old ->> 'title',
        'summary', coalesce(v_old ->> 'summary', v_old ->> 'description', ''),
        'slug', coalesce(v_old ->> 'slug', ''),
        'location', coalesce(v_old ->> 'location', ''),
        'starts_at', v_old ->> 'starts_at',
        'ends_at', v_old ->> 'ends_at',
        'visibility', v_old ->> 'visibility',
        'published_at', v_old ->> 'published_at',
        'status', v_old ->> 'status'
      );
      insert into public.email_notification_events (
        event_type, entity_type, entity_id, idempotency_key, payload
      )
      values (v_event, 'event', OLD.id, v_key, v_payload)
      on conflict (idempotency_key) do nothing;
    end if;
    return OLD;
  end if;

  v_new := to_jsonb(NEW);

  if TG_OP = 'INSERT' then
    if NEW.status = 'published' then
      v_event := v_prefix || '.published';
      v_key := v_event || ':' || NEW.id::text || ':' || extract(epoch from coalesce(NEW.published_at, NEW.updated_at))::text;
    end if;
  elsif TG_OP = 'UPDATE' then
    if OLD.status <> 'published' and NEW.status = 'published' then
      v_event := v_prefix || '.published';
      v_key := v_event || ':' || NEW.id::text || ':' || extract(epoch from coalesce(NEW.published_at, NEW.updated_at))::text;
    elsif OLD.status = 'published' and NEW.status = 'published' then
      v_old_material := to_jsonb(OLD) - 'updated_at' - 'created_at' - 'published_at';
      v_new_material := to_jsonb(NEW) - 'updated_at' - 'created_at' - 'published_at';
      if v_new_material is distinct from v_old_material then
        v_event := v_prefix || '.updated';
        v_key := v_event || ':' || NEW.id::text || ':' || extract(epoch from NEW.updated_at)::text;
      end if;
    elsif TG_TABLE_NAME = 'events' and OLD.status = 'published' and NEW.status = 'archived' then
      v_event := 'event.cancelled';
      v_key := v_event || ':' || NEW.id::text || ':' || extract(epoch from NEW.updated_at)::text;
    end if;
  end if;

  if v_event is null then
    return NEW;
  end if;

  v_payload := jsonb_build_object(
    'id', v_new ->> 'id',
    'title', v_new ->> 'title',
    'summary', coalesce(v_new ->> 'summary', v_new ->> 'description', ''),
    'body', left(coalesce(v_new ->> 'body', ''), 1200),
    'slug', coalesce(v_new ->> 'slug', ''),
    'category', coalesce(v_new ->> 'category', ''),
    'location', coalesce(v_new ->> 'location', ''),
    'starts_at', v_new ->> 'starts_at',
    'ends_at', v_new ->> 'ends_at',
    'project_date', v_new ->> 'project_date',
    'visibility', v_new ->> 'visibility',
    'published_at', v_new ->> 'published_at',
    'status', v_new ->> 'status'
  );

  insert into public.email_notification_events (
    event_type, entity_type, entity_id, idempotency_key, payload
  )
  values (v_event, v_prefix, NEW.id, v_key, v_payload)
  on conflict (idempotency_key) do nothing;

  return NEW;
end;
$$;

create trigger projects_email_event
after insert or update on public.projects
for each row execute function private.enqueue_content_email_event();

create trigger news_articles_email_event
after insert or update on public.news_articles
for each row execute function private.enqueue_content_email_event();

create trigger announcements_email_event
after insert or update on public.announcements
for each row execute function private.enqueue_content_email_event();

create trigger events_email_event
after insert or update on public.events
for each row execute function private.enqueue_content_email_event();

create trigger events_email_cancel_delete
after delete on public.events
for each row execute function private.enqueue_content_email_event();

-- Membership lifecycle triggers ---------------------------------------------

create or replace function private.enqueue_membership_decision_email_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event text := 'membership.' || NEW.decision::text;
begin
  insert into public.email_notification_events (
    event_type, entity_type, entity_id, idempotency_key, payload
  )
  values (
    v_event,
    'member',
    NEW.member_id,
    v_event || ':' || NEW.id::text,
    jsonb_build_object(
      'member_id', NEW.member_id,
      'decision', NEW.decision::text,
      'decision_id', NEW.id
    )
  )
  on conflict (idempotency_key) do nothing;
  return NEW;
end;
$$;

create trigger membership_decisions_email_event
after insert on public.membership_decisions
for each row execute function private.enqueue_membership_decision_email_event();

create or replace function private.enqueue_invitation_accepted_email_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.email_notification_events (
    event_type, entity_type, entity_id, idempotency_key, payload
  )
  values (
    'membership.invitation_accepted',
    'member',
    NEW.accepted_by,
    'membership.invitation_accepted:' || NEW.id::text,
    jsonb_build_object(
      'member_id', NEW.accepted_by,
      'invitation_id', NEW.id
    )
  )
  on conflict (idempotency_key) do nothing;
  return NEW;
end;
$$;

create trigger membership_invitations_accepted_email_event
after update of status on public.membership_invitations
for each row
when (OLD.status is distinct from NEW.status and NEW.status = 'accepted')
execute function private.enqueue_invitation_accepted_email_event();

-- Queue worker claim functions ----------------------------------------------

create or replace function public.claim_email_notification_events(
  p_limit integer default 20,
  p_worker_id text default 'worker'
)
returns setof public.email_notification_events
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  update public.email_notification_events
  set status = case when attempts >= max_attempts then 'dead' else 'failed' end,
      next_attempt_at = now(),
      locked_at = null,
      locked_by = null,
      last_error_code = coalesce(last_error_code, 'worker_stale'),
      updated_at = now()
  where status = 'processing'
    and locked_at < now() - interval '10 minutes';

  return query
  with candidates as (
    select id
    from public.email_notification_events
    where status in ('queued', 'failed')
      and next_attempt_at <= now()
    order by next_attempt_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 20), 100))
  )
  update public.email_notification_events as event
  set status = 'processing',
      attempts = event.attempts + 1,
      locked_at = now(),
      locked_by = coalesce(nullif(btrim(p_worker_id), ''), 'worker'),
      updated_at = now()
  from candidates
  where event.id = candidates.id
  returning event.*;
end;
$$;

create or replace function public.claim_email_notification_deliveries(
  p_limit integer default 40,
  p_worker_id text default 'worker'
)
returns setof public.email_notification_deliveries
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;

  update public.email_notification_deliveries
  set status = case when attempts >= max_attempts then 'dead' else 'failed' end,
      next_attempt_at = now(),
      locked_at = null,
      locked_by = null,
      last_error_code = coalesce(last_error_code, 'worker_stale'),
      updated_at = now()
  where status = 'processing'
    and locked_at < now() - interval '10 minutes';

  return query
  with candidates as (
    select id
    from public.email_notification_deliveries
    where status in ('queued', 'failed')
      and next_attempt_at <= now()
    order by next_attempt_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 40), 200))
  )
  update public.email_notification_deliveries as delivery
  set status = 'processing',
      attempts = delivery.attempts + 1,
      locked_at = now(),
      locked_by = coalesce(nullif(btrim(p_worker_id), ''), 'worker'),
      updated_at = now()
  from candidates
  where delivery.id = candidates.id
  returning delivery.*;
end;
$$;

revoke all on function private.enqueue_content_email_event() from public, anon, authenticated;
revoke all on function private.enqueue_membership_decision_email_event() from public, anon, authenticated;
revoke all on function private.enqueue_invitation_accepted_email_event() from public, anon, authenticated;
revoke all on function public.claim_email_notification_events(integer, text) from public, anon, authenticated;
revoke all on function public.claim_email_notification_deliveries(integer, text) from public, anon, authenticated;
grant execute on function public.claim_email_notification_events(integer, text) to service_role;
grant execute on function public.claim_email_notification_deliveries(integer, text) to service_role;

comment on table public.email_notification_events is
  'Durable domain-event outbox. Service-role only. Retention: purge completed/skipped events after 180 days and dead events after 90 days during approved maintenance.';
comment on table public.email_notification_deliveries is
  'Per-recipient email delivery queue. Service-role only. Contains recipient PII; purge delivered/suppressed rows after 180 days during approved maintenance.';
comment on table public.email_suppressions is
  'Permanent bounce/complaint suppression list. Service-role only. Keep until manual review removes an address.';
