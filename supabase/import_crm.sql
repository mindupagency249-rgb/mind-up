-- ───────────────────────── CRM import from the Drive sheets (run once; safe to run again)
-- Adds a «details» column that keeps every column of the original sheet row,
-- and import_crm(), which the dashboard calls in batches with the exported CRM file.
-- history trigger (same as schema.sql): skips history/outbox while importing
create or replace function public.log_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare cid uuid; s text; act text := lower(tg_op); actor text := coalesce(auth.jwt()->>'email','website');
begin
  -- bulk import from the Sheets CRM: no history spam, no mirror back to the sheet it came from
  if coalesce(current_setting('mindup.importing', true), '') = 'on' then return new; end if;
  if tg_table_name = 'contacts' then cid := new.id;
    s := case when tg_op='INSERT' then 'عميل جديد: '||new.name
              when old.stage is distinct from new.stage then 'المرحلة: '||coalesce(old.stage,'-')||' ← '||new.stage
              else 'تعديل بيانات' end;
    if tg_op='UPDATE' and old.stage is distinct from new.stage then act := 'stage'; end if;
  elsif tg_table_name = 'deals' then cid := new.contact_id;
    s := case when tg_op='INSERT' then 'صفقة جديدة: '||new.title
              when old.stage is distinct from new.stage then 'الصفقة '||new.title||': '||old.stage||' ← '||new.stage
              else 'تعديل الصفقة '||new.title end;
  elsif tg_table_name = 'orders' then cid := new.contact_id;
    s := case when tg_op='INSERT' then 'طلب جديد: '||coalesce(new.product_name,'')||' ($'||coalesce(new.amount_usd::text,'?')||')'
              when old.status is distinct from new.status then 'الطلب '||coalesce(new.product_name,'')||': '||old.status||' ← '||new.status
              else 'تعديل الطلب' end;
  elsif tg_table_name = 'payments' then cid := new.contact_id;
    s := case when tg_op='INSERT' then 'دفعة مؤكدة: $'||new.amount_usd||' ('||new.amount||' '||new.currency||')' else 'تعديل دفعة' end;
    if tg_op='INSERT' then act := 'confirmed'; end if;
  end if;
  if tg_op='UPDATE' and s in ('تعديل بيانات','تعديل الطلب','تعديل دفعة') and tg_table_name <> 'contacts' then return new; end if;
  insert into public.activities(contact_id,entity,entity_id,action,summary,actor)
    values (cid, rtrim(tg_table_name,'s'), new.id::text, act, s, actor);
  if (tg_op='INSERT' or tg_table_name in ('orders','contacts'))
     and not (tg_table_name='contacts' and to_jsonb(new)->>'source'='import' and tg_op='INSERT') then
    insert into public.sync_outbox(entity,entity_id,payload) values (rtrim(tg_table_name,'s'), new.id::text, to_jsonb(new));
  end if;
  return new;
end $$;

alter table public.contacts add column if not exists details jsonb not null default '{}'::jsonb;

create or replace function public.import_crm(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n_c int := 0; n_a int := 0; n_d int := 0;
begin
  if coalesce(public.my_role(), '') not in ('owner', 'manager') then
    raise exception 'only an owner or manager can import';
  end if;
  -- bulk import: no history line per row, nothing queued back to the sheet it came from
  perform set_config('mindup.importing', 'on', true);

  insert into public.contacts (code, name, company, phone, email, segment, sector, source, stage, temperature, owner,
                               next_follow_up, do_not_contact, notes, details)
  select x->>'code', x->>'name', x->>'company', x->>'phone', x->>'email', x->>'segment', x->>'sector', 'import',
         coalesce(x->>'stage', 'lead'), x->>'temperature', x->>'owner', (x->>'next_follow_up')::date,
         coalesce((x->>'do_not_contact')::boolean, false), x->>'notes', coalesce(x->'details', '{}'::jsonb)
  from jsonb_array_elements(coalesce(p->'contacts', '[]'::jsonb)) x
  on conflict (code) do update set
    name = excluded.name, company = coalesce(excluded.company, contacts.company),
    phone = coalesce(contacts.phone, excluded.phone), email = coalesce(contacts.email, excluded.email),
    segment = excluded.segment, sector = coalesce(excluded.sector, contacts.sector), stage = excluded.stage,
    temperature = coalesce(excluded.temperature, contacts.temperature), owner = excluded.owner,
    next_follow_up = excluded.next_follow_up, do_not_contact = contacts.do_not_contact or excluded.do_not_contact,
    notes = excluded.notes, details = excluded.details, updated_at = now();
  get diagnostics n_c = row_count;

  insert into public.activities (contact_id, entity, entity_id, action, summary, actor, created_at)
  select c.id, 'contact', x->>'key', x->>'action', x->>'summary', 'استيراد من الشيت',
         coalesce((x->>'date')::date::timestamptz, now())
  from jsonb_array_elements(coalesce(p->'activities', '[]'::jsonb)) x
  join public.contacts c on c.code = x->>'code'
  where not exists (select 1 from public.activities a where a.entity_id = x->>'key');
  get diagnostics n_a = row_count;

  insert into public.deals (contact_id, title, value_usd, stage, expected_close, owner)
  select c.id, x->>'title', (x->>'value_usd')::numeric, x->>'stage', (x->>'expected_close')::date, x->>'owner'
  from jsonb_array_elements(coalesce(p->'deals', '[]'::jsonb)) x
  left join public.contacts c on c.code = x->>'code'
  where not exists (select 1 from public.deals d where d.title = x->>'title');
  get diagnostics n_d = row_count;

  return jsonb_build_object('contacts', n_c, 'activities', n_a, 'deals', n_d,
                            'contacts_total', (select count(*) from public.contacts));
end $$;
revoke execute on function public.import_crm(jsonb) from anon, public;
grant execute on function public.import_crm(jsonb) to authenticated;
-- ───────────────────────── diagnosis form → dashboard (the site's main form also writes here, beside the sheet)
create or replace function public.intake_diagnosis(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare ph text := norm_phone(p->>'phone'); em text := nullif(lower(trim(p->>'email')),''); cid uuid; old jsonb;
  det jsonb := coalesce(p->'details', '[]'::jsonb); sc int := nullif(regexp_replace(coalesce(p->>'score',''),'\D','','g'),'')::int;
  seg text := case when p->>'segment' in ('starter','freelancer','small','medium','classA','other') then p->>'segment' end;
begin
  if coalesce(trim(p->>'name'),'') = '' or (ph is null and em is null) then return jsonb_build_object('ok',false,'error','name and phone/email required'); end if;
  if jsonb_typeof(det) <> 'array' or length(det::text) > 20000 then det := '[]'::jsonb; end if;
  select id, details into cid, old from contacts where deleted_at is null and ((ph is not null and phone = ph) or (em is not null and lower(email) = em)) limit 1;
  if cid is null then
    insert into contacts(name, company, phone, email, segment, source, stage, temperature, owner, notes, details)
    values (left(trim(p->>'name'),120), left(p->>'business',120), ph, em, seg, 'diagnosis', 'diagnosis',
            case when sc >= 61 then 'hot' else 'warm' end,
            case when seg in ('medium','classA') then 'محمد مبارك' else 'أحمد حسن' end,
            left(p->>'notes',1000), det)
    returning id into cid;
  else
    if jsonb_typeof(old) = 'object' then select coalesce(jsonb_agg(jsonb_build_array(key, value)), '[]'::jsonb) into old from jsonb_each_text(old); end if;
    update contacts set details = coalesce(old, '[]'::jsonb) || (select coalesce(jsonb_agg(jsonb_build_array('تشخيص · ' || (x->>0), x->>1)), '[]'::jsonb) from jsonb_array_elements(det) x),
      stage = case when stage in ('lead','contacted','lost') then 'diagnosis' else stage end,
      temperature = case when sc >= 61 then 'hot' else coalesce(temperature,'warm') end, updated_at = now()
    where id = cid;
  end if;
  insert into activities(contact_id, entity, entity_id, action, summary, actor)
  values (cid, 'contact', cid::text, 'note', left('🩺 طلب تشخيص جديد · Score ' || coalesce(sc::text,'?') || ' · ' || coalesce(p->>'constraint',''), 500), 'فورم التشخيص');
  return jsonb_build_object('ok', true, 'contact_id', cid);
end $$;
revoke execute on function public.intake_diagnosis(jsonb) from public;
grant execute on function public.intake_diagnosis(jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
select 'CRM import ready ✓' as result;
