-- Paste this whole file into Supabase → SQL Editor → New query → Run

create table projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null default auth.uid(),
  idea text, customer text, market text, stage text, goal text,
  persona text,                       -- visionary / analyst / hustler
  status text default 'onboarding',   -- onboarding / running / paused / done
  report text,
  created_at timestamptz default now()
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects on delete cascade,
  position int, agent text, title text,
  status text default 'queued',       -- queued / working / done
  result text, say text
);

create table messages (               -- agent questions + founder answers
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects on delete cascade,
  role text, agent text, content text,
  created_at timestamptz default now()
);

create table memories (               -- long-term facts about each founder
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null default auth.uid(),
  content text,
  created_at timestamptz default now()
);

-- each user can only see their own data
alter table projects enable row level security;
alter table tasks    enable row level security;
alter table messages enable row level security;
alter table memories enable row level security;
create policy own on projects for all using (user_id = auth.uid());
create policy own on memories for all using (user_id = auth.uid());
create policy own on tasks    for all using (project_id in (select id from projects where user_id = auth.uid()));
create policy own on messages for all using (project_id in (select id from projects where user_id = auth.uid()));
