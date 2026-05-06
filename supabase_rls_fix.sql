-- Fix RLS policies to explicitly allow INSERT with WITH CHECK

-- user_profiles
drop policy if exists "users_own_profile" on user_profiles;
create policy "users_select_profile" on user_profiles for select using (auth.uid() = user_id);
create policy "users_insert_profile" on user_profiles for insert with check (auth.uid() = user_id);
create policy "users_update_profile" on user_profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users_delete_profile" on user_profiles for delete using (auth.uid() = user_id);

-- user_settings
drop policy if exists "users_own_settings" on user_settings;
create policy "users_select_settings" on user_settings for select using (auth.uid() = user_id);
create policy "users_insert_settings" on user_settings for insert with check (auth.uid() = user_id);
create policy "users_update_settings" on user_settings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- programs
drop policy if exists "users_own_programs" on programs;
create policy "users_select_programs" on programs for select using (auth.uid() = user_id);
create policy "users_insert_programs" on programs for insert with check (auth.uid() = user_id);
create policy "users_update_programs" on programs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users_delete_programs" on programs for delete using (auth.uid() = user_id);

-- sessions (no user_id directly — check via program)
drop policy if exists "users_own_sessions" on sessions;
create policy "users_select_sessions" on sessions for select
  using (program_id in (select id from programs where user_id = auth.uid()));
create policy "users_insert_sessions" on sessions for insert
  with check (program_id in (select id from programs where user_id = auth.uid()));
create policy "users_update_sessions" on sessions for update
  using (program_id in (select id from programs where user_id = auth.uid()));

-- exercises
drop policy if exists "users_own_exercises" on exercises;
create policy "users_select_exercises" on exercises for select
  using (session_id in (
    select s.id from sessions s join programs p on p.id = s.program_id where p.user_id = auth.uid()
  ));
create policy "users_insert_exercises" on exercises for insert
  with check (session_id in (
    select s.id from sessions s join programs p on p.id = s.program_id where p.user_id = auth.uid()
  ));
create policy "users_update_exercises" on exercises for update
  using (session_id in (
    select s.id from sessions s join programs p on p.id = s.program_id where p.user_id = auth.uid()
  ));

-- video_analyses
drop policy if exists "users_own_analyses" on video_analyses;
create policy "users_select_analyses" on video_analyses for select using (auth.uid() = user_id);
create policy "users_insert_analyses" on video_analyses for insert with check (auth.uid() = user_id);
create policy "users_update_analyses" on video_analyses for update using (auth.uid() = user_id);
create policy "users_delete_analyses" on video_analyses for delete using (auth.uid() = user_id);

-- chat_messages
drop policy if exists "users_own_chat" on chat_messages;
create policy "users_select_chat" on chat_messages for select using (auth.uid() = user_id);
create policy "users_insert_chat" on chat_messages for insert with check (auth.uid() = user_id);
