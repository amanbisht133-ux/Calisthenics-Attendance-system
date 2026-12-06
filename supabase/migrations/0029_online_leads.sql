-- ============================================================================
-- Online program leads: answers from the "Book your free demos" quiz on
-- indiancalisthenicsschool.com/online-group-training.
-- The website saves through submit_online_lead() (anon, insert only).
-- Admin and coaches see and update leads in CalisthenicsHQ.
-- Safe to re-run.
-- ============================================================================

create table if not exists public.online_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(full_name) between 1 and 80),
  phone text not null check (char_length(phone) between 7 and 20),
  city text check (char_length(city) <= 60),
  persona text check (char_length(persona) <= 60),
  goal text check (char_length(goal) <= 80),
  fitness_level text check (char_length(fitness_level) <= 60),
  preferred_time text check (char_length(preferred_time) <= 40),
  days_per_week text check (char_length(days_per_week) <= 20),
  health_note text check (char_length(health_note) <= 300),
  plan_interest text check (char_length(plan_interest) <= 60),
  source text not null default 'website',
  status text not null default 'new'
    check (status in ('new', 'contacted', 'demo_booked', 'joined', 'not_interested')),
  staff_notes text check (char_length(staff_notes) <= 500),
  updated_at timestamptz,
  updated_by uuid references public.profiles (id) on delete set null
);
create index if not exists online_leads_created_idx on public.online_leads (created_at desc);
create index if not exists online_leads_status_idx on public.online_leads (status);

alter table public.online_leads enable row level security;

-- Any signed-in staff member (admin or coach) can see and update leads.
drop policy if exists "online_leads_staff_select" on public.online_leads;
create policy "online_leads_staff_select" on public.online_leads
  for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid()));

drop policy if exists "online_leads_staff_update" on public.online_leads;
create policy "online_leads_staff_update" on public.online_leads
  for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid()))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid()));

drop policy if exists "online_leads_admin_delete" on public.online_leads;
create policy "online_leads_admin_delete" on public.online_leads
  for delete to authenticated
  using (public.is_admin());

-- Public form submit. Insert only; returns nothing readable.
create or replace function public.submit_online_lead(p jsonb)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := left(trim(coalesce(p ->> 'full_name', '')), 80);
  v_phone text := left(regexp_replace(coalesce(p ->> 'phone', ''), '[^0-9+]', '', 'g'), 20);
begin
  if char_length(v_name) < 1 or char_length(regexp_replace(v_phone, '\D', '', 'g')) < 10 then
    raise exception 'Please enter your name and a valid phone number.';
  end if;

  -- Same phone submitted in the last 10 minutes: treat as a double tap, keep one row.
  if exists (
    select 1 from public.online_leads
    where phone = v_phone and created_at > now() - interval '10 minutes'
  ) then
    return true;
  end if;

  -- Simple flood guard
  if (select count(*) from public.online_leads where created_at > now() - interval '1 minute') > 20 then
    raise exception 'Too many requests. Please try again in a minute.';
  end if;

  insert into public.online_leads (
    full_name, phone, city, persona, goal, fitness_level,
    preferred_time, days_per_week, health_note, plan_interest, source
  ) values (
    v_name,
    v_phone,
    nullif(left(trim(coalesce(p ->> 'city', '')), 60), ''),
    nullif(left(p ->> 'persona', 60), ''),
    nullif(left(p ->> 'goal', 80), ''),
    nullif(left(p ->> 'fitness_level', 60), ''),
    nullif(left(p ->> 'preferred_time', 40), ''),
    nullif(left(p ->> 'days_per_week', 20), ''),
    nullif(left(trim(coalesce(p ->> 'health_note', '')), 300), ''),
    nullif(left(p ->> 'plan_interest', 60), ''),
    coalesce(nullif(left(p ->> 'source', 40), ''), 'website')
  );
  return true;
end;
$$;

revoke all on function public.submit_online_lead(jsonb) from public;
grant execute on function public.submit_online_lead(jsonb) to anon, authenticated;
