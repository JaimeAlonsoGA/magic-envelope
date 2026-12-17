-- "Continue with Google". Google's id for a person is kept only as a keyed hash, and opens one account.
create table google (
  id_hash text primary key,
  account_id text not null unique references account (id) on delete cascade,
  created_at timestamptz not null default now()
);
-- Null: an account opened with a Google account whose address Google can't vouch for. It shows that address, but
-- doesn't hold it, so whoever does can still have an account of their own with it.
alter table account alter column email_hash drop not null;
