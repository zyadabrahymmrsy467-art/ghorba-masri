insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values ('avatars','avatars',true,204800,array['image/jpeg','image/webp']) on conflict (id) do update set public=true,file_size_limit=204800,allowed_mime_types=array['image/jpeg','image/webp'];
drop policy if exists avatars_ins on storage.objects; drop policy if exists avatars_upd on storage.objects; drop policy if exists avatars_del on storage.objects;
create policy avatars_ins on storage.objects for insert to authenticated with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy avatars_upd on storage.objects for update to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy avatars_del on storage.objects for delete to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create or replace function public.admin_audit_log() returns table(id bigint, action text, target text, at timestamptz, admin_name text) language plpgsql security definer set search_path=public as $$
begin perform public._need_admin();
 return query select a.id, a.action, a.target, a.at, coalesce((select p.display_name from public.profiles p where p.id=a.admin_id),'إدارة') from public.admin_actions a order by a.at desc limit 100;
end $$;
revoke all on function public.admin_audit_log() from public, anon; grant execute on function public.admin_audit_log() to authenticated;
