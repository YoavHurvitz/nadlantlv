-- Family Journey initial schema.
-- Apply in the Supabase SQL editor (or the Supabase CLI) on an empty project.
-- The worker and the upload API use the service role, which bypasses RLS.

create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  locale text not null default 'he',
  created_at timestamptz not null default now()
);

-- owner_id is nullable so a demo upload works before sign-in exists.
create table public.families (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  created_at timestamptz not null default now()
);

create table public.people (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  name text not null,
  relationship text,
  birth_year integer,
  notes text,
  created_at timestamptz not null default now()
);

create table public.journey_stops (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  place_name text not null,
  country text,
  lat double precision not null,
  lng double precision not null,
  year integer,
  sort_order integer not null default 0,
  note text,
  created_at timestamptz not null default now()
);

create type public.photo_status as enum ('uploaded', 'queued', 'processing', 'ready', 'failed');

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  person_id uuid references public.people (id) on delete set null,
  original_url text not null,
  restored_url text,
  colorized_url text,
  animated_url text,
  colorize boolean not null default false,
  status public.photo_status not null default 'uploaded',
  error text,
  created_at timestamptz not null default now()
);

create type public.job_status as enum ('queued', 'running', 'succeeded', 'failed');
create type public.job_step as enum ('restore', 'colorize', 'animate', 'assemble');

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid references public.photos (id) on delete cascade,
  family_id uuid references public.families (id) on delete cascade,
  step public.job_step not null,
  status public.job_status not null default 'queued',
  payload jsonb not null default '{}'::jsonb,
  result jsonb,
  error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);

create type public.order_status as enum ('draft', 'pending', 'paid', 'fulfilled', 'cancelled');

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.order_status not null default 'draft',
  created_at timestamptz not null default now()
);

create index families_owner_idx on public.families (owner_id);
create index people_family_idx on public.people (family_id);
create index journey_stops_family_idx on public.journey_stops (family_id, sort_order);
create index photos_family_idx on public.photos (family_id);
create index jobs_queue_idx on public.jobs (status, created_at);
create index orders_family_idx on public.orders (family_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.people enable row level security;
alter table public.journey_stops enable row level security;
alter table public.photos enable row level security;
alter table public.jobs enable row level security;
alter table public.orders enable row level security;

create policy "read own profile" on public.profiles
  for select using (id = auth.uid());

create policy "update own profile" on public.profiles
  for update using (id = auth.uid());

create policy "read own families" on public.families
  for select using (owner_id = auth.uid());

create policy "insert own families" on public.families
  for insert with check (owner_id = auth.uid());

create policy "update own families" on public.families
  for update using (owner_id = auth.uid());

create policy "own people" on public.people
  for all using (
    exists (
      select 1 from public.families f
      where f.id = family_id and f.owner_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.families f
      where f.id = family_id and f.owner_id = auth.uid()
    )
  );

create policy "own stops" on public.journey_stops
  for all using (
    exists (
      select 1 from public.families f
      where f.id = family_id and f.owner_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.families f
      where f.id = family_id and f.owner_id = auth.uid()
    )
  );

create policy "own photos" on public.photos
  for all using (
    exists (
      select 1 from public.families f
      where f.id = family_id and f.owner_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.families f
      where f.id = family_id and f.owner_id = auth.uid()
    )
  );

create policy "read own jobs" on public.jobs
  for select using (
    exists (
      select 1 from public.families f
      where f.id = family_id and f.owner_id = auth.uid()
    )
  );

create policy "own orders" on public.orders
  for all using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update, delete on
  public.profiles,
  public.families,
  public.people,
  public.journey_stops,
  public.photos,
  public.jobs,
  public.orders
to authenticated, service_role;

insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

create policy "public read photo files" on storage.objects
  for select using (bucket_id = 'photos');
