-- Family answers to the ten research questions, and the suitcase oral-history note.
-- Apply after 0008 while that is still the latest migration on main.
-- The map/report PR takes 0009_family_view_token.sql. Once that lands, rename this
-- file to 0010_research_answers.sql before merging. Do not apply two 0009 files.
-- The suitcase key oral_history_trunk is allowed and is not one of the ten.
--
-- Owner-only. auth.uid() must own the family. The service role (journey API, worker)
-- bypasses RLS, the same way it already writes jobs. A skipped row stores no sentence.
-- Names in body stay in this table. Research queries are place and year, not this text.

create table public.research_answers (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  question_key text not null,
  person_ids text[] not null default '{}',
  -- Local stop id (a tree id or a place label). Not a foreign key: intake can
  -- save an answer before a journey_stops row exists.
  stop_id text,
  place_id text,
  body text,
  audio_asset text,
  photo_asset text,
  chips text[] not null default '{}',
  skipped boolean not null default false,
  lang text not null default 'he',
  source text not null default 'buyer',
  include_in_film boolean,
  sources text[] not null default '{}',
  answer_year integer,
  created_at timestamptz not null default now(),
  constraint research_answers_lang_chk check (lang in ('he', 'en', 'ru')),
  constraint research_answers_source_chk check (
    source in ('buyer', 'grandparent', 'tree', 'research')
  ),
  constraint research_answers_year_chk check (
    answer_year is null or (answer_year >= 1700 and answer_year <= 2100)
  ),
  constraint research_answers_skipped_empty check (
    skipped = false
    or (
      body is null
      and coalesce(array_length(chips, 1), 0) = 0
    )
  )
);

create index research_answers_family_idx
  on public.research_answers (family_id, created_at);

alter table public.research_answers enable row level security;

create policy "own research answers" on public.research_answers
  for all
  using (
    exists (
      select 1 from public.families f
      where f.id = family_id and f.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.families f
      where f.id = family_id and f.owner_id = auth.uid()
    )
  );

grant select, insert, update, delete on public.research_answers
  to authenticated, service_role;
