-- Places shown on the map. Users submit, the admin approves. Public can read approved rows only.
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  category text not null check (category in ('gathering','restaurant','service','doctor','housing','job','other')),
  country text not null check (char_length(country) between 2 and 60),
  city text not null check (char_length(city) between 1 and 80),
  area text check (area is null or char_length(area) <= 120),
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  description text check (description is null or char_length(description) <= 600),
  contact text check (contact is null or char_length(contact) <= 200),
  website text check (website is null or (char_length(website) <= 300 and website ~* '^https?://')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index if not exists places_status_idx on public.places (status, country, city);
alter table public.places enable row level security;
drop policy if exists places_read on public.places;
create policy places_read on public.places for select using (status = 'approved' or user_id = auth.uid() or public.is_admin());
drop policy if exists places_insert on public.places;
create policy places_insert on public.places for insert to authenticated with check (user_id = auth.uid() and status = 'pending' and not public.is_banned());
drop policy if exists places_delete on public.places;
create policy places_delete on public.places for delete to authenticated using (user_id = auth.uid() or public.is_admin());

create or replace function public.places_limit() returns trigger language plpgsql security definer set search_path=public as $$
declare c1 int; c2 int;
begin
  select count(*) into c1 from public.places where user_id = new.user_id and created_at > now() - interval '1 day';
  select count(*) into c2 from public.places where user_id = new.user_id and status = 'pending';
  if c1 >= 5 or c2 >= 15 then raise exception 'rate_limit' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists places_limit_trg on public.places;
create trigger places_limit_trg before insert on public.places for each row execute function public.places_limit();
revoke all on function public.places_limit() from public, anon, authenticated;

create or replace function public.admin_places(p_status text default 'pending')
returns table(id uuid, name text, category text, country text, city text, area text, lat double precision, lon double precision, description text, contact text, website text, status text, created_at timestamptz, author text)
language plpgsql security definer set search_path=public as $$
begin perform public._need_admin();
  return query select p.id,p.name,p.category,p.country,p.city,p.area,p.lat,p.lon,p.description,p.contact,p.website,p.status,p.created_at,
    coalesce((select pr.display_name from public.profiles pr where pr.id=p.user_id),'عضو')
  from public.places p where p_status = 'all' or p.status = p_status order by p.created_at desc limit 100;
end $$;
revoke all on function public.admin_places(text) from public, anon; grant execute on function public.admin_places(text) to authenticated;

create or replace function public.admin_place_set(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path=public as $$
begin perform public._need_admin();
  if p_status not in ('approved','rejected','pending') then raise exception 'bad_status'; end if;
  update public.places set status = p_status where id = p_id;
  insert into public.admin_actions(admin_id, action, target) values (auth.uid(), 'place_' || p_status, p_id::text);
end $$;
revoke all on function public.admin_place_set(uuid, text) from public, anon; grant execute on function public.admin_place_set(uuid, text) to authenticated;

-- grants
grant select on public.places to anon; grant select, insert, delete on public.places to authenticated; grant execute on function public.admin_places(text) to authenticated; grant execute on function public.admin_place_set(uuid,text) to authenticated;

-- anon cannot call is_admin(): separate policies
drop policy if exists places_read on public.places; create policy places_read_anon on public.places for select to anon using (status = 'approved'); create policy places_read on public.places for select to authenticated using (status = 'approved' or user_id = auth.uid() or is_admin());
