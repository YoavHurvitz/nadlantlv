-- fj_job_by_fal_request used a variable named `found` of type public.jobs,
-- which shadowed the FOUND boolean and made `if not found` fail at runtime.

create or replace function public.fj_job_by_fal_request(request_id text)
returns public.jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  found_job public.jobs;
begin
  if request_id is null or request_id = '' then
    return null;
  end if;
  select * into found_job
  from public.jobs
  where payload ->> 'falRequestId' = request_id
  order by created_at desc
  limit 1;
  if not found then
    return null;
  end if;
  return found_job;
end;
$$;

revoke all on function public.fj_job_by_fal_request(text) from public, anon, authenticated;
grant execute on function public.fj_job_by_fal_request(text) to service_role;
