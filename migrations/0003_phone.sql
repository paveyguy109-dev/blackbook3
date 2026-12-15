-- Add preferred phone number for shared lookup across providers.
-- phone_key is digits-only normalized form used for grouping/search.

alter table visits
  add column if not exists phone text not null default '',
  add column if not exists phone_key text not null default '';

create index if not exists visits_phone_key_idx on visits (phone_key) where phone_key <> '';
