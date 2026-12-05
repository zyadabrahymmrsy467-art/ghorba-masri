-- Community for every city over 15,000 people (GeoNames cities15000, CC BY 4.0).
-- public.cities.name holds the community key: "<ascii name>, <ISO country>" (ascii name + admin1 code only if that repeats).
-- The 8 original cities keep their Arabic keys. The full key list is the "key" of each entry in cities.json
-- (entry[2] if present, else entry[0] + ", " + country code); it was bulk-inserted with "on conflict do nothing".
-- Free-typed cities ("+ مدينة") go through ensure_city: signed in, not banned, at most 5 new per user per 24 h.
create table if not exists public.city_adds (id bigserial primary key, user_id uuid not null, name text not null, created_at timestamptz not null default now());
alter table public.city_adds enable row level security;
revoke all on public.city_adds from anon, authenticated;
create or replace function public.ensure_city(p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare n text; k text;
begin
  if auth.uid() is null then raise exception 'sign_in_required'; end if;
  if public.is_banned() then raise exception 'banned'; end if;
  n := left(regexp_replace(btrim(coalesce(p_name,'')), '\s+', ' ', 'g'), 40);
  if char_length(n) < 2 then raise exception 'name_too_short'; end if;
  k := 'مضافة: ' || n;
  if exists (select 1 from public.cities where lower(name) = lower(k)) then return (select name from public.cities where lower(name) = lower(k) limit 1); end if;
  if (select count(*) from public.city_adds where user_id = auth.uid() and created_at > now() - interval '24 hours') >= 5 then raise exception 'too_many_cities'; end if;
  insert into public.cities(name) values (k) on conflict do nothing;
  insert into public.city_adds(user_id, name) values (auth.uid(), k);
  return k;
end $$;
revoke all on function public.ensure_city(text) from public, anon;
grant execute on function public.ensure_city(text) to authenticated;
