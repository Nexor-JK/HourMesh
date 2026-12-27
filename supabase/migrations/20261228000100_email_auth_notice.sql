-- New profiles acknowledge the notice covering email/password authentication.
-- Preserve existing acknowledgment versions and timestamps.
alter table public.profiles alter column privacy_version set default '2026-12-28';
