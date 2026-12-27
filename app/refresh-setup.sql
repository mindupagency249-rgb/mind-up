-- Mind Up dashboard refresh (27 Dec 2026) = supabase/team_sync.sql + supabase/dashboard_tidy.sql. Safe to run again.
create or replace function public.team_sync(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t jsonb; cid uuid; em text; ph text; ch text; at_ timestamptz; nd int; n_ok int := 0; n_skip int := 0; n_dup int := 0; misses jsonb := '[]'::jsonb;
        kh date := (now() at time zone 'Africa/Khartoum')::date;
begin
  if not exists (select 1 from app_keys where name = 'hot' and sha256 = encode(sha256(convert_to(coalesce(p->>'key',''),'UTF8')),'hex')) then
    raise exception 'not allowed'; end if;
  perform set_config('mindup.importing', 'on', true);
  for t in select * from jsonb_array_elements(coalesce(p->'touches','[]'::jsonb)) loop
    em := nullif(lower(trim(t->>'email')),'');
    ph := right(regexp_replace(coalesce(t->>'phone',''),'\D','','g'),9);
    ch := case when t->>'channel' in ('email','whatsapp','call') then t->>'channel' else 'email' end;
    at_ := coalesce(nullif(t->>'at','')::timestamptz, now());
    nd := least(greatest(coalesce(nullif(t->>'next_days','')::int, 3), 1), 30);
    cid := null;
    if nullif(t->>'contact_id','') is not null then
      select id into cid from contacts where id = (t->>'contact_id')::uuid and deleted_at is null;
    end if;
    if cid is null and em is not null then
      select id into cid from contacts where deleted_at is null and lower(trim(email)) = em order by updated_at desc limit 1;
    end if;
    if cid is null and length(ph) = 9 then
      select id into cid from contacts where deleted_at is null and right(regexp_replace(coalesce(phone,''),'\D','','g'),9) = ph order by updated_at desc limit 1;
    end if;
    if cid is null then
      n_skip := n_skip + 1;
      if jsonb_array_length(misses) < 20 then misses := misses || to_jsonb(coalesce(em, nullif(ph,''), '?')); end if;
      continue;
    end if;
    if exists (select 1 from activities a where a.contact_id = cid and a.action = ch and a.entity = 'touch'
                 and a.entity_id = coalesce(nullif(t->>'ref',''), to_char(at_ at time zone 'Africa/Khartoum','YYYY-MM-DD')||':'||coalesce(t->>'by',''))) then
      n_dup := n_dup + 1; continue;
    end if;
    insert into activities(contact_id, entity, entity_id, action, summary, actor, created_at)
    values (cid, 'touch', coalesce(nullif(t->>'ref',''), to_char(at_ at time zone 'Africa/Khartoum','YYYY-MM-DD')||':'||coalesce(t->>'by','')), ch,
            left(coalesce(nullif(t->>'note',''), case ch when 'email' then 'إيميل' when 'whatsapp' then 'واتساب' else 'مكالمة' end), 300),
            left('AI: '||coalesce(nullif(t->>'by',''),'فريق Mind Up'), 80), at_);
    update contacts set
      next_follow_up = case when next_follow_up is null or next_follow_up <= greatest(kh, (at_ at time zone 'Africa/Khartoum')::date)
                            then (at_ at time zone 'Africa/Khartoum')::date + nd else next_follow_up end,
      stage = case when stage = 'lead' then 'contacted' else stage end,
      updated_at = greatest(updated_at, at_)
    where id = cid;
    n_ok := n_ok + 1;
  end loop;
  return jsonb_build_object('ok', true, 'logged', n_ok, 'already', n_dup, 'not_in_dashboard', n_skip, 'misses', misses);
end $$;
revoke execute on function public.team_sync(jsonb) from public;
grant execute on function public.team_sync(jsonb) to anon, authenticated;

create table if not exists public.contacts_tidy_backup (
  run_id uuid not null, run_at timestamptz not null default now(), contact_id uuid not null,
  owner text, temperature text, next_follow_up date, deleted_at timestamptz, merged_into uuid,
  primary key (run_id, contact_id));
alter table public.contacts_tidy_backup enable row level security;
revoke all on public.contacts_tidy_backup from anon, authenticated;

create or replace function public.dashboard_tidy(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare kh date := (now() at time zone 'Africa/Khartoum')::date; dry boolean := coalesce((p->>'dry')::boolean, false);
        per int := least(greatest(coalesce((p->>'per_day')::int, 20), 5), 100); rid uuid := gen_random_uuid(); out jsonb;
begin
  if not exists (select 1 from app_keys where name = 'hot' and sha256 = encode(sha256(convert_to(coalesce(p->>'key',''),'UTF8')),'hex')) then
    raise exception 'not allowed'; end if;
  perform set_config('mindup.importing', 'on', true);

  drop table if exists pg_temp.t_new;
  create temp table t_new on commit drop as
  select c.id, c.stage, c.segment, c.do_not_contact dnc, c.phone, c.email, c.name, c.created_at,
         c.owner o0, c.temperature t0, c.next_follow_up n0, c.owner o1, c.temperature t1, c.next_follow_up n1, null::uuid into_id,
         (select max(a.created_at) from activities a where a.contact_id = c.id and a.action in ('email','whatsapp','call','meeting')) last_touch
    from contacts c where c.deleted_at is null;

  update t_new set o1 = case when segment in ('medium','classA') then 'محمد مبارك' else 'أحمد حسن' end where o0 ~ '(إيثار|ايثار)';
  update t_new set t1 = 'warm' where t0 = 'hot' and id::text in (select jsonb_array_elements_text(coalesce(p->'warm_ids','[]'::jsonb)));

  with r as (
    select id, first_value(id) over w keep_id, row_number() over w rn from t_new
     where length(regexp_replace(coalesce(phone,''),'\D','','g')) >= 9
    window w as (partition by right(regexp_replace(phone,'\D','','g'),9), split_part(lower(trim(name)),' ',1)
                 order by array_position(array['client','negotiation','proposal','diagnosis','contacted','lead','lost'], stage), last_touch desc nulls last, created_at, id))
  update t_new t set into_id = r.keep_id from r
   where r.id = t.id and r.rn > 1 and not t.dnc
     and not exists (select 1 from orders x where x.contact_id = t.id) and not exists (select 1 from payments x where x.contact_id = t.id)
     and not exists (select 1 from deals x where x.contact_id = t.id);

  update t_new set n1 = null where n0 is not null and (stage in ('client','lost') or dnc or into_id is not null
     or (coalesce(phone,'') = '' and coalesce(email,'') = ''));
  update t_new t set n1 = null where n1 < kh and stage in ('lead','contacted') and coalesce(t1,'cold') = 'cold'
     and not exists (select 1 from activities a where a.contact_id = t.id and a.summary like '%[FU:%' and a.created_at > now() - interval '75 days');
  with q as (
    select id, last_touch, (row_number() over (order by (stage in ('negotiation','proposal')) desc, (t1 = 'hot') desc, (stage = 'diagnosis') desc, n1 desc, id) - 1) / per slot
      from t_new where n1 < kh),
  days as (select d::date d, row_number() over (order by d) - 1 slot from generate_series(kh, kh + 400, interval '1 day') d where extract(isodow from d) <> 5)
  update t_new t set n1 = greatest(days.d, coalesce((q.last_touch at time zone 'Africa/Khartoum')::date + 3, days.d))
    from q join days on days.slot = q.slot where q.id = t.id;

  out := (select jsonb_build_object('ok', true, 'dry', dry, 'run_id', case when dry then null else rid end, 'contacts', count(*),
    'owner_changed', count(*) filter (where o1 is distinct from o0), 'hot_to_warm', count(*) filter (where t1 is distinct from t0),
    'duplicates_hidden', count(*) filter (where into_id is not null),
    'overdue_before', count(*) filter (where n0 < kh), 'overdue_after', count(*) filter (where n1 < kh and into_id is null),
    'dates_cleared', count(*) filter (where n0 is not null and n1 is null), 'dates_rescheduled', count(*) filter (where n1 is distinct from n0 and n1 is not null),
    'last_date', max(n1), 'no_contact_way', count(*) filter (where coalesce(phone,'') = '' and coalesce(email,'') = ''),
    'test_like', count(*) filter (where name ~* '(^|\s)(test|تجربة|تجريبي)(\s|$)')) from t_new);
  if dry then return out; end if;

  insert into contacts_tidy_backup(run_id, contact_id, owner, temperature, next_follow_up, deleted_at, merged_into)
  select rid, id, o0, t0, n0, null, into_id from t_new
   where o1 is distinct from o0 or t1 is distinct from t0 or n1 is distinct from n0 or into_id is not null;
  update activities a set contact_id = t.into_id from t_new t where t.into_id is not null and a.contact_id = t.id;
  update contacts c set owner = t.o1, temperature = t.t1, next_follow_up = t.n1, deleted_at = case when t.into_id is not null then now() end
    from t_new t where t.id = c.id
     and (t.o1 is distinct from t.o0 or t.t1 is distinct from t.t0 or t.n1 is distinct from t.n0 or t.into_id is not null);
  return out;
end $$;
revoke execute on function public.dashboard_tidy(jsonb) from public;
grant execute on function public.dashboard_tidy(jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
select 'تمام ✓ ارجع لصفحة الإعداد واضغط «اتأكد»' as result;
