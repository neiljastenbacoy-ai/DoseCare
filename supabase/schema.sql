create extension if not exists pgcrypto;

-- App timestamps are stored as text on purpose: the client compares ISO strings
-- verbatim (e.g. plannedTime) so a timestamptz round-trip would break equality checks.

-- Patients (care profiles)
create table if not exists public.patients (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  name text not null default '',
  initials text not null default '',
  relation text not null default 'Other' check (relation in ('Me', 'Family', 'Other')),
  is_active boolean not null default false,
  created_at text not null default '',
  primary key (user_id, id)
);

-- Medications
create table if not exists public.medications (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  patient_id text not null default '',
  name text not null default '',
  strength text not null default '',
  form text not null default 'tablet',
  dose_amount numeric not null default 0,
  dose_unit text not null default '',
  quantity_remaining numeric,
  instructions text,
  created_at text not null default '',
  updated_at text not null default '',
  primary key (user_id, id)
);

-- Medication schedules
create table if not exists public.schedules (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  medication_id text not null default '',
  patient_id text not null default '',
  type text not null default 'specific' check (type in ('interval', 'specific')),
  start_date text not null default '',
  end_date text,
  interval_hours numeric,
  start_time text,
  specific_times jsonb not null default '[]'::jsonb,
  days_of_week jsonb not null default '[]'::jsonb,
  reminders_enabled boolean not null default false,
  heads_up_minutes integer not null default 0,
  created_at text not null default '',
  primary key (user_id, id)
);

-- Dose history
create table if not exists public.dose_records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  medication_id text not null default '',
  schedule_id text not null default '',
  patient_id text not null default '',
  planned_time text not null default '',
  actual_time text,
  status text not null default 'pending',
  given_by text,
  notes text,
  time_corrected boolean not null default false,
  original_time text,
  primary key (user_id, id)
);

-- Per-user settings and active patient selection
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'light' check (theme in ('light', 'dark')),
  time_format text not null default '12h' check (time_format in ('12h', '24h')),
  notifications_enabled boolean not null default false,
  sound_enabled boolean not null default true,
  active_patient_id text,
  updated_at text not null default ''
);

-- Row-level security: every row belongs to one auth user.
alter table public.patients enable row level security;
alter table public.medications enable row level security;
alter table public.schedules enable row level security;
alter table public.dose_records enable row level security;
alter table public.user_settings enable row level security;

drop policy if exists "patients_owner_all" on public.patients;
create policy "patients_owner_all" on public.patients
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "medications_owner_all" on public.medications;
create policy "medications_owner_all" on public.medications
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "schedules_owner_all" on public.schedules;
create policy "schedules_owner_all" on public.schedules
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "dose_records_owner_all" on public.dose_records;
create policy "dose_records_owner_all" on public.dose_records
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_settings_owner_all" on public.user_settings;
create policy "user_settings_owner_all" on public.user_settings
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.patients, public.medications, public.schedules, public.dose_records, public.user_settings from anon;
grant select, insert, update, delete on public.patients, public.medications, public.schedules, public.dose_records, public.user_settings to authenticated;

-- Atomic push of the whole app state for the signed-in user.
-- Runs as the caller so the RLS policies above are enforced.
create or replace function public.sync_dosecare_state(payload jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  delete from public.dose_records where user_id = uid;
  delete from public.schedules where user_id = uid;
  delete from public.medications where user_id = uid;
  delete from public.patients where user_id = uid;

  insert into public.patients (id, user_id, name, initials, relation, is_active, created_at)
  select
    p->>'id',
    uid,
    coalesce(p->>'name', ''),
    coalesce(p->>'initials', ''),
    coalesce(p->>'relation', 'Other'),
    coalesce((p->>'isActive')::boolean, false),
    coalesce(p->>'createdAt', '')
  from jsonb_array_elements(coalesce(payload->'patients', '[]'::jsonb)) as p
  where coalesce(p->>'id', '') <> '';

  insert into public.medications (
    id, user_id, patient_id, name, strength, form, dose_amount, dose_unit,
    quantity_remaining, instructions, created_at, updated_at
  )
  select
    m->>'id',
    uid,
    coalesce(m->>'patientId', ''),
    coalesce(m->>'name', ''),
    coalesce(m->>'strength', ''),
    coalesce(m->>'form', 'tablet'),
    coalesce(nullif(m->>'doseAmount', '')::numeric, 0),
    coalesce(m->>'doseUnit', ''),
    nullif(m->>'quantityRemaining', '')::numeric,
    nullif(m->>'instructions', ''),
    coalesce(m->>'createdAt', ''),
    coalesce(m->>'updatedAt', '')
  from jsonb_array_elements(coalesce(payload->'medications', '[]'::jsonb)) as m
  where coalesce(m->>'id', '') <> '';

  insert into public.schedules (
    id, user_id, medication_id, patient_id, type, start_date, end_date,
    interval_hours, start_time, specific_times, days_of_week,
    reminders_enabled, heads_up_minutes, created_at
  )
  select
    s->>'id',
    uid,
    coalesce(s->>'medicationId', ''),
    coalesce(s->>'patientId', ''),
    case when s->>'type' = 'interval' then 'interval' else 'specific' end,
    coalesce(s->>'startDate', ''),
    nullif(s->>'endDate', ''),
    nullif(s->>'intervalHours', '')::numeric,
    nullif(s->>'startTime', ''),
    case when jsonb_typeof(s->'specificTimes') = 'array' then s->'specificTimes' else '[]'::jsonb end,
    case when jsonb_typeof(s->'daysOfWeek') = 'array' then s->'daysOfWeek' else '[]'::jsonb end,
    coalesce((s->>'remindersEnabled')::boolean, false),
    coalesce(nullif(s->>'headsUpMinutes', '')::integer, 0),
    coalesce(s->>'createdAt', '')
  from jsonb_array_elements(coalesce(payload->'schedules', '[]'::jsonb)) as s
  where coalesce(s->>'id', '') <> '';

  insert into public.dose_records (
    id, user_id, medication_id, schedule_id, patient_id, planned_time,
    actual_time, status, given_by, notes, time_corrected, original_time
  )
  select
    d->>'id',
    uid,
    coalesce(d->>'medicationId', ''),
    coalesce(d->>'scheduleId', ''),
    coalesce(d->>'patientId', ''),
    coalesce(d->>'plannedTime', ''),
    nullif(d->>'actualTime', ''),
    coalesce(d->>'status', 'pending'),
    nullif(d->>'givenBy', ''),
    nullif(d->>'notes', ''),
    coalesce((d->>'timeCorrected')::boolean, false),
    nullif(d->>'originalTime', '')
  from jsonb_array_elements(coalesce(payload->'doseRecords', '[]'::jsonb)) as d
  where coalesce(d->>'id', '') <> '';

  insert into public.user_settings (
    user_id, theme, time_format, notifications_enabled, sound_enabled,
    active_patient_id, updated_at
  )
  values (
    uid,
    case when payload->'settings'->>'theme' = 'dark' then 'dark' else 'light' end,
    case when payload->'settings'->>'timeFormat' = '24h' then '24h' else '12h' end,
    coalesce((payload->'settings'->>'notificationsEnabled')::boolean, false),
    coalesce((payload->'settings'->>'soundEnabled')::boolean, true),
    nullif(payload->>'activePatientId', ''),
    to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  )
  on conflict (user_id) do update set
    theme = excluded.theme,
    time_format = excluded.time_format,
    notifications_enabled = excluded.notifications_enabled,
    sound_enabled = excluded.sound_enabled,
    active_patient_id = excluded.active_patient_id,
    updated_at = excluded.updated_at;
end;
$$;

revoke all on function public.sync_dosecare_state(jsonb) from public;
grant execute on function public.sync_dosecare_state(jsonb) to authenticated;

notify pgrst, 'reload schema';
