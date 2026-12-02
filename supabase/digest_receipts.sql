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

notify pgrst, 'reload schema';
