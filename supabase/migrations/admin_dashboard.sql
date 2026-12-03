-- Admin dashboard: role by verified email, ban list, audit log, admin-only RPCs.
create table if not exists public.admin_emails (email text primary key);
alter table public.admin_emails enable row level security;
insert into public.admin_emails(email) values ('zyadabrahymmrsy467@gmail.com') on conflict do nothing;

create table if not exists public.banned_users (user_id uuid primary key references auth.users(id) on delete cascade, reason text, banned_at timestamptz not null default now(), banned_by uuid);
alter table public.banned_users enable row level security;

create table if not exists public.admin_actions (id bigserial primary key, admin_id uuid, action text not null, target text, at timestamptz not null default now());
alter table public.admin_actions enable row level security;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
  select auth.uid() is not null and exists (select 1 from public.admin_emails a where lower(a.email) = lower(coalesce(auth.jwt()->>'email','')));
$$;
create or replace function public.is_banned() returns boolean language sql stable security definer set search_path=public as $$
  select exists (select 1 from public.banned_users b where b.user_id = auth.uid());
$$;

create or replace function public._need_admin() returns void language plpgsql stable security definer set search_path=public as $$
begin if not public.is_admin() then raise exception 'forbidden' using errcode='42501'; end if; end $$;

create or replace function public.admin_stats() returns jsonb language plpgsql security definer set search_path=public,auth as $$
begin perform public._need_admin();
 return jsonb_build_object(
  'users',(select count(*) from auth.users),
  'users_7d',(select count(*) from auth.users where created_at > now()-interval '7 days'),
  'posts',(select count(*) from posts),'answers',(select count(*) from answers),
  'jobs',(select count(*) from jobs),'housing',(select count(*) from housing),
  'reports',(select count(*) from reports),
  'hidden',(select (select count(*) from posts where report_count>=3)+(select count(*) from answers where report_count>=3)+(select count(*) from jobs where report_count>=3)+(select count(*) from housing where report_count>=3)),
  'feedback',(select count(*) from feedback),'applications',(select count(*) from job_applications),
  'alert_subs',(select count(*) from job_alert_subs),'imported_jobs',(select count(*) from imported_jobs),
  'banned',(select count(*) from banned_users));
end $$;

create or replace function public.admin_reports() returns table(target_type text, target_id uuid, report_count int, snippet text, author_id uuid, author_name text, created_at timestamptz, hidden boolean)
language plpgsql security definer set search_path=public as $$
begin perform public._need_admin();
 return query
 select x.t, x.id, x.rc, left(x.s,200), x.uid, coalesce(p.display_name,'عضو'), x.ca, x.rc >= 3 from (
   select 'post'::text t, id, report_count rc, body s, user_id uid, created_at ca from posts where report_count>0
   union all select 'answer', id, report_count, body, user_id, created_at from answers where report_count>0
   union all select 'job', id, report_count, title||' - '||coalesce(description,''), user_id, created_at from jobs where report_count>0
   union all select 'housing', id, report_count, title||' - '||coalesce(description,''), user_id, created_at from housing where report_count>0
 ) x left join profiles p on p.id = x.uid order by x.rc desc, x.ca desc limit 200;
end $$;

create or replace function public.admin_delete_content(t text, cid uuid) returns void language plpgsql security definer set search_path=public as $$
begin perform public._need_admin();
 if t='post' then delete from posts where id=cid; elsif t='answer' then delete from answers where id=cid;
 elsif t='job' then delete from jobs where id=cid; elsif t='housing' then delete from housing where id=cid;
 else raise exception 'bad_type' using errcode='22023'; end if;
 delete from reports where target_type=t and target_id=cid;
 insert into admin_actions(admin_id,action,target) values (auth.uid(),'delete_'||t,cid::text);
end $$;

create or replace function public.admin_dismiss_reports(t text, cid uuid) returns void language plpgsql security definer set search_path=public as $$
begin perform public._need_admin();
 if t not in ('post','answer','job','housing') then raise exception 'bad_type' using errcode='22023'; end if;
 delete from reports where target_type=t and target_id=cid;
 if t='post' then update posts set report_count=0 where id=cid; elsif t='answer' then update answers set report_count=0 where id=cid;
 elsif t='job' then update jobs set report_count=0 where id=cid; else update housing set report_count=0 where id=cid; end if;
 insert into admin_actions(admin_id,action,target) values (auth.uid(),'dismiss_'||t,cid::text);
end $$;

create or replace function public.admin_feedback() returns table(id uuid, kind text, body text, contact text, created_at timestamptz)
language plpgsql security definer set search_path=public as $$
begin perform public._need_admin();
 return query select f.id,f.kind,f.body,f.contact,f.created_at from feedback f order by f.created_at desc limit 200;
end $$;

create or replace function public.admin_delete_feedback(fid uuid) returns void language plpgsql security definer set search_path=public as $$
begin perform public._need_admin(); delete from feedback where id=fid;
 insert into admin_actions(admin_id,action,target) values (auth.uid(),'delete_feedback',fid::text); end $$;

create or replace function public.admin_users() returns table(id uuid, display_name text, email text, created_at timestamptz, banned boolean, is_admin boolean)
language plpgsql security definer set search_path=public,auth as $$
begin perform public._need_admin();
 return query select u.id, coalesce(p.display_name,'عضو'), u.email::text, u.created_at,
   exists(select 1 from banned_users b where b.user_id=u.id),
   exists(select 1 from admin_emails a where lower(a.email)=lower(u.email))
 from auth.users u left join profiles p on p.id=u.id order by u.created_at desc limit 200;
end $$;

create or replace function public.admin_ban_user(uid uuid, why text) returns void language plpgsql security definer set search_path=public,auth as $$
begin perform public._need_admin();
 if uid = auth.uid() or exists(select 1 from auth.users u join admin_emails a on lower(a.email)=lower(u.email) where u.id=uid) then raise exception 'cannot_ban_admin' using errcode='42501'; end if;
 insert into banned_users(user_id,reason,banned_by) values (uid,left(coalesce(why,''),200),auth.uid()) on conflict (user_id) do update set reason=excluded.reason;
 insert into admin_actions(admin_id,action,target) values (auth.uid(),'ban',uid::text);
end $$;

create or replace function public.admin_unban_user(uid uuid) returns void language plpgsql security definer set search_path=public as $$
begin perform public._need_admin(); delete from banned_users where user_id=uid;
 insert into admin_actions(admin_id,action,target) values (auth.uid(),'unban',uid::text); end $$;

-- banned users cannot write shared content or reports
drop policy if exists posts_insert on public.posts;   create policy posts_insert on public.posts for insert to authenticated with check (user_id = auth.uid() and not public.is_banned());
drop policy if exists answers_insert on public.answers; create policy answers_insert on public.answers for insert to authenticated with check (user_id = auth.uid() and not public.is_banned());
drop policy if exists jobs_insert on public.jobs;     create policy jobs_insert on public.jobs for insert to public with check (user_id = auth.uid() and not public.is_banned());
drop policy if exists housing_insert on public.housing; create policy housing_insert on public.housing for insert to public with check (user_id = auth.uid() and not public.is_banned());

-- lock down function execution
revoke execute on function public.is_admin(), public.is_banned(), public._need_admin(),
  public.admin_stats(), public.admin_reports(), public.admin_delete_content(text,uuid), public.admin_dismiss_reports(text,uuid),
  public.admin_feedback(), public.admin_delete_feedback(uuid), public.admin_users(), public.admin_ban_user(uuid,text), public.admin_unban_user(uuid) from public, anon;
grant execute on function public.is_admin(), public.is_banned(),
  public.admin_stats(), public.admin_reports(), public.admin_delete_content(text,uuid), public.admin_dismiss_reports(text,uuid),
  public.admin_feedback(), public.admin_delete_feedback(uuid), public.admin_users(), public.admin_ban_user(uuid,text), public.admin_unban_user(uuid) to authenticated;
-- trigger functions never need to be callable through the API
revoke execute on function public.apply_report(), public.limit_posting(), public.handle_new_user(), public.feedback_throttle() from public, anon, authenticated;
alter function public.job_applications_touch() set search_path = public;

-- Table grants the existing RLS insert policies already assume (were missing on live DB: community posting/reporting/feedback could not insert)
grant insert on public.posts, public.answers, public.jobs, public.housing, public.reports to authenticated;
grant insert on public.feedback to anon, authenticated;
