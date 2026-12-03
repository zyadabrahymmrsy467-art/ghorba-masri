-- optional exact pin on jobs and housing posts
alter table public.jobs add column if not exists lat double precision, add column if not exists lon double precision;
alter table public.housing add column if not exists lat double precision, add column if not exists lon double precision;
alter table public.jobs drop constraint if exists jobs_pin_check;
alter table public.jobs add constraint jobs_pin_check check ((lat is null and lon is null) or (lat between -90 and 90 and lon between -180 and 180));
alter table public.housing drop constraint if exists housing_pin_check;
alter table public.housing add constraint housing_pin_check check ((lat is null and lon is null) or (lat between -90 and 90 and lon between -180 and 180));

-- city alerts for push
alter table public.push_subs add column if not exists city text, add column if not exists city_alerts boolean not null default false, add column if not exists last_city_at timestamptz not null default now();
alter table public.places add column if not exists approved_at timestamptz;
update public.places set approved_at = coalesce(approved_at, created_at) where status = 'approved';

create or replace function public.push_set_city(p_endpoint text, p_auth text, p_city text, p_on boolean)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int; c text := nullif(left(btrim(coalesce(p_city,'')), 60), '');
begin
  update public.push_subs s set
    last_city_at = case when coalesce(p_on,false) and c is not null and (not s.city_alerts or s.city is distinct from c) then now() else s.last_city_at end,
    city = c, city_alerts = coalesce(p_on,false) and c is not null, updated_at = now()
  where s.endpoint = p_endpoint and s.auth = p_auth;
  get diagnostics n = row_count; return n > 0;
end $$;
revoke all on function public.push_set_city(text,text,text,boolean) from public;
grant execute on function public.push_set_city(text,text,text,boolean) to anon, authenticated;

create or replace function public.admin_place_set(p_id uuid, p_status text) returns void language plpgsql security definer set search_path = public as $$
begin perform public._need_admin();
  if p_status not in ('approved','rejected','pending') then raise exception 'bad_status'; end if;
  update public.places set status = p_status, approved_at = case when p_status = 'approved' then coalesce(approved_at, now()) else null end where id = p_id;
  insert into public.admin_actions(admin_id, action, target) values (auth.uid(), 'place_' || p_status, p_id::text);
end $$;
alter table public.push_subs add column if not exists last_city_push_at timestamptz;
grant select on public.places, public.jobs to service_role;
