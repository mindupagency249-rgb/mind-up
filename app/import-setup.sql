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

-- ───────── 2 Dec 2026: daily site digest + receipts stored in the database
-- founder 2 Dec 2026 (22:34 Sudan): (1) daily website behavior report by email at 08:00 → site_digest(): aggregates only, no names/phones/emails;
-- (2) receipts were never stored (orders endpoint is empty) → order_receipts + intake_receipt(): the pay page saves the receipt image here and the dashboard shows it.

create or replace function public.site_digest(p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d date := coalesce(nullif(p->>'day','')::date, ((now() at time zone 'Africa/Khartoum')::date - 1));
        t0 timestamptz := (d::timestamp at time zone 'Africa/Khartoum'); t1 timestamptz := t0 + interval '1 day'; out jsonb;
begin
  with ev as (select * from site_events where ts >= t0 and ts < t1),
  ses as (select sid, min(vid) vid, min(src) src, min(ref) ref, min(device) device, min(ts) start,
                 count(*) filter (where type='view') views,
                 count(*) filter (where type='click' and coalesce(meta->>'k','') <> 'tap') clicks,
                 count(*) filter (where type='click' and meta->>'k' in ('whatsapp','call')) wa,
                 count(*) filter (where type='click' and meta->>'k'='pay') pay,
                 bool_or(type='lead') lead
            from ev group by sid),
  pg as (select sid, path, max(dur) dur, max(scroll) scroll from ev where type in ('leave','hb') group by sid, path),
  first_seen as (select vid, min(ts) f from site_events where vid in (select vid from ses) group by vid)
  select jsonb_build_object(
    'day', d,
    'sessions', (select count(*) from ses),
    'people', (select count(distinct vid) from ses),
    'new_people', (select count(*) from first_seen where f >= t0),
    'returning_people', (select count(*) from first_seen where f < t0),
    'bounce', (select count(*) from ses s where s.views <= 1 and s.clicks = 0 and coalesce((select sum(dur) from pg where pg.sid = s.sid),0) < 15),
    'avg_seconds', (select round(avg(x.t)) from (select sum(dur) t from pg group by sid) x),
    'wa_clicks', (select coalesce(sum(wa),0) from ses), 'pay_clicks', (select coalesce(sum(pay),0) from ses),
    'leads', (select count(*) from ses where lead),
    'devices', (select coalesce(jsonb_object_agg(device, n),'{}') from (select coalesce(device,'?') device, count(*) n from ses group by 1) x),
    'sources', (select coalesce(jsonb_agg(jsonb_build_object('src', s, 'n', n) order by n desc),'[]') from (select coalesce(nullif(src,''), nullif(ref,''), 'direct/whatsapp') s, count(*) n from ses group by 1) x),
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('path', path, 'views', v, 'avg_s', a, 'scroll', sc, 'exits', ex) order by v desc),'[]') from (
        select e.path, count(*) v,
               (select round(avg(dur)) from pg where pg.path = e.path) a,
               (select round(avg(scroll)) from pg where pg.path = e.path) sc,
               (select count(*) from (select distinct on (sid) sid, path from ev where type='view' order by sid, ts desc) l where l.path = e.path) ex
          from ev e where e.type='view' group by e.path order by v desc limit 25) x),
    'top_clicks', (select coalesce(jsonb_agg(jsonb_build_object('label', label, 'kind', k, 'page', path, 'n', n) order by n desc),'[]') from (
        select left(coalesce(label,''),60) label, coalesce(meta->>'k','') k, path, count(*) n from ev where type='click' and coalesce(meta->>'k','') <> 'tap' group by 1,2,3 order by n desc limit 25) x),
    'dead_taps', (select coalesce(jsonb_agg(jsonb_build_object('label', label, 'page', path, 'n', n) order by n desc),'[]') from (
        select left(coalesce(label,''),40) label, path, count(*) n from ev where type='click' and meta->>'k'='tap' group by 1,2 having count(*) >= 3 order by n desc limit 10) x),
    'paths', (select coalesce(jsonb_agg(x.p order by x.n desc),'[]') from (select string_agg(path, ' → ' order by ts) p, count(*) over () n from ev where type='view' group by sid limit 40) x),
    'last7', (select coalesce(jsonb_agg(jsonb_build_object('day', dd, 'sessions', n) order by dd),'[]') from (
        select (ts at time zone 'Africa/Khartoum')::date dd, count(distinct sid) n from site_events where ts >= t1 - interval '7 days' and ts < t1 group by 1) x)
  ) into out;
  return out;
end $$;
revoke execute on function public.site_digest(jsonb) from public;
grant execute on function public.site_digest(jsonb) to anon, authenticated;

create table if not exists public.order_receipts (
  request_id text primary key,
  data text not null,
  created_at timestamptz not null default now()
);
alter table public.order_receipts enable row level security;
drop policy if exists orc_members on public.order_receipts;
create policy orc_members on public.order_receipts for select using (public.is_member());

create or replace function public.intake_receipt(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare rid text := nullif(trim(p->>'request_id'),''); img text := p->>'data';
begin
  if rid is null or rid !~ '^[A-Za-z0-9_-]{6,64}$' then return jsonb_build_object('ok',false,'error','bad request_id'); end if;
  if img is null or img !~ '^data:(image/(jpeg|png|webp)|application/pdf);base64,' or length(img) > 1500000 then return jsonb_build_object('ok',false,'error','bad file'); end if;
  insert into order_receipts(request_id, data) values (rid, img) on conflict (request_id) do update set data = excluded.data, created_at = now();
  update orders set receipt_url = 'db:'||rid, status = case when status = 'pending_receipt' then 'pending_confirm' else status end where request_id = rid;
  return jsonb_build_object('ok',true);
end $$;
revoke execute on function public.intake_receipt(jsonb) from public;
grant execute on function public.intake_receipt(jsonb) to anon, authenticated;

-- ───────── founder 3 Dec 2026: hot close-opportunity emails to Ahmed and Ethar (daily task reads this with a key; only its sha256 is here)
insert into public.app_keys(name, sha256) values ('hot', 'd36e0c064245fc43ed0323380f9463e823477b330b9babd4704d219baeb6357c') on conflict (name) do update set sha256 = excluded.sha256;

create or replace function public.hot_leads(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t0 timestamptz := now() - make_interval(hours => least(greatest(coalesce((p->>'hours')::int, 72), 12), 168)); out jsonb;
begin
  if not exists (select 1 from app_keys where name = 'hot' and sha256 = encode(sha256(convert_to(coalesce(p->>'key',''),'UTF8')),'hex')) then
    raise exception 'not allowed'; end if;
  with ev as (select * from site_events where ts >= t0),
  known as (select vid, (array_agg(meta order by ts desc))[1] lead from ev where type = 'lead' group by vid),
  vis as (
    select k.vid, k.lead,
      (select c.id from contacts c where c.deleted_at is null and (
          (nullif(lower(trim(k.lead->>'email')),'') is not null and lower(trim(c.email)) = lower(trim(k.lead->>'email')))
       or (length(regexp_replace(coalesce(k.lead->>'phone',''),'\D','','g')) >= 9 and right(regexp_replace(coalesce(c.phone,''),'\D','','g'),9) = right(regexp_replace(k.lead->>'phone','\D','','g'),9)))
        order by c.updated_at desc limit 1) contact_id,
      (select count(distinct sid) from ev e where e.vid = k.vid) sessions,
      (select min(ts) from ev e where e.vid = k.vid) first_ts, (select max(ts) from ev e where e.vid = k.vid) last_ts,
      (select coalesce(jsonb_agg(jsonb_build_object('path', path, 'views', v, 'dur', d, 'scroll', sc) order by v desc), '[]') from (
          select path, count(*) filter (where type = 'view') v, max(dur) filter (where type in ('leave','hb')) d, max(scroll) sc
            from ev e where e.vid = k.vid group by path) x) pages,
      (select coalesce(jsonb_agg(jsonb_build_object('label', left(label,60), 'k', meta->>'k', 'to', left(meta->>'to',120), 'ts', ts) order by ts), '[]')
         from ev e where e.vid = k.vid and type = 'click' and coalesce(meta->>'k','') <> 'tap') clicks
    from known k)
  select jsonb_build_object(
    'since', t0,
    'visitors', (select coalesce(jsonb_agg(jsonb_build_object('vid', v.vid, 'lead', v.lead, 'sessions', v.sessions, 'first', v.first_ts, 'last', v.last_ts,
        'pages', v.pages, 'clicks', v.clicks,
        'contact', (select jsonb_build_object('id', c.id, 'name', c.name, 'company', c.company, 'phone', c.phone, 'email', c.email, 'segment', c.segment,
                    'stage', c.stage, 'temperature', c.temperature, 'dnc', c.do_not_contact, 'details', c.details) from contacts c where c.id = v.contact_id))
        order by v.last_ts desc), '[]') from vis v),
    'hot_contacts', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'company', c.company, 'phone', c.phone, 'email', c.email,
        'segment', c.segment, 'stage', c.stage, 'temperature', c.temperature, 'source', c.source, 'next_follow_up', c.next_follow_up, 'created_at', c.created_at,
        'details', c.details) order by c.updated_at desc), '[]') from (
        select * from contacts c where c.deleted_at is null and not c.do_not_contact and c.stage not in ('lost','client')
          and (c.temperature = 'hot' or c.stage in ('proposal','negotiation') or exists (select 1 from orders o where o.contact_id = c.id and o.status in ('pending_receipt','pending_confirm')))
        order by c.updated_at desc limit 60) c),
    'open_orders', (select coalesce(jsonb_agg(jsonb_build_object('contact_id', o.contact_id, 'product', o.product_name, 'amount_usd', o.amount_usd, 'status', o.status,
        'name', o.customer_name, 'phone', o.customer_phone, 'email', o.customer_email, 'created_at', o.created_at) order by o.created_at desc), '[]')
        from orders o where o.status in ('pending_receipt','pending_confirm') and o.created_at >= now() - interval '14 days'),
    'contacted_48h', (select coalesce(jsonb_agg(distinct a.contact_id), '[]') from activities a where a.contact_id is not null and a.action in ('email','whatsapp','call') and a.created_at >= now() - interval '48 hours')
  ) into out;
  return out;
end $$;
revoke execute on function public.hot_leads(jsonb) from public;
grant execute on function public.hot_leads(jsonb) to anon, authenticated;


-- (blog) sector newsletter subscribers, from supabase/blog.sql (PR #82)
-- Mind Up blog: sector newsletter subscribers (4 Dec 2026). Idempotent: safe to run more than once.
-- Run once in Supabase → SQL editor (project mindup-prod), after schema.sql.
-- Until this runs, site/blog/blog.js falls back to intake_lead, so no sign-up is lost.
-- Nothing here sends email. Sending the newsletter to the public needs the founder's approval.

create table if not exists public.blog_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null,
  company text,
  role text,
  city text,
  reader text check (reader in ('starter','freelancer','small','medium','classA','other')),
  sectors text[] not null default '{}',     -- fmcg | mining | energy | telecom | finance | economy
  topic text,                               -- what the reader wants us to write about
  tier text not null default 'free' check (tier in ('free','council','executive')),  -- membership level asked for
  tier_status text not null default 'active' check (tier_status in ('active','applied','accepted','declined')),
  revenue text,                             -- lt10k | 10-50k | gt50k | na (filter for paid tiers)
  source text,                              -- blog:hub | blog:sector-energy | blog:article-<slug> …
  page text,
  ref text,                                 -- buyer referral code (?r=)
  contact_id uuid references public.contacts(id),
  status text not null default 'active' check (status in ('active','unsubscribed','bounced')),
  consent_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  last_request_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- columns added after the first version (safe on an existing table)
alter table public.blog_subscribers add column if not exists tier text not null default 'free';
alter table public.blog_subscribers add column if not exists tier_status text not null default 'active';
alter table public.blog_subscribers add column if not exists revenue text;
create unique index if not exists blog_subscribers_email_uidx on public.blog_subscribers(lower(email));
create index if not exists blog_subscribers_sectors_idx on public.blog_subscribers using gin(sectors);

alter table public.blog_subscribers enable row level security;
drop policy if exists blog_subscribers_members on public.blog_subscribers;
create policy blog_subscribers_members on public.blog_subscribers for all using (public.is_member()) with check (public.is_member());

drop trigger if exists blog_subscribers_touch on public.blog_subscribers;
create trigger blog_subscribers_touch before update on public.blog_subscribers for each row execute function public.touch_updated();

-- Public sign-up (anon). Upsert on email; sectors are merged, never removed by a new sign-up.
-- Also creates (or finds) the CRM contact through intake_lead, so the reader shows in the dashboard.
create or replace function public.blog_subscribe(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  em text := nullif(lower(trim(p->>'email')),'');
  nm text := left(trim(coalesce(p->>'name','')),120);
  secs text[];
  rd text := case when p->>'reader' in ('starter','freelancer','small','medium','classA','other') then p->>'reader' end;
  tr text := case when p->>'tier' in ('council','executive') then p->>'tier' else 'free' end;
  rv text := case when p->>'revenue' in ('lt10k','10-50k','gt50k','na') then p->>'revenue' end;
  lead jsonb; cid uuid; sid uuid; existed boolean;
begin
  if nm = '' or em is null or em !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
    return jsonb_build_object('ok',false,'error','name and valid email required');
  end if;
  select coalesce(array_agg(distinct x),'{}') into secs
    from jsonb_array_elements_text(coalesce(p->'sectors','[]'::jsonb)) x
   where x in ('fmcg','mining','energy','telecom','finance','economy');
  if cardinality(secs) = 0 then return jsonb_build_object('ok',false,'error','pick at least one sector'); end if;

  select id into sid from blog_subscribers where lower(email) = em;
  existed := sid is not null;
  if existed and (select last_request_id from blog_subscribers where id = sid) = p->>'request_id' then
    return jsonb_build_object('ok',true,'subscriber_id',sid,'duplicate',true);
  end if;

  lead := intake_lead(jsonb_build_object('name',nm,'email',em,'company',p->>'company','segment',rd,
            'source',left(coalesce(p->>'source','blog'),40),
            'notes',left(concat_ws(' · ', case when coalesce(p->>'ref','') <> '' then 'ref:'||(p->>'ref') end,
                    'اشتراك نشرة المدونة', 'القطاعات: '||array_to_string(secs,'، '),
                    nullif('المنصب: '||coalesce(p->>'role',''),'المنصب: '),
                    nullif('يريد أن نكتب عن: '||coalesce(p->>'topic',''),'يريد أن نكتب عن: '),
                    case when tr <> 'free' then 'طلب عضوية: '||tr||coalesce(' ('||rv||')','') end),1000)));
  cid := nullif(lead->>'contact_id','')::uuid;

  if existed then
    update blog_subscribers set
      name = nm, sectors = (select array_agg(distinct x) from unnest(sectors || secs) x),
      company = coalesce(nullif(p->>'company',''),company), role = coalesce(nullif(p->>'role',''),role),
      city = coalesce(nullif(p->>'city',''),city), reader = coalesce(rd,reader),
      topic = coalesce(nullif(p->>'topic',''),topic), contact_id = coalesce(contact_id,cid),
      revenue = coalesce(rv,revenue),
      tier = case when tr <> 'free' then tr else tier end,
      tier_status = case when tr <> 'free' and tier_status not in ('accepted') then 'applied' else tier_status end,
      status = 'active', unsubscribed_at = null, last_request_id = p->>'request_id'
    where id = sid;
  else
    insert into blog_subscribers(email,name,company,role,city,reader,sectors,topic,tier,tier_status,revenue,source,page,ref,contact_id,last_request_id)
    values (em,nm,left(p->>'company',120),left(p->>'role',120),left(p->>'city',120),rd,secs,left(p->>'topic',500),
            tr,case when tr = 'free' then 'active' else 'applied' end,rv,
            left(p->>'source',60),left(p->>'page',200),left(p->>'ref',20),cid,p->>'request_id')
    returning id into sid;
  end if;
  return jsonb_build_object('ok',true,'subscriber_id',sid,'updated',existed);
end $$;

revoke all on function public.blog_subscribe(jsonb) from public;
grant execute on function public.blog_subscribe(jsonb) to anon, authenticated;

-- For the dashboard: subscribers per sector (members only).
create or replace function public.blog_stats() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when not is_member() then null else jsonb_build_object(
    'total',(select count(*) from blog_subscribers where status='active'),
    'by_sector',(select coalesce(jsonb_object_agg(s,n),'{}') from (select unnest(sectors) s,count(*) n from blog_subscribers where status='active' group by 1) t),
    'by_reader',(select coalesce(jsonb_object_agg(coalesce(reader,'-'),n),'{}') from (select reader,count(*) n from blog_subscribers where status='active' group by 1) t),
    'applications',(select coalesce(jsonb_object_agg(tier,n),'{}') from (select tier,count(*) n from blog_subscribers where tier_status='applied' group by 1) t),
    'last_7d',(select count(*) from blog_subscribers where created_at > now() - interval '7 days')) end;
$$;
grant execute on function public.blog_stats() to authenticated;


-- ───────────────────────── team_sync (21 Dec 2026): AI tasks write their real touches back to the dashboard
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

-- founder 27 Dec 2026: «الداشبورد قديم وثقيل، حدثه ونقح البيانات».
-- dashboard_tidy(): cleans the CRM rows the dashboard shows. Keyed with the same «hot» app key as team_sync().
-- {"dry":true} only counts. A real run saves the old values in contacts_tidy_backup first, so every change can be undone.
-- It never deletes a row (duplicates are hidden with deleted_at), never sends anything, never touches orders, payments or deals.
--   1. owner   : rows still on إيثار (left 25 Dec) → founder for medium/Class A, أحمد حسن for everyone else
--   2. hot     : the ids in p.warm_ids (reviewed list) go from hot to warm
--   3. twins   : same phone + same first name → keep the most advanced row, move the history to it, hide the other
--   4. dates   : no follow-up date for client / lost / do-not-contact / no phone and no email;
--                overdue cold rows lose the date (unless they are in the follow-up journey); overdue warm and hot rows are spread, hot first, p.per_day a day (20), no Fridays
-- Undo a run:  update contacts c set owner=b.owner, temperature=b.temperature, next_follow_up=b.next_follow_up, deleted_at=b.deleted_at
--              from contacts_tidy_backup b where b.contact_id=c.id and b.run_id='…';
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
select 'CRM import ready ✓ · team_sync ✓' as result;
