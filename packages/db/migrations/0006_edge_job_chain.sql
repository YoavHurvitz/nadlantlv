-- Chain queued jobs into Supabase Edge Functions. No separate worker required.
-- Apply after 0005, in the SQL editor or with the Supabase CLI.
--
-- The trigger posts { job_id } to the process-job function. It does not post the
-- family tree or the photo. Vault holds the URL and the dispatch secret; this
-- file does not. Until those two Vault rows exist, inserts still queue and the
-- trigger no-ops. See docs/edge-functions-plan.md.
--
-- Transitions are claim-once: a second claim of a running or finished job changes
-- nothing. A successful chunk resets attempt. A failure spends one try, up to
-- max_attempts. A row waiting on fal (payload.falRequestId) is not submitted again.

create extension if not exists pg_net;

do $cron$
begin
  create extension if not exists pg_cron;
exception
  when others then
    raise notice 'pg_cron unavailable: %', sqlerrm;
end
$cron$;

alter table public.jobs
  add column if not exists attempt integer not null default 0,
  add column if not exists max_attempts integer not null default 3;

alter table public.jobs drop constraint if exists jobs_attempt_nonnegative;
alter table public.jobs
  add constraint jobs_attempt_nonnegative check (attempt >= 0 and max_attempts >= 1);

create unique index if not exists jobs_one_active_photo_step
  on public.jobs (photo_id, step)
  where status in ('queued', 'running') and photo_id is not null;

create unique index if not exists jobs_one_active_family_story
  on public.jobs (family_id)
  where step = 'build_story' and status in ('queued', 'running') and family_id is not null;

create index if not exists jobs_fal_request_idx
  on public.jobs ((payload ->> 'falRequestId'))
  where coalesce(payload ->> 'falRequestId', '') <> '';

create or replace function public.fj_dispatch_one(job_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  dispatch_url text;
  dispatch_key text;
begin
  if job_id is null then
    return;
  end if;
  select decrypted_secret into dispatch_url
  from vault.decrypted_secrets
  where name = 'fj_dispatch_url'
  order by created_at desc
  limit 1;
  select decrypted_secret into dispatch_key
  from vault.decrypted_secrets
  where name = 'fj_dispatch_secret'
  order by created_at desc
  limit 1;
  if dispatch_url is null or dispatch_key is null then
    return;
  end if;
  perform net.http_post(
    url := dispatch_url,
    body := jsonb_build_object('job_id', job_id),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-fj-dispatch', dispatch_key
    ),
    timeout_milliseconds := 8000
  );
exception
  when others then
    raise warning 'fj_dispatch_one skipped: %', sqlerrm;
end;
$$;

create or replace function public.fj_dispatch_job()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from 'queued'::public.job_status then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'queued'::public.job_status then
    return new;
  end if;
  perform public.fj_dispatch_one(new.id);
  return new;
end;
$$;

drop trigger if exists fj_jobs_dispatch on public.jobs;
create trigger fj_jobs_dispatch
  after insert or update of status on public.jobs
  for each row
  execute function public.fj_dispatch_job();

create or replace function public.fj_claim_job(job_id uuid)
returns public.jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed public.jobs;
begin
  update public.jobs
  set status = 'running'::public.job_status,
      started_at = pg_catalog.now(),
      error = null
  where id = job_id
    and status = 'queued'::public.job_status
  returning * into claimed;

  if not found then
    return null;
  end if;

  if claimed.photo_id is not null then
    update public.photos
    set status = 'processing'::public.photo_status
    where id = claimed.photo_id
      and status in (
        'uploaded'::public.photo_status,
        'queued'::public.photo_status,
        'ready'::public.photo_status
      );
  end if;

  return claimed;
end;
$$;

create or replace function public.fj_requeue_job(
  job_id uuid,
  next_payload jsonb,
  note text,
  reset_attempt boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_id uuid;
begin
  update public.jobs
  set status = 'queued'::public.job_status,
      payload = next_payload,
      error = nullif(note, ''),
      started_at = null,
      finished_at = null,
      attempt = case when reset_attempt then 0 else attempt + 1 end
  where id = job_id
    and status = 'running'::public.job_status
  returning id into updated_id;
  return updated_id is not null;
end;
$$;

create or replace function public.fj_save_payload(job_id uuid, next_payload jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_id uuid;
begin
  update public.jobs
  set payload = next_payload
  where id = job_id
    and status = 'running'::public.job_status
  returning id into updated_id;
  return updated_id is not null;
end;
$$;

create or replace function public.fj_complete_job(
  job_id uuid,
  job_result jsonb,
  photo_patch jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  photo uuid;
begin
  update public.jobs
  set status = 'succeeded'::public.job_status,
      result = job_result,
      error = null,
      finished_at = pg_catalog.now()
  where id = job_id
    and status = 'running'::public.job_status
  returning photo_id into photo;

  if not found then
    return false;
  end if;

  if photo is not null and photo_patch is not null and photo_patch <> '{}'::jsonb then
    update public.photos
    set
      restored_url = case
        when photo_patch ? 'restored_url' then photo_patch ->> 'restored_url'
        else restored_url
      end,
      colorized_url = case
        when photo_patch ? 'colorized_url' then photo_patch ->> 'colorized_url'
        else colorized_url
      end,
      animated_url = case
        when photo_patch ? 'animated_url' then photo_patch ->> 'animated_url'
        else animated_url
      end,
      status = case
        when photo_patch ? 'status' then (photo_patch ->> 'status')::public.photo_status
        else status
      end,
      error = case
        when photo_patch ? 'error' then photo_patch ->> 'error'
        else error
      end
    where id = photo;
  end if;

  return true;
end;
$$;

create or replace function public.fj_fail_job(job_id uuid, message text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  photo uuid;
begin
  update public.jobs
  set status = 'failed'::public.job_status,
      error = message,
      finished_at = pg_catalog.now()
  where id = job_id
    and status = 'running'::public.job_status
  returning photo_id into photo;

  if not found then
    return false;
  end if;

  if photo is not null then
    update public.photos
    set status = 'failed'::public.photo_status,
        error = message
    where id = photo;
  end if;

  return true;
end;
$$;

create or replace function public.fj_job_by_fal_request(request_id text)
returns public.jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  found public.jobs;
begin
  if request_id is null or request_id = '' then
    return null;
  end if;
  select * into found
  from public.jobs
  where payload ->> 'falRequestId' = request_id
  order by created_at desc
  limit 1;
  if not found then
    return null;
  end if;
  return found;
end;
$$;

create or replace function public.fj_requeue_stuck_jobs()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed integer := 0;
  step_count integer := 0;
begin
  update public.photos as photo
  set status = 'failed'::public.photo_status,
      error = 'timed out'
  from public.jobs as job
  where photo.id = job.photo_id
    and job.status = 'running'::public.job_status
    and job.started_at < pg_catalog.now() - interval '4 minutes'
    and coalesce(job.payload ->> 'falRequestId', '') = ''
    and job.attempt + 1 >= job.max_attempts;

  update public.jobs
  set status = 'failed'::public.job_status,
      error = 'timed out',
      finished_at = pg_catalog.now()
  where status = 'running'::public.job_status
    and started_at < pg_catalog.now() - interval '4 minutes'
    and coalesce(payload ->> 'falRequestId', '') = ''
    and attempt + 1 >= max_attempts;
  get diagnostics step_count = row_count;
  changed := changed + step_count;

  update public.jobs
  set status = 'queued'::public.job_status,
      attempt = attempt + 1,
      error = 'retry after timeout',
      started_at = null,
      finished_at = null
  where status = 'running'::public.job_status
    and started_at < pg_catalog.now() - interval '4 minutes'
    and coalesce(payload ->> 'falRequestId', '') = ''
    and attempt + 1 < max_attempts;
  get diagnostics step_count = row_count;
  changed := changed + step_count;

  update public.photos as photo
  set status = 'failed'::public.photo_status,
      error = 'fal webhook did not arrive'
  from public.jobs as job
  where photo.id = job.photo_id
    and job.status = 'running'::public.job_status
    and coalesce(job.payload ->> 'falRequestId', '') <> ''
    and job.started_at < pg_catalog.now() - interval '30 minutes';

  update public.jobs
  set status = 'failed'::public.job_status,
      error = 'fal webhook did not arrive',
      finished_at = pg_catalog.now()
  where status = 'running'::public.job_status
    and coalesce(payload ->> 'falRequestId', '') <> ''
    and started_at < pg_catalog.now() - interval '30 minutes';
  get diagnostics step_count = row_count;
  changed := changed + step_count;

  return changed;
end;
$$;

create or replace function public.fj_dispatch_queued()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  job_row record;
  sent integer := 0;
begin
  for job_row in
    select id
    from public.jobs
    where status = 'queued'::public.job_status
    order by created_at
    limit 50
  loop
    perform public.fj_dispatch_one(job_row.id);
    sent := sent + 1;
  end loop;
  return sent;
end;
$$;

revoke all on function public.fj_dispatch_one(uuid) from public, anon, authenticated;
revoke all on function public.fj_dispatch_job() from public, anon, authenticated;
revoke all on function public.fj_claim_job(uuid) from public, anon, authenticated;
revoke all on function public.fj_requeue_job(uuid, jsonb, text, boolean) from public, anon, authenticated;
revoke all on function public.fj_save_payload(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.fj_complete_job(uuid, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.fj_fail_job(uuid, text) from public, anon, authenticated;
revoke all on function public.fj_job_by_fal_request(text) from public, anon, authenticated;
revoke all on function public.fj_requeue_stuck_jobs() from public, anon, authenticated;
revoke all on function public.fj_dispatch_queued() from public, anon, authenticated;

grant execute on function public.fj_dispatch_one(uuid) to service_role;
grant execute on function public.fj_dispatch_job() to service_role;
grant execute on function public.fj_claim_job(uuid) to service_role;
grant execute on function public.fj_requeue_job(uuid, jsonb, text, boolean) to service_role;
grant execute on function public.fj_save_payload(uuid, jsonb) to service_role;
grant execute on function public.fj_complete_job(uuid, jsonb, jsonb) to service_role;
grant execute on function public.fj_fail_job(uuid, text) to service_role;
grant execute on function public.fj_job_by_fal_request(text) to service_role;
grant execute on function public.fj_requeue_stuck_jobs() to service_role;
grant execute on function public.fj_dispatch_queued() to service_role;

do $schedule$
declare
  existing bigint;
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    select jobid into existing from cron.job where jobname = 'fj-requeue-stuck-jobs';
    if existing is not null then
      perform cron.unschedule(existing);
    end if;
    perform cron.schedule(
      'fj-requeue-stuck-jobs',
      '*/2 * * * *',
      'select public.fj_requeue_stuck_jobs(); select public.fj_dispatch_queued();'
    );
  end if;
exception
  when others then
    raise notice 'fj-requeue-stuck-jobs not scheduled: %', sqlerrm;
end
$schedule$;
