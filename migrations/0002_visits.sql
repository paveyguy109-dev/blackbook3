-- Shared client visit reports for the public Blackbook ledger.
-- Alias is normalized for search; each row is one provider's report of one encounter.

create table if not exists visits (
  id            text primary key,
  reporter_id   text not null,
  reporter_name text not null default '',
  alias         text not null,
  alias_key     text not null,
  city          text not null default '',
  seen_on       date not null,
  verdict       text not null check (verdict in ('again', 'caution', 'avoid')),
  safety        smallint not null check (safety between 1 and 5),
  payment       smallint not null check (payment between 1 and 5),
  respect       smallint not null check (respect between 1 and 5),
  punctual      smallint not null check (punctual between 1 and 5),
  boundaries    smallint not null check (boundaries between 1 and 5),
  flags         text[] not null default '{}',
  note          text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists visits_alias_key_idx on visits (alias_key);
create index if not exists visits_seen_on_idx on visits (seen_on desc);
create index if not exists visits_reporter_id_idx on visits (reporter_id);
create index if not exists visits_verdict_idx on visits (verdict);
