-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- It is safe to run more than once: nothing is deleted and existing tables are kept.

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null default auth.uid(),
  idea text, customer text, market text, stage text, goal text,
  persona text,                       -- visionary / analyst / hustler
  status text default 'onboarding',   -- onboarding / running / paused / done
  report text,
  created_at timestamptz default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects on delete cascade,
  position int, agent text, title text,
  status text default 'queued',       -- queued / working / done
  result text, say text
);

create table if not exists messages (   -- agent questions + founder answers
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects on delete cascade,
  role text, agent text, content text,
  created_at timestamptz default now()
);

create table if not exists memories (   -- long-term facts about each founder
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null default auth.uid(),
  content text,
  created_at timestamptz default now()
);

-- Row Level Security: each user can only see and change their own rows.
-- Without this, anyone could read everybody's projects.
alter table projects enable row level security;
alter table tasks    enable row level security;
alter table messages enable row level security;
alter table memories enable row level security;

drop policy if exists own on projects;
drop policy if exists own on memories;
drop policy if exists own on tasks;
drop policy if exists own on messages;

create policy own on projects for all using (user_id = auth.uid());
create policy own on memories for all using (user_id = auth.uid());
create policy own on tasks    for all using (project_id in (select id from projects where user_id = auth.uid()));
create policy own on messages for all using (project_id in (select id from projects where user_id = auth.uid()));

-- ---------------------------------------------------------------
-- Rounds: the team works, writes a report, you press "Go for it",
-- it works again. Three rounds, then the project is finished.
-- Safe to run again: every line is "if not exists".
-- ---------------------------------------------------------------
alter table projects add column if not exists round        int default 1;  -- which round we are on
alter table projects add column if not exists report_round int default 0;  -- last round that produced a report
alter table projects add column if not exists next_tasks   text;            -- the next 3 tasks, as JSON
alter table tasks    add column if not exists round        int default 1;
