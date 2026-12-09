-- Injection Guard v0.4.0: REFERENCE ONLY.
-- The real tables, row level security and grants are created by the OpenClaw plugin's setup.
-- Do not run this against the live project. It is here so you can see the shape the dashboard
-- expects (see DASHBOARD.md §4 and §10).

create table public.scan_events (
  id               uuid not null,
  event_timestamp  timestamptz not null default now(),
  outcome          text not null,          -- 'allowed' | 'blocked' | 'pending'
  hook_stage       text not null,          -- 'before_tool_call' | 'after_tool_call' | 'tool_result_persist' | 'message_sending'
  tool_name        text,
  tool_call_id     text,
  source_url       text,                   -- null for argument scans
  payload          text,                   -- first 500 chars, UNTRUSTED
  requesting_agent text,
  rule_id          text,
  rule_category    text,
  rule_description text,
  risk_score       integer,                -- 0..100
  signals          jsonb,                  -- [{id, kind, origin, points, category, description}]
  resolution       text,                   -- 'allow-once' | 'allow-always' | 'deny' | 'timeout' | 'cancelled'
  resolved_at      timestamptz,
  created_at       timestamptz not null default now(),
  fingerprint      text,                   -- plugin only
  queue_state      text,                   -- null | 'prompting' | 'pending' | 'approved' | 'denied' | 'consumed' | 'answered'
  session_key      text,                   -- plugin only
  reviewed_by      uuid,                   -- set by the dashboard (auth.users id)
  reviewed_at      timestamptz,            -- set by the dashboard
  woken_at         timestamptz,            -- plugin only
  consumed_at      timestamptz,            -- plugin only
  alerted_at       timestamptz,            -- set by the injection-alert function when it emails the row

  constraint scan_events_pkey primary key (id),
  constraint scan_events_reviewed_by_fkey foreign key (reviewed_by)
    references auth.users (id) on delete set null,
  constraint scan_events_hook_stage_check check (
    hook_stage in ('before_tool_call', 'after_tool_call', 'tool_result_persist', 'message_sending')
  ),
  constraint scan_events_outcome_check check (outcome in ('blocked', 'allowed', 'pending')),
  constraint scan_events_queue_state_check check (
    queue_state in ('prompting', 'pending', 'approved', 'denied', 'consumed', 'answered')
  ),
  constraint scan_events_resolution_check check (
    resolution in ('allow-once', 'allow-always', 'deny', 'timeout', 'cancelled')
  )
);

create index scan_events_event_timestamp_idx on public.scan_events (event_timestamp desc);
create index scan_events_outcome_idx on public.scan_events (outcome);
create index scan_events_tool_call_id_idx on public.scan_events (tool_call_id);
create index scan_events_fingerprint_idx on public.scan_events (fingerprint)
  where queue_state is not null;
create index scan_events_queue_idx on public.scan_events (queue_state, woken_at)
  where queue_state in ('pending', 'approved', 'denied');
-- Rows the injection-alert function still has to email
create index scan_events_pending_alert_idx on public.scan_events (created_at)
  where queue_state = 'pending' and alerted_at is null;

-- Email alerts: statement-level triggers on insert and update. The trigger functions
-- (scan_events_pending_insert_trigger, scan_events_pending_update_trigger) live in the
-- live project and aren't reproduced here.
create trigger scan_events_alert_on_pending_insert
  after insert on public.scan_events
  referencing new table as new_rows
  for each statement execute function scan_events_pending_insert_trigger();

create trigger scan_events_alert_on_pending_update
  after update on public.scan_events
  referencing old table as old_rows new table as new_rows
  for each statement execute function scan_events_pending_update_trigger();

create table public.reviewers (
  user_id  uuid primary key references auth.users(id),
  email    text,
  added_at timestamptz not null default now()
);

-- RLS summary (enforced by the live project):
--   * not signed in / not in reviewers: no rows
--   * reviewer: read all scan_events; update only queue_state, resolution, resolved_at,
--     reviewed_by, reviewed_at on rows where queue_state = 'pending', to approved/allow-once
--     or denied/deny, with reviewed_by = auth.uid()
--   * reviewers: each user can read their own row; reviewers can read every row
--     (supabase/reviewers-read-policy.sql), to show who decided each event
--
-- Add a reviewer (after they have signed up):
--   insert into public.reviewers (user_id, email)
--   select id, email from auth.users where email = 'reviewer@example.com';
