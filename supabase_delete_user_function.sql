-- Delete-account RPC: lets a signed-in user delete themselves.
-- Cascades to public.user_profiles, public.user_settings, programs, sessions,
-- exercises, chat_messages, video_analyses (all have ON DELETE CASCADE
-- on auth.users(id)).
--
-- Run this once in Supabase SQL Editor.

create or replace function public.delete_user_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_user_account() from public;
grant execute on function public.delete_user_account() to authenticated;
