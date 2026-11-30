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
