-- Trusted workspace access only. Roles do not grant access to another user's
-- profile, time records, or group messages. Those policies remain unchanged.
create table public.workspace_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('supervisor', 'administrator')),
  assigned_at timestamptz not null default now(),
  assigned_by uuid references auth.users(id) on delete set null,
  primary key (user_id, role)
);
alter table public.workspace_roles enable row level security;
revoke all on public.workspace_roles from public, anon, authenticated;
grant select on public.workspace_roles to authenticated;
create policy read_own_workspace_roles on public.workspace_roles for select to authenticated
  using (user_id = (select auth.uid()) and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);
comment on table public.workspace_roles is 'Additional workspace roles assigned by a trusted operator. No client role writes or automatic cross-user data permissions.';
