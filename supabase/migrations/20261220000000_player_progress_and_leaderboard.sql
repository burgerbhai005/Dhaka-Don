-- Player profiles, story progress, unlocks, dynamic dialogue, and leaderboard.

create table if not exists public.player_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Dhaka Rookie',
  taka integer not null default 500,
  respect integer not null default 0,
  current_district text not null default 'Mohammadpur',
  pos_x float default 0,
  pos_y float default 1,
  pos_z float default 0,
  hp integer not null default 100,
  wanted_stars integer not null default 0,
  preferred_lang text not null default 'banglish'
    check (preferred_lang in ('banglish', 'bangla')),
  dialogue_mode text not null default 'clean'
    check (dialogue_mode in ('clean', 'raw')),
  updated_at timestamptz not null default now()
);

create table if not exists public.mission_progress (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.player_profiles(id) on delete cascade,
  mission_id text not null,
  district text not null,
  status text not null default 'locked'
    check (status in ('locked', 'available', 'completed')),
  best_time_sec float,
  completed_at timestamptz,
  unique (player_id, mission_id)
);

create table if not exists public.player_vehicles (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.player_profiles(id) on delete cascade,
  vehicle_type text not null
    check (vehicle_type in ('rickshaw', 'cng', 'leguna', 'bus', 'motorbike')),
  paint_color text default '#16a34a',
  unlocked_at timestamptz not null default now(),
  unique (player_id, vehicle_type)
);

create table if not exists public.dialogues (
  id uuid primary key default gen_random_uuid(),
  trigger_event text not null
    check (trigger_event in ('collision', 'hijack', 'combat', 'police_chase', 'tea_stall')),
  mode text not null default 'clean' check (mode in ('clean', 'raw')),
  text_banglish text not null,
  text_bangla text not null,
  created_at timestamptz not null default now()
);

alter table public.player_profiles enable row level security;
alter table public.mission_progress enable row level security;
alter table public.player_vehicles enable row level security;
alter table public.dialogues enable row level security;

create policy "Users manage own profile" on public.player_profiles
  for all using (auth.uid() = id);

create policy "Users manage own missions" on public.mission_progress
  for all using (auth.uid() = player_id);

create policy "Users manage own vehicles" on public.player_vehicles
  for all using (auth.uid() = player_id);

create policy "Anyone can read dialogues" on public.dialogues
  for select using (true);

create or replace view public.top_dons as
  select display_name, respect, taka, current_district
  from public.player_profiles
  order by respect desc, taka desc
  limit 50;
