insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('housing-photos', 'housing-photos', true, 262144, array['image/webp','image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 262144, allowed_mime_types = array['image/webp','image/jpeg'];
drop policy if exists housing_photos_ins on storage.objects;
drop policy if exists housing_photos_del on storage.objects;
create policy housing_photos_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'housing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy housing_photos_del on storage.objects for delete to authenticated
  using (bucket_id = 'housing-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
alter table public.housing add column if not exists photos text[]
  check (photos is null or (cardinality(photos) <= 3 and array_to_string(photos, ',') ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{6,40}\.(webp|jpg)(,[0-9a-f-]{36}/[A-Za-z0-9_-]{6,40}\.(webp|jpg)){0,2}$'));

-- storage needs a select policy for deletes to find the rows
drop policy if exists housing_photos_sel on storage.objects;
create policy housing_photos_sel on storage.objects for select to authenticated using (bucket_id = 'housing-photos' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));

-- avatars: delete/upsert need a select policy
drop policy if exists avatars_sel on storage.objects; create policy avatars_sel on storage.objects for select to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
