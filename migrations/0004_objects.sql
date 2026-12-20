-- Everything that used to live in Vercel Blob: letters, answers, replies, counts (JSON and small text) and the
-- pictures and videos people upload (bytes). One row per file, by the same name it had there. "C": a prefix
-- search (name like 'cards/%') uses the key's index.
create table if not exists object (
  name text collate "C" primary key,
  body bytea not null,
  type text not null default 'application/octet-stream',
  etag text not null,
  at timestamptz not null default now()
);
-- stored as it comes (pictures and videos are compressed already), so a part of one is read without the rest
alter table object alter column body set storage external;
