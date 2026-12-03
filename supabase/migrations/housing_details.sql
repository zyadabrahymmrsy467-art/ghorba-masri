alter table public.housing add column if not exists rooms smallint check (rooms is null or (rooms between 0 and 20));
alter table public.housing add column if not exists size_m2 integer check (size_m2 is null or (size_m2 between 5 and 3000));
alter table public.housing add column if not exists available_from date;
alter table public.housing add column if not exists furnished text check (furnished is null or furnished in ('yes','no'));
