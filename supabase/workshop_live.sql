-- Mind Up OS: live workshop room tracking (Workshop Producer, 30 Nov 2026). Idempotent: safe to run again.
-- site/workshop/live/ calls ws_join / ws_ping / ws_event / ws_feed (anon). The day-after analysis reads ws_report with a private key
-- (only its sha256 hash is here; the key itself lives in the project's private files, never in this repo).

create table if not exists public.ws_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id text not null,
  contact_id uuid references public.contacts(id),
  name text, phone text, email text,
  device text,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  pings int not null default 1,
  left_at timestamptz,
  unique (event_id, contact_id)
);
create index if not exists ws_sessions_event on public.ws_sessions(event_id);

create table if not exists public.ws_events (
  id bigserial primary key,
  event_id text not null,
  session_id uuid references public.ws_sessions(id) on delete cascade,
  kind text not null check (kind in ('comment','hand','poll','offer_click','leave','rejoin','reaction')),
  body text,
  minute int,
  created_at timestamptz not null default now()
);
create index if not exists ws_events_event on public.ws_events(event_id, kind);

create table if not exists public.app_keys (name text primary key, sha256 text not null);
insert into public.app_keys(name, sha256) values ('ws_report', 'a787f257942d6f6aed6fb94b2e1da58274e130c85b2a66b69cdcbe0264ea6d4f')
  on conflict (name) do update set sha256 = excluded.sha256;

alter table public.ws_sessions enable row level security;
alter table public.ws_events enable row level security;
alter table public.app_keys enable row level security;
drop policy if exists wss_members on public.ws_sessions;
create policy wss_members on public.ws_sessions for all using (public.is_member()) with check (public.is_member());
drop policy if exists wse_members on public.ws_events;
create policy wse_members on public.ws_events for all using (public.is_member()) with check (public.is_member());
grant select, insert, update, delete on public.ws_sessions, public.ws_events to authenticated;
revoke all on public.app_keys from anon, authenticated;

-- p: {event_id, event_name, name, phone, email, device}. Registers attendance (intake_registration attend:true) and opens/reuses a session.
create or replace function public.ws_join(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare ev text := nullif(trim(p->>'event_id'),''); r jsonb; cid uuid; sid uuid;
begin
  if ev is null or ev !~ '^[a-z0-9-]{3,40}$' then return jsonb_build_object('ok',false,'error','bad event'); end if;
  r := intake_registration(p || jsonb_build_object('attend',true,'source',coalesce(p->>'source','live-room')));
  if not coalesce((r->>'ok')::boolean,false) then return r; end if;
  cid := (r->>'contact_id')::uuid;
  select id into sid from ws_sessions where event_id = ev and contact_id = cid;
  if sid is null then
    insert into ws_sessions(event_id,contact_id,name,phone,email,device)
      values (ev, cid, left(trim(coalesce(p->>'name','')),120), norm_phone(p->>'phone'), nullif(lower(trim(p->>'email')),''), left(p->>'device',40))
      returning id into sid;
  else
    update ws_sessions set last_seen = now(), left_at = null where id = sid;
    insert into ws_events(event_id,session_id,kind,minute) values (ev, sid, 'rejoin', null);
  end if;
  return jsonb_build_object('ok',true,'session_id',sid);
end $$;

-- p: {session_id}. Heartbeat every ~60s while the page is open and visible.
create or replace function public.ws_ping(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare sid uuid := nullif(p->>'session_id','')::uuid;
begin
  update ws_sessions set last_seen = now(), pings = pings + 1, left_at = null
   where id = sid and last_seen < now() - interval '40 seconds';
  return jsonb_build_object('ok',true);
end $$;

-- p: {session_id, kind, body, minute}. Comment, hand raise, poll answer, offer click, reaction, leave.
create or replace function public.ws_event(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare sid uuid := nullif(p->>'session_id','')::uuid; ev text; k text := p->>'kind';
begin
  select event_id into ev from ws_sessions where id = sid;
  if ev is null then return jsonb_build_object('ok',false,'error','no session'); end if;
  if k not in ('comment','hand','poll','offer_click','leave','reaction') then return jsonb_build_object('ok',false,'error','bad kind'); end if;
  if (select count(*) from ws_events where session_id = sid and created_at > now() - interval '1 minute') > 12 then
    return jsonb_build_object('ok',false,'error','slow down'); end if;
  insert into ws_events(event_id,session_id,kind,body,minute)
    values (ev, sid, k, left(nullif(trim(p->>'body'),''),600), least(greatest(coalesce((p->>'minute')::int,0),0),400));
  if k = 'leave' then update ws_sessions set left_at = now(), last_seen = now() where id = sid; end if;
  return jsonb_build_object('ok',true);
end $$;

-- Public chat feed for the room: last 40 comments, first name only.
create or replace function public.ws_feed(p jsonb) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'t'),'[]'::jsonb) from (
    select jsonb_build_object('n', split_part(coalesce(nullif(s.name,''),'ضيف'),' ',1), 'b', e.body, 't', e.created_at) x
      from ws_events e join ws_sessions s on s.id = e.session_id
     where e.event_id = p->>'event_id' and e.kind = 'comment'
     order by e.created_at desc limit 40) q;
$$;

-- Day-after analysis (private key). Returns every registrant with time in room, comments, hands, polls, offer clicks.
create or replace function public.ws_report(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare ev text := p->>'event_id'; out jsonb;
begin
  if not exists (select 1 from app_keys where name = 'ws_report' and sha256 = encode(sha256(convert_to(coalesce(p->>'key',''),'UTF8')),'hex')) then
    raise exception 'not allowed'; end if;
  select jsonb_build_object(
    'event_id', ev,
    'registered', (select count(*) from event_registrations where event_id = ev),
    'people', coalesce(jsonb_agg(jsonb_build_object(
        'name', coalesce(s.name, r.name), 'phone', coalesce(s.phone, r.phone), 'email', coalesce(s.email, r.email),
        'segment', coalesce(r.segment, c.segment), 'goal', r.goal, 'source', r.source,
        'joined', s.joined_at, 'last_seen', s.last_seen, 'left_at', s.left_at,
        'minutes', case when s.id is null then 0 else greatest(1, round(extract(epoch from (s.last_seen - s.joined_at))/60)) end,
        'pings', coalesce(s.pings,0),
        'events', (select coalesce(jsonb_agg(jsonb_build_object('k',e.kind,'b',e.body,'m',e.minute,'t',e.created_at) order by e.created_at),'[]'::jsonb)
                     from ws_events e where e.session_id = s.id)
      )), '[]'::jsonb))
  into out
  from (select contact_id from event_registrations where event_id = ev
        union select contact_id from ws_sessions where event_id = ev) ids
  left join event_registrations r on r.event_id = ev and r.contact_id = ids.contact_id
  left join ws_sessions s on s.event_id = ev and s.contact_id = ids.contact_id
  left join contacts c on c.id = ids.contact_id;
  return out;
end $$;

grant execute on function public.ws_join(jsonb), public.ws_ping(jsonb), public.ws_event(jsonb), public.ws_feed(jsonb), public.ws_report(jsonb) to anon, authenticated;
