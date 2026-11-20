# Injection Guard dashboard

React + Vite + TypeScript review dashboard for the Injection Guard OpenClaw plugin (v0.4.0). It reads scan events from Supabase and lets reviewers approve or deny calls waiting in the review queue. See [docs/DASHBOARD.md](docs/DASHBOARD.md) for the full contract with the plugin.

## Run it

```bash
npm install
cp .env.example .env.local   # already points at the project, with the publishable key
npm run dev
```

With `VITE_SUPABASE_PUBLISHABLE_KEY` blank, it runs on in-memory demo data with no sign-in, so you can try the queue offline.

To try big windows in demo mode, scale the demo data up with `VITE_DEMO_DAYS` (default 7, max 90) and `VITE_DEMO_PER_DAY` (default 10, max 2000):

```bash
VITE_SUPABASE_PUBLISHABLE_KEY= VITE_DEMO_DAYS=30 VITE_DEMO_PER_DAY=150 npm run dev
```

**Hosting:** the app uses browser routes (`/`, `/events/:id`, `/review/:id`), so the host must serve `index.html` for any unknown path (an SPA fallback). It doesn't use hash routes because Supabase magic links return the session in the URL hash.

## Access

1. Sign up on the dashboard (password, email link, or create account).
2. The project admin adds you in the Supabase SQL editor:
   ```sql
   insert into public.reviewers (user_id, email)
   select id, email from auth.users where email = 'you@example.com';
   ```
3. Reload. Accounts that aren't reviewers see an "ask the admin" screen and no data.

Only the **publishable** key goes in the dashboard. The app refuses to start if it's given an `sb_secret_` key.

## What it does

- **Review queue**: rows with `queue_state = 'pending'`, oldest first, regardless of the date range. Approve or Deny sends the single guarded update from DASHBOARD.md §9 (`.eq("queue_state","pending")`). If another reviewer got there first, you're told so and nothing changes.
- **Overview**: KPIs, risk chart, signals, tiers and reviewer decision counts for the selected range.
- **Events**: every logged scan with a human-readable status (asking in chat, needs review, approved, approved and ran, denied, answered in chat, blocked, and so on).
- **Polling**: everything refreshes every 15 s. Realtime isn't enabled on `scan_events`. After a decision, the plugin takes up to 20 s to wake the agent.
- **Untrusted text**: `payload`, `rule_description` and signal descriptions are rendered only as React text, never as HTML. CSV export also neutralises spreadsheet formulas.

## Where things live

| File | What it does |
| --- | --- |
| `src/features/auth/useAuth.ts` | Supabase Auth session + `reviewers` membership check |
| `src/events/data/useScanEvents.ts` | Range query, queue query (15 s polling) and the approve/deny mutation |
| `src/events/data/supabase.ts` | Client and `rowToEvent()`, the only place that knows column names |
| `src/events/tiers.ts` | Score thresholds (30 / 70 / 90), tier colours, `statusOf()` |
| `src/app/App.tsx` | Auth gate and routes: Overview `/`, Events `/events/:eventId?`, Review `/review/:eventId?` |
| `src/app/DashboardLayout.tsx` | Header, navbar and notice bar shared by every tab |
| `src/features/` | One folder per tab (overview, events, review) plus auth; each holds its page and the parts only it uses. The range lives in `?range=`, the selected event in the path |
| `src/events/summary.ts` | Numbers for the overview |
| `src/features/review/ReviewQueue.tsx`, `src/events/DecisionButtons.tsx` | Queue and Approve/Deny |
| `src/features/auth/SignIn.tsx` | Sign-in and "not a reviewer" screens |
| `supabase/schema.sql` | Reference copy of the schema (don't run it; the plugin owns the real one) |
