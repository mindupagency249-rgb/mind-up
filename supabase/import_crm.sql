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

-- ───────────────────────── workshops: free sign-ups + attendance from the site
-- Mind Up OS: workshop registrations + attendance (website thread, 30 Nov 2026). Idempotent: safe to run again.
-- The site calls intake_registration (anon) from site/workshop/. The dashboard reads event_registrations (members only).

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id text not null,                       -- e.g. ws-2026-12-02
  event_name text,
  contact_id uuid references public.contacts(id),
  name text, phone text, email text, segment text, goal text,
  status text not null default 'registered' check (status in ('registered','attended','cancelled')),
  source text, registered_at timestamptz not null default now(), attended_at timestamptz,
  unique (event_id, contact_id)
);
create index if not exists event_registrations_event on public.event_registrations(event_id, status);
alter table public.event_registrations enable row level security;
drop policy if exists er_members on public.event_registrations;
create policy er_members on public.event_registrations for all using (public.is_member()) with check (public.is_member());
grant select, insert, update, delete on public.event_registrations to authenticated;

-- p: {event_id, event_name, name, phone, email, segment, goal, source, attend:true|false}
-- Registers (or marks attended). Finds the contact by phone/email, creates it if new. Never duplicates.
create or replace function public.intake_registration(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare ph text := norm_phone(p->>'phone'); em text := nullif(lower(trim(p->>'email')),'');
        ev text := nullif(trim(p->>'event_id'),''); att boolean := coalesce((p->>'attend')::boolean,false);
        seg text := case when p->>'segment' in ('starter','freelancer','small','medium','classA','other') then p->>'segment' end;
        cid uuid; rid uuid; st text;
begin
  if ev is null or ev !~ '^[a-z0-9-]{3,40}$' then return jsonb_build_object('ok',false,'error','bad event'); end if;
  if ph is null and em is null then return jsonb_build_object('ok',false,'error','phone or email required'); end if;
  select id into cid from contacts where deleted_at is null and ((ph is not null and phone = ph) or (em is not null and lower(email) = em)) order by created_at limit 1;
  if cid is null then
    if coalesce(trim(p->>'name'),'') = '' then return jsonb_build_object('ok',false,'error','name required'); end if;
    insert into contacts(name,phone,email,segment,source,stage,notes)
      values (left(trim(p->>'name'),120), ph, em, seg, left(coalesce(p->>'source','workshop'),40), 'lead',
              left('سجّل في '||coalesce(p->>'event_name',ev)||coalesce(' · عايز يتعلم: '||nullif(p->>'goal',''),''),1000))
      returning id into cid;
  end if;
  select id, status into rid, st from event_registrations where event_id = ev and contact_id = cid;
  if rid is null then
    insert into event_registrations(event_id,event_name,contact_id,name,phone,email,segment,goal,status,source,attended_at)
      values (ev, left(p->>'event_name',160), cid, left(trim(coalesce(p->>'name','')),120), ph, em, seg, left(p->>'goal',500),
              case when att then 'attended' else 'registered' end, left(p->>'source',60), case when att then now() end)
      returning id into rid;
  elsif att and st <> 'attended' then
    update event_registrations set status = 'attended', attended_at = now() where id = rid;
  end if;
  return jsonb_build_object('ok',true,'registration_id',rid,'contact_id',cid,'attended',att);
end $$;
grant execute on function public.intake_registration(jsonb) to anon, authenticated;

-- fallback sign-ups (before this table existed the site saved them as contacts with source ws-…): copy them in
insert into public.event_registrations(event_id, contact_id, name, phone, email, segment, status, source, registered_at, attended_at)
select substring(c.source from '^(ws-[0-9-]+)'), c.id, c.name, c.phone, c.email, c.segment,
       case when c.source like '%:attended' then 'attended' else 'registered' end, c.source, c.created_at,
       case when c.source like '%:attended' then c.created_at end
from public.contacts c where c.source ~ '^ws-[0-9-]+(:attended)?$' and c.deleted_at is null
on conflict (event_id, contact_id) do update set
  status = case when excluded.status = 'attended' then 'attended' else event_registrations.status end,
  attended_at = coalesce(event_registrations.attended_at, excluded.attended_at);

-- ───────────────────────── product delivery by email: dashboard «تأكيد» → queue → Mind Up sends from its Gmail (hourly)
create table if not exists public.delivery_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id),
  contact_id uuid references public.contacts(id),
  request_id text, item text, product_name text,
  name text, email text not null,
  status text not null default 'pending' check (status in ('pending','sent','failed','cancelled')),
  error text, requested_by text default coalesce(auth.jwt()->>'email',''),
  created_at timestamptz not null default now(), sent_at timestamptz
);
create index if not exists delivery_requests_pending on public.delivery_requests(status) where status = 'pending';
alter table public.delivery_requests enable row level security;
drop policy if exists dr_members on public.delivery_requests;
create policy dr_members on public.delivery_requests for all using (public.is_member()) with check (public.is_member());
grant select, insert, update on public.delivery_requests to authenticated;

-- the sender reads the queue with a key; only its sha256 is stored here (no RLS policy = not readable from the app)
create table if not exists public.app_keys (name text primary key, sha256 text not null);
alter table public.app_keys enable row level security;
insert into public.app_keys(name, sha256) values ('delivery', 'd7abe1e6f0e55d1d0ddf94dbe2a3009899ae0d27c93a019889d676a9adad6e69')
  on conflict (name) do update set sha256 = excluded.sha256;

create or replace function public.delivery_key_ok(k text) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from app_keys where name = 'delivery' and sha256 = encode(sha256(convert_to(coalesce(k,''), 'UTF8')), 'hex'))
$$;
revoke execute on function public.delivery_key_ok(text) from public, anon, authenticated;

create or replace function public.delivery_queue(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not delivery_key_ok(p_key) then raise exception 'not allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'request_id', r.request_id, 'item', r.item, 'product_name', r.product_name,
            'name', r.name, 'email', r.email, 'created_at', r.created_at) order by r.created_at)
          from delivery_requests r left join contacts c on c.id = r.contact_id
          where r.status = 'pending' and coalesce(c.do_not_contact, false) = false), '[]'::jsonb);
end $$;
revoke execute on function public.delivery_queue(text) from public;
grant execute on function public.delivery_queue(text) to anon, authenticated;

-- p_ok true → sent (and the order becomes «اتسلّم»); false → failed with the reason
create or replace function public.delivery_done(p_key text, p_id uuid, p_ok boolean, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r delivery_requests;
begin
  if not delivery_key_ok(p_key) then raise exception 'not allowed'; end if;
  update delivery_requests set status = case when p_ok then 'sent' else 'failed' end, sent_at = case when p_ok then now() end,
         error = case when p_ok then null else left(p_note, 500) end
   where id = p_id and status = 'pending' returning * into r;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'not pending'); end if;
  if p_ok and r.order_id is not null then
    update orders set status = 'delivered', delivered_at = now() where id = r.order_id and status in ('confirmed','delivered');
  end if;
  if r.contact_id is not null then
    insert into activities(contact_id, entity, entity_id, action, summary, actor)
    values (r.contact_id, 'contact', r.id::text, 'email',
            left(case when p_ok then '✉️ اتبعت ليهو في الإيميل: ' else '⚠️ الإيميل ما اتبعت: ' end || coalesce(r.product_name, r.item, '') || coalesce(' · ' || nullif(p_note,''), ''), 500), 'إرسال الطلبات');
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.delivery_done(text, uuid, boolean, text) from public;
grant execute on function public.delivery_done(text, uuid, boolean, text) to anon, authenticated;

-- ───────────────────────── website analytics: every visit, click, time on page (from t.js on the site). Members read, the site only writes through track().
create table if not exists public.site_events (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  vid text not null, sid text not null,
  type text not null check (type in ('view','click','leave','hb','lead')),
  path text, title text, label text, ref text, src text, device text,
  dur int, scroll int, meta jsonb
);
create index if not exists site_events_ts on public.site_events(ts desc);
create index if not exists site_events_vid on public.site_events(vid, ts);
alter table public.site_events enable row level security;
drop policy if exists se_members on public.site_events;
create policy se_members on public.site_events for select using (public.is_member());
grant select on public.site_events to authenticated;

create or replace function public.track(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if coalesce(p->>'vid','') = '' or coalesce(p->>'sid','') = '' or jsonb_typeof(p->'e') <> 'array' then return jsonb_build_object('ok', false); end if;
  insert into site_events(vid, sid, type, path, title, label, ref, src, device, dur, scroll, meta)
  select left(p->>'vid', 40), left(p->>'sid', 40), e->>'type', left(e->>'path', 200), left(e->>'title', 120), left(e->>'label', 120),
         left(p->>'ref', 120), left(p->>'src', 60), left(p->>'device', 20),
         least(greatest(coalesce((e->>'dur')::int, 0), 0), 86400), least(greatest(coalesce((e->>'scroll')::int, 0), 0), 100),
         case when jsonb_typeof(e->'meta') = 'object' and length((e->'meta')::text) < 600 then e->'meta' end
    from (select e from jsonb_array_elements(p->'e') e limit 30) x
   where e->>'type' in ('view','click','leave','hb','lead');
  get diagnostics n = row_count;
  -- keep the table small on the free plan: events older than 400 days go (a year of history stays)
  if random() < 0.002 then delete from site_events where ts < now() - interval '400 days'; end if;
  return jsonb_build_object('ok', true, 'n', n);
end $$;
revoke execute on function public.track(jsonb) from public;
grant execute on function public.track(jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
select 'CRM import ready ✓' as result;
