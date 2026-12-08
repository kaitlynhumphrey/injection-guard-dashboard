-- Injection Guard v0.4.0: REFERENCE ONLY.
-- The real tables, row level security and grants are created by the OpenClaw plugin's setup.
-- Do not run this against the live project. It is here so you can see the shape the dashboard
-- expects (see DASHBOARD.md section 4 and 10).

create table public.scan_events (
  id               uuid primary key,
  event_timestamp  timestamptz not null,
  created_at       timestamptz not null default now(),
  outcome          text not null,          -- 'allowed' | 'blocked' | 'pending'
  hook_stage       text not null,          -- 'before_tool_call' | 'tool_result_persist'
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
  fingerprint      text,                   -- plugin only
  queue_state      text,                   -- null | 'prompting' | 'pending' | 'approved' | 'denied' | 'consumed' | 'answered'
  session_key      text,                   -- plugin only
  reviewed_by      uuid,                   -- set by the dashboard (auth.users id)
  reviewed_at      timestamptz,            -- set by the dashboard
  woken_at         timestamptz,            -- plugin only
  consumed_at      timestamptz             -- plugin only
);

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
