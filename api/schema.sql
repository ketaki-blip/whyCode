create extension if not exists vector;

create table if not exists repos (
  id bigserial primary key,
  url text unique not null,
  status text not null default 'queued',
  commit_count int default 0,
  pr_count int default 0,
  issue_count int default 0,
  error text,
  indexed_at timestamptz
);

create table if not exists docs ( -- commits, PRs, issues
  id bigserial primary key,
  repo_id bigint not null references repos on delete cascade,
  kind text not null,              -- commit | pr | issue
  ref text not null,               -- sha or number
  url text,
  title text,
  body text,
  author text,
  created_at timestamptz,
  embedding vector(768),
  unique (repo_id, kind, ref)
);

create table if not exists edges ( -- the knowledge graph
  src bigint not null references docs on delete cascade,
  dst bigint not null references docs on delete cascade,
  rel text not null,               -- merged_in, closes
  primary key (src, dst, rel)
);

create table if not exists answers (
  key text primary key,            -- repo, commit, file, line, question
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists docs_embedding_hnsw_idx
  on docs using hnsw (embedding vector_cosine_ops);

alter table repos enable row level security;
alter table docs enable row level security;
alter table edges enable row level security;
alter table answers enable row level security;
