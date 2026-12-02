-- handle_new_user is SECURITY DEFINER. Postgres grants EXECUTE to PUBLIC, and
-- Supabase then exposes the function as an RPC for anon and authenticated.
-- Revoke those grants. The trigger on auth.users still runs as the function owner.

revoke execute on function public.handle_new_user() from public, anon, authenticated;
