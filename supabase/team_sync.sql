-- founder 21 Dec 2026: «الداشبورد ما قاعد يحصل له ابديت… الداتا قديمه شديد».
-- Cause: every follow-up, invite and report since 2 Dec is sent by the scheduled AI tasks (Gmail + quota.py ledger),
-- and none of them wrote back to the dashboard. So «محتاجك هسي» kept showing the same overdue names and the
-- contact pages had no history after 29 Nov.
-- team_sync(): the AI tasks (and quota.py log) record each real touch here, keyed with the same «hot» app key
-- as hot_leads(). For each touch: one row in activities (email / whatsapp / call), the next follow-up date moves
-- forward, and a «lead» becomes «contacted». Nothing is sent, nothing is deleted, no row of another kind changes.
-- Safe to run again.

create or replace function public.team_sync(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t jsonb; cid uuid; em text; ph text; ch text; at_ timestamptz; nd int; n_ok int := 0; n_skip int := 0; n_dup int := 0; misses jsonb := '[]'::jsonb;
        kh date := (now() at time zone 'Africa/Khartoum')::date;
begin
  if not exists (select 1 from app_keys where name = 'hot' and sha256 = encode(sha256(convert_to(coalesce(p->>'key',''),'UTF8')),'hex')) then
    raise exception 'not allowed'; end if;
  -- our own rows: no «تعديل بيانات» history spam and nothing queued for the sheet mirror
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
    -- the same touch twice (a re-run, or the backfill after live logging) is recorded once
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
                            then greatest(kh, (at_ at time zone 'Africa/Khartoum')::date + nd) else next_follow_up end,
      stage = case when stage = 'lead' then 'contacted' else stage end,
      updated_at = greatest(updated_at, at_)
    where id = cid;
    n_ok := n_ok + 1;
  end loop;
  return jsonb_build_object('ok', true, 'logged', n_ok, 'already', n_dup, 'not_in_dashboard', n_skip, 'misses', misses);
end $$;
revoke execute on function public.team_sync(jsonb) from public;
grant execute on function public.team_sync(jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
