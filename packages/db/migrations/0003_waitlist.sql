-- Waitlist for the marketing landing (לשמור מקום).
-- The approved form collects an optional name and a required email. It has no phone field.
-- Apply after 0001 and 0002.
--
-- anon and authenticated may insert. They cannot read, update, or delete.
-- The service role bypasses RLS, which is how an operator would export the list.

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text,
  created_at timestamptz not null default now(),
  constraint waitlist_email_format check (
    email = lower(email)
    and char_length(email) between 3 and 320
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ),
  constraint waitlist_name_length check (
    name is null or (char_length(btrim(name)) > 0 and char_length(name) <= 200)
  )
);

create unique index waitlist_email_key on public.waitlist (lower(email));

alter table public.waitlist enable row level security;

revoke all on table public.waitlist from public, anon, authenticated;

grant insert on table public.waitlist to anon, authenticated;
grant select, insert, update, delete on table public.waitlist to service_role;

create policy "waitlist insert for anon"
  on public.waitlist
  for insert
  to anon, authenticated
  with check (true);
