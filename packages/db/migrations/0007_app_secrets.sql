-- Read and write a short whitelist of app secrets in Vault.
-- Edge Functions have no management token, so they call fj_get_secret with the
-- built-in service role. The SQL editor calls fj_set_secret. Neither function
-- is granted to anon or authenticated.
--
-- Allowed names: fj_dispatch_secret, fal_key, europeana_api_key.
-- fj_dispatch_url stays a direct Vault row for the pg_net trigger. It is not
-- in this whitelist.

create or replace function public.fj_get_secret(name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  found text;
begin
  if name is null or name not in ('fj_dispatch_secret', 'fal_key', 'europeana_api_key') then
    raise exception 'unknown secret name';
  end if;

  select secret.decrypted_secret
  into found
  from vault.decrypted_secrets as secret
  where secret.name = fj_get_secret.name
  order by secret.created_at desc
  limit 1;

  return found;
end;
$$;

create or replace function public.fj_set_secret(name text, value text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing uuid;
begin
  if name is null or name not in ('fj_dispatch_secret', 'fal_key', 'europeana_api_key') then
    raise exception 'unknown secret name';
  end if;
  if value is null or length(btrim(value)) = 0 then
    raise exception 'secret value is empty';
  end if;

  select secret.id
  into existing
  from vault.decrypted_secrets as secret
  where secret.name = fj_set_secret.name
  order by secret.created_at desc
  limit 1;

  if existing is null then
    perform vault.create_secret(value, fj_set_secret.name, 'Family Journey app secret');
  else
    perform vault.update_secret(existing, value, fj_set_secret.name, 'Family Journey app secret');
  end if;
end;
$$;

revoke all on function public.fj_get_secret(text) from public, anon, authenticated;
revoke all on function public.fj_set_secret(text, text) from public, anon, authenticated;

grant execute on function public.fj_get_secret(text) to service_role;
grant execute on function public.fj_set_secret(text, text) to service_role;
