-- Admin = verified email in admin_emails, read from auth.users (not from client-controlled JWT claims).
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public,auth as $$
  select auth.uid() is not null and exists (
    select 1 from auth.users u join public.admin_emails a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null);
$$;
-- Remove table privileges nobody needs through the API (TRUNCATE ignores RLS).
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;
revoke all on public.admin_emails, public.admin_actions, public.banned_users, public.assistant_usage from anon, authenticated;
