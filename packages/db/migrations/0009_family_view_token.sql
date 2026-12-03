-- Owner access for a family's research, before sign-in exists.
-- The web API stores only the SHA-256 of a random token and checks it on every read.
-- The service role bypasses RLS, so this column is the gate. Do not select it from the browser.
-- Anon still cannot read families: owner_id stays null, and the existing policies do not match.
-- report_prefs holds include/exclude and a corrected sentence. It is not a public profile.

alter table public.families
  add column if not exists view_token_hash text,
  add column if not exists report_prefs jsonb not null default '{}'::jsonb;

comment on column public.families.view_token_hash is
  'SHA-256 hex of the owner view token. The raw token lives in an httpOnly cookie or a signed link.';

revoke select (view_token_hash) on table public.families from anon, authenticated;
