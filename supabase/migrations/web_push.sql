create table if not exists public.push_subs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  country text,
  lang text not null default 'ar',
  tz text,
  jobs boolean not null default true,
  interviews boolean not null default true,
  docs boolean not null default false,
  doc_items jsonb not null default '[]'::jsonb,
  doc_sent jsonb not null default '{}'::jsonb,
  last_job_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists push_subs_own_select on public.push_subs;
create policy push_subs_own_select on public.push_subs for select to authenticated using (user_id = auth.uid());
revoke all on public.push_subs from anon, authenticated;
grant select on public.push_subs to authenticated;
grant all on public.push_subs to service_role;
alter table public.job_applications add column if not exists push_rem_24 timestamptz;
alter table public.job_applications add column if not exists push_rem_2 timestamptz;
create or replace function public.push_upsert(p_endpoint text, p_p256dh text, p_auth text, p_country text, p_lang text, p_tz text, p_jobs boolean, p_interviews boolean, p_docs boolean, p_doc_items jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare items jsonb := '[]'::jsonb; n int;
begin
  if p_endpoint is null or p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or coalesce(length(p_p256dh),0) < 20 or coalesce(length(p_auth),0) < 8 then return false; end if;
  if p_docs and jsonb_typeof(p_doc_items) = 'array' then
    select coalesce(jsonb_agg(jsonb_build_object('t', left(x->>'t', 40), 'd', x->>'d')), '[]'::jsonb) into items
    from (select x from jsonb_array_elements(p_doc_items) x where (x->>'d') ~ '^\d{4}-\d{2}-\d{2}$' limit 50) s;
  end if;
  insert into public.push_subs(user_id, endpoint, p256dh, auth, country, lang, tz, jobs, interviews, docs, doc_items)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_country, 60), case when p_lang = 'en' then 'en' else 'ar' end, left(p_tz, 60), coalesce(p_jobs,true), coalesce(p_interviews,true), coalesce(p_docs,false), items)
  on conflict (endpoint) do update set
    user_id = coalesce(auth.uid(), public.push_subs.user_id), p256dh = excluded.p256dh, country = excluded.country, lang = excluded.lang, tz = excluded.tz,
    jobs = excluded.jobs, interviews = excluded.interviews, docs = excluded.docs, doc_items = excluded.doc_items, updated_at = now()
  where public.push_subs.auth = p_auth;
  get diagnostics n = row_count;
  return n > 0;
end $$;
create or replace function public.push_remove(p_endpoint text, p_auth text) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.push_subs where endpoint = p_endpoint and auth = p_auth;
  get diagnostics n = row_count;
  return n > 0;
end $$;
grant execute on function public.push_upsert(text,text,text,text,text,text,boolean,boolean,boolean,jsonb) to anon, authenticated;
grant execute on function public.push_remove(text,text) to anon, authenticated;
