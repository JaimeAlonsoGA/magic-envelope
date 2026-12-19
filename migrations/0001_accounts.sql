-- Optional accounts. Letters, replies and pictures stay in Blob; here is only who owns what, and the lists of guests.

create table account (
  id text primary key,
  email_hash text not null unique,   -- keyed hash: finds the account when the address comes back
  email text not null,               -- encrypted
  created_at timestamptz not null default now(),
  deleting_at timestamptz            -- "delete everything" began: nobody gets in, and it is finished if it stopped halfway
);

-- A browser that is signed in. Only hashes of its cookie.
create table session (
  id text primary key,
  account_id text not null references account (id) on delete cascade,
  hash text not null unique,
  next_hash text unique,             -- the cookie that replaces it, until the browser shows it has it
  next_at timestamptz,
  prev_hash text unique,             -- the one before: coming back later means that somebody copied it
  rotated_at timestamptz not null default now(),
  proved_at timestamptz not null default now(), -- last time they showed it's them (code or passkey)
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);
create index session_account on session (account_id);

create table passkey (
  id text primary key,               -- the credential's own id
  account_id text not null references account (id) on delete cascade,
  public_key text not null,
  counter bigint not null default 0,
  transports text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index passkey_account on passkey (account_id);

-- What a passkey has to sign: once, within minutes.
create table challenge (
  hash text primary key,
  value text not null,
  account_id text references account (id) on delete cascade, -- null: signing in
  expires_at timestamptz not null
);

create table letter (
  account_id text not null references account (id) on delete cascade,
  id text not null,
  version integer not null default 1,
  published_id text unique,          -- whoever owns this row can change that link, without its edit key
  locked boolean not null default false, -- edit links turned off: only the account opens it
  doc text not null,                 -- where in Blob the working copy is
  images text[] not null default '{}', -- pictures it shows
  pics text[] not null default '{}', -- every picture it has shown: they go with it
  people text not null,              -- encrypted: guests, their contacts, and who was written to
  updated_at timestamptz not null default now(),
  primary key (account_id, id)
);

-- Deleted accounts, by their random id and nothing else: tells their other browsers to clear their copies.
create table gone (
  account_id text primary key,
  at timestamptz not null default now()
);
