alter table public.housing add column if not exists phone text;
alter table public.housing add column if not exists by_team boolean not null default false;
alter table public.housing drop constraint if exists housing_phone_chk;
alter table public.housing add constraint housing_phone_chk check (phone is null or phone ~ '^\+?[0-9]{7,15}$');
drop policy if exists housing_insert on public.housing;
create policy housing_insert on public.housing for insert to public with check (user_id = auth.uid() and not is_banned() and (by_team = false or is_admin()));
-- phone is readable only by signed-in users
revoke select on public.housing from anon;
grant select (id,user_id,title,country,city,area,kind,price,description,contact,report_count,created_at,lat,lon,rooms,size_m2,available_from,furnished,photos,by_team) on public.housing to anon;
grant select on public.housing to authenticated;
