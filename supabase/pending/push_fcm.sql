-- Android (FCM) registrations live in the same push_subs table. A row is marked by endpoint = 'fcm:<token>'.
-- p256dh is the literal 'fcm'; auth is a random per-install secret kept in the app, used exactly like the web push auth secret
-- (push_remove, push_set_city and the test push in push-send already match on endpoint + auth, so they work unchanged).
-- Browser registrations keep using push_upsert, which is not touched.
create or replace function public.push_upsert_fcm(p_endpoint text, p_p256dh text, p_auth text, p_country text, p_lang text, p_tz text, p_jobs boolean, p_interviews boolean, p_docs boolean, p_doc_items jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare items jsonb := '[]'::jsonb; n int;
begin
  if p_endpoint is null or p_endpoint !~ '^fcm:[A-Za-z0-9_:.\-]{20,400}$' or coalesce(length(p_auth),0) < 16 or length(p_auth) > 100 then return false; end if;
  if p_docs and jsonb_typeof(p_doc_items) = 'array' then
    select coalesce(jsonb_agg(jsonb_build_object('t', left(x->>'t', 40), 'd', x->>'d')), '[]'::jsonb) into items
    from (select x from jsonb_array_elements(p_doc_items) x where (x->>'d') ~ '^\d{4}-\d{2}-\d{2}$' limit 50) s;
  end if;
  insert into public.push_subs(user_id, endpoint, p256dh, auth, country, lang, tz, jobs, interviews, docs, doc_items)
  values (auth.uid(), p_endpoint, 'fcm', p_auth, left(p_country, 60), case when p_lang = 'en' then 'en' else 'ar' end, left(p_tz, 60), coalesce(p_jobs,true), coalesce(p_interviews,true), coalesce(p_docs,false), items)
  on conflict (endpoint) do update set
    user_id = coalesce(auth.uid(), public.push_subs.user_id), country = excluded.country, lang = excluded.lang, tz = excluded.tz,
    jobs = excluded.jobs, interviews = excluded.interviews, docs = excluded.docs, doc_items = excluded.doc_items, updated_at = now()
  where public.push_subs.auth = p_auth;
  get diagnostics n = row_count;
  return n > 0;
end $$;
grant execute on function public.push_upsert_fcm(text,text,text,text,text,text,boolean,boolean,boolean,jsonb) to anon, authenticated;
