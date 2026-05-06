-- Posivo Database Schema
-- Run this in Supabase SQL Editor

-- Users (extends Supabase auth.users)
create table if not exists user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  gender text check (gender in ('male','female','non-binary','prefer_not_to_say')),
  age integer check (age between 13 and 80),
  weight_kg numeric(5,1) check (weight_kg between 30 and 250),
  height_cm integer check (height_cm between 100 and 250),
  experience_level text check (experience_level in ('beginner','intermediate','advanced')),
  training_days_per_week integer check (training_days_per_week between 2 and 5),
  goal text check (goal in ('strength','hypertrophy','neutral')),
  focus_lifts text[] not null default '{}',
  created_at timestamptz default now()
);

create table if not exists user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coach_name text not null default 'Coach Rex',
  dataset_opt_in boolean default false,
  notifications_enabled boolean default true,
  updated_at timestamptz default now()
);

-- Training Programs
create table if not exists programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  week_number integer not null,
  block_type text check (block_type in ('accumulation','intensification','peaking','deload','pr_week')),
  block_week integer not null,
  status text check (status in ('ACTIVE','COMPLETED')) default 'ACTIVE',
  rex_summary_message text,
  generated_at timestamptz default now()
);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references programs(id) on delete cascade,
  day_number integer not null,
  session_order integer not null,
  main_lift text check (main_lift in ('squat','deadlift','bench')),
  status text check (status in ('LOCKED','AVAILABLE','IN_PROGRESS','COMPLETED','SKIPPED')) default 'LOCKED',
  started_at timestamptz,
  completed_at timestamptz,
  skipped_at timestamptz,
  skip_reason text
);

create table if not exists exercises (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id) on delete cascade,
  name text not null,
  exercise_type text check (exercise_type in ('MAIN','ACCESSORY')),
  slot_order integer not null,
  planned_sets integer not null,
  planned_reps integer not null,
  planned_weight_kg numeric(6,1),
  actual_sets integer,
  actual_reps integer,
  actual_weight_kg numeric(6,1),
  rpe_logged numeric(3,1),
  notes text,
  completed_at timestamptz
);

-- Video Analysis
create table if not exists video_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  exercise_id uuid references exercises(id) on delete set null,
  s3_key text,
  duration_sec numeric(5,1),
  classification text check (classification in (
    'squat_good','squat_bad_knee_cave','squat_bad_butt_wink',
    'squat_bad_forward_lean','squat_bad_shallow_depth','squat_bad_heel_rise','not_squat'
  )),
  confidence_score numeric(4,3),
  result_status text check (result_status in (
    'GOOD_FORM','BAD_FORM','NOT_A_SQUAT','ANALYSIS_UNCLEAR','VIDEO_REJECTED'
  )),
  feedback_json jsonb,
  is_saved boolean default false,
  contributed_to_dataset boolean default false,
  created_at timestamptz default now(),
  expires_at timestamptz default (now() + interval '90 days')
);

-- Chat
create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  role text check (role in ('USER','ASSISTANT')) not null,
  content text not null,
  created_at timestamptz default now()
);

-- Row Level Security
alter table user_profiles enable row level security;
alter table user_settings enable row level security;
alter table programs enable row level security;
alter table sessions enable row level security;
alter table exercises enable row level security;
alter table video_analyses enable row level security;
alter table chat_messages enable row level security;

-- RLS Policies (users see only their own data)
create policy "users_own_profile" on user_profiles for all using (auth.uid() = user_id);
create policy "users_own_settings" on user_settings for all using (auth.uid() = user_id);
create policy "users_own_programs" on programs for all using (auth.uid() = user_id);
create policy "users_own_sessions" on sessions for all
  using (program_id in (select id from programs where user_id = auth.uid()));
create policy "users_own_exercises" on exercises for all
  using (session_id in (
    select s.id from sessions s
    join programs p on p.id = s.program_id
    where p.user_id = auth.uid()
  ));
create policy "users_own_analyses" on video_analyses for all using (auth.uid() = user_id);
create policy "users_own_chat" on chat_messages for all using (auth.uid() = user_id);
