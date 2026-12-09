# Injection Guard dashboard

React + Vite + TypeScript review dashboard for the Injection Guard OpenClaw plugin (v0.4.0). It reads scan events from Supabase and lets reviewers approve or deny calls waiting in the review queue. See [docs/DASHBOARD.md](docs/DASHBOARD.md) for the full contract with the plugin, and [docs/PLUGIN_README.md](docs/PLUGIN_README.md) for the plugin itself.

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in the project URL and publishable key
npm run dev
```

With `VITE_SUPABASE_PUBLISHABLE_KEY` blank, it runs on in-memory demo data with no sign-in, so you can try the queue offline.

To try big windows in demo mode, scale the demo data up with `VITE_DEMO_DAYS` (default 7, max 90) and `VITE_DEMO_PER_DAY` (default 10, max 2000):

```bash
VITE_SUPABASE_PUBLISHABLE_KEY= VITE_DEMO_DAYS=30 VITE_DEMO_PER_DAY=150 npm run dev
```

**Hosting:** the app uses browser routes (`/`, `/events/:id`, `/review/:id`), so the host must serve `index.html` for any unknown path (an SPA fallback). [amplify.jsonc](amplify.jsonc) already sets this up (`spa_fallback: "/index.html"`). It doesn't use hash routes because Supabase magic links return the session in the URL hash.

## Development

```bash
npm test            # unit tests (Vitest), with TZ pinned to America/Denver
npm run typecheck
npm run lint
npm run build       # typecheck + production build into dist/
```

Unit tests cover the pure functions and sit next to their subject as `*.test.ts`. Components aren't tested, so check UI changes in the browser too.

Prettier is configured (`npm run format`), but the existing code isn't uniformly formatted. Don't run it across the whole repo as part of an unrelated change.

## Access

1. Sign up on the dashboard (password, email link, or create account).
2. The project admin adds you in the Supabase SQL editor:
   ```sql
   insert into public.reviewers (user_id, email)
   select id, email from auth.users where email = 'you@example.com';
   ```
3. Reload. Accounts that aren't reviewers see an "ask the admin" screen and no data.
4. Once per project, the admin also applies `supabase/reviewers-read-policy.sql`, so reviewers can see who decided each event. Without it, other reviewers show as a short id instead of an email.

Only the **publishable** key goes in the dashboard. The app refuses to start if it's given an `sb_secret_` key.

## What it does

- **Review queue**: rows with `queue_state = 'pending'`, oldest first, regardless of the date range. Approve or Deny sends the single guarded update from DASHBOARD.md §9 (`.eq("queue_state","pending")`). If another reviewer got there first, you're told so and nothing changes.
- **Overview**: KPI tiles (Waiting for Review, Flagged Tool Calls, Average Risk Score, Judge Errors), the Activity chart, Detections, Outcomes and Top Sources for the selected window.
- **Events**: every logged scan with a human-readable status (asking in chat, needs review, approved, approved and ran, denied, answered in chat, blocked, and so on). Search across all columns, filter each column, or turn on "Flagged" to show only flagged rows. **Export CSV** downloads every row in the window, not just the ones loaded on screen.
- **Time windows**: presets (Last Hour, Last 24 Hours, Today, Last 7 Days, Last 30 Days) or a custom from/to. Custom windows are stored in the URL in UTC, so a shared link means the same instant everywhere. Pickers show your local time and zone.
- **Row limit**: a window loads its newest 2,000 rows. If it holds more, the charts shade the part that isn't loaded. The CSV export still includes everything.
- **Polling**: everything refreshes every 15 s. Realtime isn't enabled on `scan_events`. Custom windows that end in the past stop polling. After a decision, the plugin takes up to 20 s to wake the agent.
- **Theme**: Light, Dark or System, chosen in the account menu in the header.
- **Untrusted text**: `payload`, `rule_description` and signal descriptions are rendered only as React text, never as HTML. CSV export also neutralises spreadsheet formulas.

## Email alerts

`supabase/functions/injection-alert` is a Supabase Edge Function that emails reviewers, through [Resend](https://resend.com), when scans are waiting in the review queue. It runs in Supabase, separately from the dashboard.

- **What it sends:** scans with `queue_state = 'pending'` that haven't been emailed yet, oldest first. One scan gets a single-scan email. Several get one batch email with a summary (top risk score, critical and warning counts) and up to 25 scans. If more are waiting, the email says how many. Each scan links to `/review/<id>` on the dashboard, and the batch email links to the queue.
- **When it runs:** statement-level triggers on `scan_events` (`scan_events_alert_on_pending_insert` and `scan_events_alert_on_pending_update`) fire after rows are inserted or updated. Their trigger functions live in the live project, not in this repo.
- **No duplicates:** before sending, it claims the rows by setting `alerted_at`, so overlapping runs never email the same scan twice. It skips rows a reviewer decided in the meantime. If Resend fails, it clears the claim so the next run retries.
- **Calling it:** a `POST` with an `x-alert-secret` header that matches `ALERT_SECRET`. Any other request gets `401`.
- **Test mode:** `?test=single` or `?test=batch` sends sample scans, marked `[TEST]`, to `ALERT_TO_EMAIL` without touching the table.
- **Untrusted text:** payloads, descriptions and source URLs are HTML-escaped before they go into the email, and payloads are cut to 500 characters.
- **Times** are shown in Pacific Time as a fixed UTC−7 all year (`TIMEZONE` and `TZ_LABEL` in the file).
- **Database:** it uses the `alerted_at` column on `scan_events` and the partial index `scan_events_pending_alert_idx` to find rows still to email (see `supabase/schema.sql`).

Set its secrets in Supabase (Edge Functions, Secrets, or `supabase secrets set`), never in this repo:

| Secret | Required | What it is |
| --- | --- | --- |
| `RESEND_API_KEY` | Yes | Resend API key |
| `ALERT_TO_EMAIL` | Yes | Where alerts go |
| `ALERT_SECRET` | Yes | Shared secret callers send in `x-alert-secret` |
| `ALERT_FROM` | No | Sender; defaults to `Injection Guard <onboarding@resend.dev>` |
| `DASHBOARD_URL` | No | Dashboard base URL for the links; without it the emails have no buttons |
| `LOGO_URL` | No | Hosted PNG for the brand mark (Gmail strips SVG) |

Supabase provides `SUPABASE_URL` and the secret key (`SUPABASE_SECRET_KEYS`, or the legacy `SUPABASE_SERVICE_ROLE_KEY`) to the function automatically.

## Where things live

| File | What it does |
| --- | --- |
| `src/features/auth/useAuth.ts` | Supabase Auth session + `reviewers` membership check |
| `src/events/data/source.ts`, `dataSource.ts` | The single data source every read and write goes through, chosen at start-up |
| `src/events/data/supabaseSource.ts`, `demoSource.ts` | The Supabase and demo implementations of that data source |
| `src/events/data/useScanEvents.ts` | Window query, queue query (15 s polling) |
| `src/events/data/useDecide.ts` | The approve/deny mutation (the only write) |
| `src/events/data/useReviewers.ts` | Maps `reviewed_by` to a reviewer email |
| `src/events/data/supabase.ts` | Client and `rowToEvent()`, the only place that knows column names |
| `src/events/tiers.ts` | Score thresholds (30 / 70 / 90) and tier colours |
| `src/events/status.ts` | `statusOf()`: one human-readable status per row |
| `src/app/App.tsx` | Auth gate and routes: Overview `/`, Events `/events/:eventId?`, Review `/review/:eventId?` |
| `src/app/DashboardLayout.tsx` | Header, navbar and notice bar shared by every tab |
| `src/features/` | One folder per tab (overview, events, review) plus auth; each holds its page and the parts only it uses. URL state: the time window in `range`/`from`/`to`, the selected event in the path (`?event=` on Overview), the Events search and Flagged toggle in `?q=` and `?flagged=1` |
| `src/events/summary.ts` | Numbers for the overview |
| `src/features/review/ReviewQueue.tsx`, `src/events/ReviewDecision.tsx` | Queue, and Approve/Deny with the scanned content shown above the buttons |
| `src/features/auth/SignIn.tsx` | Sign-in and "not a reviewer" screens |
| `src/timeRange/` | Presets, custom windows and the time range picker |
| `src/shared/` | Feature-free helpers: URL state, notices, theme, viewer, UI pieces |
| `src/styles/` | CSS, imported in cascade order by `index.css`; colours come from the tokens in `tokens.css` |
| `supabase/schema.sql` | Reference copy of the schema (don't run it; the plugin owns the real one) |
| `supabase/reviewers-read-policy.sql` | Lets reviewers see each other's emails |
| `supabase/functions/injection-alert/index.ts` | Email alerts for the review queue (see above) |
