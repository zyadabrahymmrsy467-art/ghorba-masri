alter table public.job_applications add column if not exists interview_tz text;
alter table public.job_applications add column if not exists reminder_sent_for timestamptz;
create table if not exists public.interview_reminder_prefs (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  unsub_token uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now()
);
alter table public.interview_reminder_prefs enable row level security;
drop policy if exists irp_select on public.interview_reminder_prefs;
drop policy if exists irp_insert on public.interview_reminder_prefs;
drop policy if exists irp_update on public.interview_reminder_prefs;
create policy irp_select on public.interview_reminder_prefs for select to authenticated using (user_id = auth.uid());
create policy irp_insert on public.interview_reminder_prefs for insert to authenticated with check (user_id = auth.uid());
create policy irp_update on public.interview_reminder_prefs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.interview_reminder_prefs from anon;
grant select, insert, update on public.interview_reminder_prefs to authenticated;
grant select, insert, update, delete on public.interview_reminder_prefs to service_role;
grant select, update on public.job_applications to service_role;
create or replace function public.unsub_interview_reminders(tok uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.interview_reminder_prefs set enabled=false, updated_at=now() where unsub_token = tok and enabled;
  get diagnostics n = row_count;
  return n > 0;
end $$;
grant execute on function public.unsub_interview_reminders(uuid) to anon, authenticated, service_role;
