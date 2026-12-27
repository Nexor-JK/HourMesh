-- HourMesh foundation. Only profiles are enabled for the first implementation.
-- DTR and social tables remain inaccessible until their transactional RPCs and
-- cross-account access tests are introduced by subsequent migrations.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null,
  time_zone text not null default 'Asia/Manila',
  privacy_accepted_at timestamptz not null default now(),
  privacy_version text not null default '2026-12-27',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z][a-z0-9_]{2,23}$'),
  constraint profiles_display_name_length check (char_length(btrim(display_name)) between 1 and 60),
  constraint profiles_time_zone_length check (char_length(time_zone) between 1 and 100)
);

create table public.time_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null check (event_type in ('clock_in', 'break_out', 'break_in', 'clock_out')),
  occurred_at timestamptz not null default clock_timestamp(),
  device_time timestamptz,
  request_id uuid not null,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);
create index time_logs_user_occurred_idx on public.time_logs(user_id, occurred_at, id);

create table public.daily_records (
  user_id uuid not null references public.profiles(id) on delete cascade,
  local_date date not null,
  time_zone text not null,
  work_seconds bigint not null default 0 check (work_seconds >= 0),
  break_seconds bigint not null default 0 check (break_seconds >= 0),
  has_edits boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, local_date)
);

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);
create unique index friendships_pair_idx on public.friendships
  (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_idx on public.friendships(addressee_id, status);
create index friendships_requester_idx on public.friendships(requester_id, status);

create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on public.blocks(blocked_id, blocker_id);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  -- Attribution only. The creator has no administrative privileges.
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index groups_created_by_idx on public.groups(created_by);

create table public.memberships (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'left', 'removed')),
  sharing_consent_at timestamptz not null,
  sharing_notice_version text not null,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (group_id, user_id),
  check ((status = 'active' and left_at is null) or (status <> 'active' and left_at is not null))
);
create index memberships_user_idx on public.memberships(user_id, status, group_id);

create table public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  inviter_id uuid references public.profiles(id) on delete set null,
  invitee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled', 'expired')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (inviter_id <> invitee_id)
);
create unique index group_invites_pending_idx on public.group_invites(group_id, invitee_id) where status = 'pending';
create index group_invites_invitee_idx on public.group_invites(invitee_id, status);
create index group_invites_inviter_idx on public.group_invites(inviter_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  content text not null check (char_length(btrim(content)) between 1 and 4000),
  created_at timestamptz not null default clock_timestamp(),
  deleted_at timestamptz
);
create index messages_group_created_idx on public.messages(group_id, created_at desc, id desc);
create index messages_sender_idx on public.messages(sender_id);

create table public.edit_history (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  time_log_id uuid not null references public.time_logs(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  operation text not null check (operation in ('insert', 'update', 'delete')),
  before_value jsonb,
  after_value jsonb,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  created_at timestamptz not null default now(),
  check (actor_id = owner_id)
);
create index edit_history_owner_idx on public.edit_history(owner_id, created_at desc);
create index edit_history_log_idx on public.edit_history(time_log_id);
create index edit_history_actor_idx on public.edit_history(actor_id);

create table public.removal_votes (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  starter_id uuid references public.profiles(id) on delete set null,
  opened_at timestamptz not null default now(),
  deadline timestamptz not null default (now() + interval '48 hours'),
  status text not null default 'open' check (status in ('open', 'passed', 'failed', 'cancelled')),
  resolved_at timestamptz,
  check (target_id <> starter_id),
  check (deadline > opened_at)
);
create unique index removal_votes_open_idx on public.removal_votes(group_id, target_id) where status = 'open';
create index removal_votes_target_idx on public.removal_votes(target_id);
create index removal_votes_starter_idx on public.removal_votes(starter_id);

-- Eligibility is snapshotted when a vote opens. Future RPCs must exclude target.
create table public.removal_vote_eligibility (
  vote_id uuid not null references public.removal_votes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (vote_id, user_id)
);
create index removal_vote_eligibility_user_idx on public.removal_vote_eligibility(user_id);

create table public.ballots (
  vote_id uuid not null,
  voter_id uuid not null,
  in_favor boolean not null,
  created_at timestamptz not null default now(),
  primary key (vote_id, voter_id),
  foreign key (vote_id, voter_id) references public.removal_vote_eligibility(vote_id, user_id) on delete cascade
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  target_user_id uuid references public.profiles(id) on delete set null,
  target_message_id uuid references public.messages(id) on delete set null,
  reason text not null check (char_length(btrim(reason)) between 1 and 2000),
  status text not null default 'pending' check (status in ('pending', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index reports_reporter_idx on public.reports(reporter_id);
create index reports_target_user_idx on public.reports(target_user_id);
create index reports_target_message_idx on public.reports(target_message_id);

alter table public.profiles enable row level security;
alter table public.time_logs enable row level security;
alter table public.daily_records enable row level security;
alter table public.friendships enable row level security;
alter table public.blocks enable row level security;
alter table public.groups enable row level security;
alter table public.memberships enable row level security;
alter table public.group_invites enable row level security;
alter table public.messages enable row level security;
alter table public.edit_history enable row level security;
alter table public.removal_votes enable row level security;
alter table public.removal_vote_eligibility enable row level security;
alter table public.ballots enable row level security;
alter table public.reports enable row level security;

revoke all on table public.profiles, public.time_logs, public.daily_records,
  public.friendships, public.blocks, public.groups, public.memberships,
  public.group_invites, public.messages, public.edit_history, public.removal_votes,
  public.removal_vote_eligibility, public.ballots, public.reports from public, anon, authenticated;

grant select on public.profiles to authenticated;
create policy profiles_read_own on public.profiles for select to authenticated
  using (id = (select auth.uid()) and not coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false));

-- No identity or consent timestamp is accepted from the caller.
create function public.onboard_profile(
  p_username text, p_display_name text, p_time_zone text, p_accept_privacy boolean
) returns public.profiles
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_user_id is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_accept_privacy is distinct from true then
    raise exception 'Privacy acknowledgment required' using errcode = '22023';
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_time_zone) then
    raise exception 'Invalid time zone' using errcode = '22023';
  end if;
  insert into public.profiles(id, username, display_name, time_zone)
    values (v_user_id, lower(btrim(p_username)), btrim(p_display_name), p_time_zone)
    on conflict (id) do nothing;
  select * into strict v_profile from public.profiles where id = v_user_id;
  return v_profile;
end;
$$;

create function public.update_my_profile(p_display_name text, p_time_zone text)
returns public.profiles
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_user_id is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_time_zone) then
    raise exception 'Invalid time zone' using errcode = '22023';
  end if;
  update public.profiles set display_name = btrim(p_display_name),
    time_zone = p_time_zone, updated_at = clock_timestamp()
    where id = v_user_id returning * into v_profile;
  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;
  return v_profile;
end;
$$;

revoke all on function public.onboard_profile(text, text, text, boolean) from public, anon, authenticated;
revoke all on function public.update_my_profile(text, text) from public, anon, authenticated;
grant execute on function public.onboard_profile(text, text, text, boolean) to authenticated;
grant execute on function public.update_my_profile(text, text) to authenticated;

comment on table public.profiles is 'Owner-only profiles. Username discovery will require a separate limited RPC.';
comment on table public.time_logs is 'Staged schema: no client grants until clock sequencing and audit RPCs are implemented.';
comment on table public.groups is 'Equal members; no administrator role. Staged and closed to client access.';
comment on table public.edit_history is 'Restricted audit history, written only by future validated DTR transactions.';
