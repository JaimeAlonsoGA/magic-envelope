-- The people a host invites again and again, across all their letters. One encrypted list per account.
create table people (
  account_id text primary key references account (id) on delete cascade,
  version integer not null default 1,
  data text not null,                -- encrypted: names, phones and emails
  updated_at timestamptz not null default now()
);
