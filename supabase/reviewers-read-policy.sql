-- Let reviewers read every row of public.reviewers, so the dashboard can show who approved or
-- denied each event (scan_events.reviewed_by → reviewers.email). Adds one read-only policy;
-- existing policies are unchanged. See docs/DASHBOARD.md section 4 and 10.
create policy "Reviewers can read all reviewers"
  on public.reviewers
  for select
  to authenticated
  using (public.is_reviewer());
