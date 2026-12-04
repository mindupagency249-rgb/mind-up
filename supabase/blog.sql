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
