-- Resolve the current Auth email privately on the server; never grant this to
-- a browser or expose an email directory. Password verification stays in Auth.
create function public.resolve_username_login(p_username text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.email::text
  from public.profiles as p
  join auth.users as u on u.id = p.id
  where p.username = lower(btrim(p_username))
  limit 1;
$$;
revoke all on function public.resolve_username_login(text) from public, anon, authenticated;
grant execute on function public.resolve_username_login(text) to service_role;
comment on function public.resolve_username_login(text) is 'Server-only username login lookup. Do not expose this result to clients.';

-- New acknowledgments cover the username-login server processing notice.
-- Existing privacy acknowledgments are preserved.
alter table public.profiles alter column privacy_version set default '2026-12-29';
