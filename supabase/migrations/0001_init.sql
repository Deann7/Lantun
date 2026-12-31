-- Lantun 0001_init
-- Requires PostgreSQL 15+ (Supabase default): uses ON DELETE SET NULL (column list)
-- and views with security_invoker. Safe to re-run.

begin;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'patient' check (role in ('patient', 'therapist')),
  display_name text not null default '' check (char_length(display_name) <= 80),
  locale text not null default 'id' check (locale in ('id', 'en')),
  created_at timestamptz not null default now()
);

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  alias text not null check (char_length(btrim(alias)) between 1 and 60),
  birth_year smallint check (birth_year between 1900 and 2100),
  aphasia_type text not null default 'nonfluent' check (char_length(aphasia_type) between 1 and 40),
  current_level text not null default 'A' check (current_level in ('A', 'B', 'C')),
  training_mode text not null default 'karaoke' check (training_mode in ('karaoke', 'rhythm', 'mixed')),
  tap_hand text not null default 'left' check (tap_hand in ('left', 'right')),
  favorite_genres text[] not null default '{}',
  favorite_artists text[] not null default '{}',
  caregiver_name text check (char_length(caregiver_name) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.therapist_links (
  patient_id uuid not null references public.patients (id) on delete cascade,
  therapist_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (patient_id, therapist_id)
);

create table if not exists public.invite_codes (
  code text primary key check (code ~ '^[A-Z0-9]{6}$'),
  patient_id uuid not null references public.patients (id) on delete cascade,
  expires_at timestamptz not null,
  used_by uuid references public.profiles (id) on delete set null,
  used_at timestamptz
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  mode text not null check (mode in ('karaoke', 'rhythm', 'mixed')),
  level text not null check (level in ('A', 'B', 'C')),
  song_id text check (char_length(song_id) <= 100),
  phrase_id text check (char_length(phrase_id) <= 100),
  mood text check (mood in ('good', 'okay', 'tired')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  score_pct numeric(5, 2) check (score_pct between 0 and 100),
  latency_ms integer check (latency_ms >= 0),
  created_at timestamptz not null default now(),
  constraint sessions_ended_after_started check (ended_at is null or ended_at >= started_at),
  constraint sessions_id_patient_key unique (id, patient_id)
);

create table if not exists public.phrase_attempts (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  patient_id uuid not null,
  phrase_id text not null check (char_length(phrase_id) <= 100),
  step smallint not null check (step between 1 and 5),
  support text not null check (support in ('full', 'partial', 'independent')),
  rhythm_score smallint not null check (rhythm_score between 0 and 2),
  intonation_score smallint check (intonation_score between 0 and 2),
  clarity_score smallint check (clarity_score between 0 and 2),
  recording_path text,
  therapist_clarity_score smallint check (therapist_clarity_score between 0 and 2),
  therapist_note text check (char_length(therapist_note) <= 1000),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  -- The attempt must belong to a session of the same patient.
  constraint phrase_attempts_session_fkey foreign key (session_id, patient_id)
    references public.sessions (id, patient_id) on delete cascade,
  constraint phrase_attempts_id_patient_key unique (id, patient_id),
  -- Storage path: {patient_id}/{session_id}/{attempt_id}.{ext}
  constraint phrase_attempts_recording_path_check check (
    recording_path is null
    or recording_path ~ ('^' || patient_id::text || '/' || session_id::text || '/[0-9a-f-]{36}\.(webm|mp4|m4a)$')
  )
);

create table if not exists public.level_history (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  from_level text not null check (from_level in ('A', 'B', 'C')),
  to_level text not null check (to_level in ('A', 'B', 'C')),
  reason text not null check (reason in ('auto_up', 'auto_down', 'therapist')),
  changed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.phrase_board_items (
  patient_id uuid not null references public.patients (id) on delete cascade,
  phrase_id text not null check (char_length(phrase_id) <= 100),
  best_attempt_id uuid,
  pinned boolean not null default false,
  sort_order integer not null default 0,
  primary key (patient_id, phrase_id),
  -- The best attempt must belong to the same patient; deleting it only clears the pointer.
  constraint phrase_board_items_best_attempt_fkey foreign key (best_attempt_id, patient_id)
    references public.phrase_attempts (id, patient_id) on delete set null (best_attempt_id)
);

-- ---------------------------------------------------------------------------
-- Indexes (foreign keys)
-- ---------------------------------------------------------------------------

create index if not exists therapist_links_therapist_id_idx on public.therapist_links (therapist_id);
create index if not exists invite_codes_patient_id_idx on public.invite_codes (patient_id);
create index if not exists invite_codes_used_by_idx on public.invite_codes (used_by);
create index if not exists sessions_patient_started_idx on public.sessions (patient_id, started_at desc);
create index if not exists phrase_attempts_session_idx on public.phrase_attempts (session_id, patient_id);
create index if not exists phrase_attempts_patient_created_idx on public.phrase_attempts (patient_id, created_at desc);
create index if not exists level_history_patient_created_idx on public.level_history (patient_id, created_at desc);
create index if not exists level_history_changed_by_idx on public.level_history (changed_by);
create index if not exists phrase_board_items_best_attempt_idx on public.phrase_board_items (best_attempt_id, patient_id);

-- ---------------------------------------------------------------------------
-- Trigger functions
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists patients_set_updated_at on public.patients;
create trigger patients_set_updated_at
  before update on public.patients
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := coalesce(new.raw_user_meta_data ->> 'role', 'patient');
  v_locale text := coalesce(new.raw_user_meta_data ->> 'locale', 'id');
  v_name text := pg_catalog.left(
    coalesce(
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      pg_catalog.split_part(coalesce(new.email, ''), '@', 1)
    ),
    80
  );
begin
  if v_role not in ('patient', 'therapist') then
    raise exception 'invalid_role' using errcode = '22023';
  end if;
  if v_locale not in ('id', 'en') then
    v_locale := 'id';
  end if;

  insert into public.profiles (id, role, display_name, locale)
  values (new.id, v_role, v_name, v_locale);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS helpers (security definer so policies never recurse into RLS)
-- ---------------------------------------------------------------------------

create or replace function public.is_patient_owner(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.patients p
    where p.id = pid and p.owner_id = (select auth.uid())
  );
$$;

create or replace function public.is_linked_therapist(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.therapist_links l
    where l.patient_id = pid and l.therapist_id = (select auth.uid())
  );
$$;

-- True when the profile owns a patient that the current user is linked to as therapist.
create or replace function public.is_therapist_of_profile(profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.patients p
    join public.therapist_links l on l.patient_id = p.id
    where p.owner_id = profile_id and l.therapist_id = (select auth.uid())
  );
$$;

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

create or replace function public.create_invite_code(pid uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- 32 symbols without I, O, 0, 1: a byte modulo 32 is unbiased.
  c_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_uid uuid := auth.uid();
  v_bytes bytea;
  v_code text;
  v_try integer := 0;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_patient_owner(pid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- Only one pending code per patient.
  delete from public.invite_codes ic where ic.patient_id = pid and ic.used_at is null;

  loop
    -- Bytes 0-5 of a v4 UUID are fully random.
    v_bytes := pg_catalog.decode(pg_catalog.replace(pg_catalog.gen_random_uuid()::text, '-', ''), 'hex');
    v_code := '';
    for i in 0..5 loop
      v_code := v_code || pg_catalog.substr(c_alphabet, (pg_catalog.get_byte(v_bytes, i) % 32) + 1, 1);
    end loop;

    begin
      insert into public.invite_codes (code, patient_id, expires_at)
      values (v_code, pid, pg_catalog.now() + interval '7 days');
      return v_code;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try >= 10 then
        raise exception 'could_not_generate_code' using errcode = '55000';
      end if;
    end;
  end loop;
end;
$$;

create or replace function public.redeem_invite_code(code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := pg_catalog.upper(pg_catalog.btrim(redeem_invite_code.code));
  v_pid uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not exists (select 1 from public.profiles pr where pr.id = v_uid and pr.role = 'therapist') then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select ic.patient_id into v_pid
  from public.invite_codes ic
  where ic.code = v_code and ic.used_at is null and ic.expires_at > pg_catalog.now()
  for update;

  if v_pid is null then
    raise exception 'invalid_or_expired_code' using errcode = 'P0002';
  end if;

  update public.invite_codes ic
  set used_by = v_uid, used_at = pg_catalog.now()
  where ic.code = v_code;

  insert into public.therapist_links (patient_id, therapist_id)
  values (v_pid, v_uid)
  on conflict do nothing;

  return v_pid;
end;
$$;

create or replace function public.review_attempt(attempt_id uuid, clarity smallint, note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_pid uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if clarity is null or clarity not between 0 and 2 then
    raise exception 'invalid_clarity' using errcode = '22023';
  end if;

  select a.patient_id into v_pid
  from public.phrase_attempts a
  where a.id = review_attempt.attempt_id;

  -- Same error for "missing" and "not yours" so ids cannot be probed.
  if v_pid is null or not public.is_linked_therapist(v_pid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.phrase_attempts a
  set therapist_clarity_score = review_attempt.clarity,
      therapist_note = nullif(pg_catalog.btrim(review_attempt.note), ''),
      reviewed_at = pg_catalog.now()
  where a.id = review_attempt.attempt_id;
end;
$$;

create or replace function public.set_patient_plan(pid uuid, level text, mode text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_old text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if level not in ('A', 'B', 'C') or mode not in ('karaoke', 'rhythm', 'mixed') then
    raise exception 'invalid_plan' using errcode = '22023';
  end if;
  if not public.is_linked_therapist(pid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select p.current_level into v_old
  from public.patients p
  where p.id = pid
  for update;

  update public.patients p
  set current_level = set_patient_plan.level,
      training_mode = set_patient_plan.mode
  where p.id = pid;

  if v_old is distinct from set_patient_plan.level then
    insert into public.level_history (patient_id, from_level, to_level, reason, changed_by)
    values (pid, v_old, set_patient_plan.level, 'therapist', v_uid);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges: authenticated only (trigger functions: nobody)
-- ---------------------------------------------------------------------------

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

revoke execute on function public.is_patient_owner(uuid) from public, anon;
revoke execute on function public.is_linked_therapist(uuid) from public, anon;
revoke execute on function public.is_therapist_of_profile(uuid) from public, anon;
revoke execute on function public.create_invite_code(uuid) from public, anon;
revoke execute on function public.redeem_invite_code(text) from public, anon;
revoke execute on function public.review_attempt(uuid, smallint, text) from public, anon;
revoke execute on function public.set_patient_plan(uuid, text, text) from public, anon;

grant execute on function public.is_patient_owner(uuid) to authenticated;
grant execute on function public.is_linked_therapist(uuid) to authenticated;
grant execute on function public.is_therapist_of_profile(uuid) to authenticated;
grant execute on function public.create_invite_code(uuid) to authenticated;
grant execute on function public.redeem_invite_code(text) to authenticated;
grant execute on function public.review_attempt(uuid, smallint, text) to authenticated;
grant execute on function public.set_patient_plan(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Table privileges. Column grants keep therapist-only columns (review fields),
-- roles and ownership out of reach of direct client writes.
-- ---------------------------------------------------------------------------

revoke all on table
  public.profiles, public.patients, public.therapist_links, public.invite_codes,
  public.sessions, public.phrase_attempts, public.level_history, public.phrase_board_items
from anon, authenticated;

grant select on table
  public.profiles, public.patients, public.therapist_links, public.invite_codes,
  public.sessions, public.phrase_attempts, public.level_history, public.phrase_board_items
to authenticated;

grant update (display_name, locale) on public.profiles to authenticated;

grant insert (owner_id, alias, birth_year, aphasia_type, current_level, training_mode, tap_hand,
  favorite_genres, favorite_artists, caregiver_name) on public.patients to authenticated;
grant update (alias, birth_year, aphasia_type, current_level, training_mode, tap_hand,
  favorite_genres, favorite_artists, caregiver_name) on public.patients to authenticated;
grant delete on public.patients to authenticated;

grant delete on public.therapist_links to authenticated;

grant insert (id, patient_id, mode, level, song_id, phrase_id, mood, started_at, ended_at, score_pct, latency_ms)
  on public.sessions to authenticated;
grant update (mode, level, song_id, phrase_id, mood, ended_at, score_pct, latency_ms)
  on public.sessions to authenticated;
grant delete on public.sessions to authenticated;

grant insert (id, session_id, patient_id, phrase_id, step, support, rhythm_score, intonation_score,
  clarity_score, recording_path) on public.phrase_attempts to authenticated;
grant update (phrase_id, step, support, rhythm_score, intonation_score, clarity_score, recording_path)
  on public.phrase_attempts to authenticated;
grant delete on public.phrase_attempts to authenticated;

grant insert (patient_id, from_level, to_level, reason, changed_by) on public.level_history to authenticated;

grant insert, update, delete on public.phrase_board_items to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.therapist_links enable row level security;
alter table public.invite_codes enable row level security;
alter table public.sessions enable row level security;
alter table public.phrase_attempts enable row level security;
alter table public.level_history enable row level security;
alter table public.phrase_board_items enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_therapist_of_profile(id));

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- patients
drop policy if exists patients_select on public.patients;
create policy patients_select on public.patients for select to authenticated
  using (owner_id = (select auth.uid()) or public.is_linked_therapist(id));

drop policy if exists patients_insert_own on public.patients;
create policy patients_insert_own on public.patients for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.profiles pr where pr.id = (select auth.uid()) and pr.role = 'patient')
  );

drop policy if exists patients_update_own on public.patients;
create policy patients_update_own on public.patients for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists patients_delete_own on public.patients;
create policy patients_delete_own on public.patients for delete to authenticated
  using (owner_id = (select auth.uid()));

-- therapist_links (created only by redeem_invite_code)
drop policy if exists therapist_links_select on public.therapist_links;
create policy therapist_links_select on public.therapist_links for select to authenticated
  using (therapist_id = (select auth.uid()) or public.is_patient_owner(patient_id));

drop policy if exists therapist_links_delete_owner on public.therapist_links;
create policy therapist_links_delete_owner on public.therapist_links for delete to authenticated
  using (public.is_patient_owner(patient_id));

-- invite_codes (owner reads; writes only through RPCs)
drop policy if exists invite_codes_select_owner on public.invite_codes;
create policy invite_codes_select_owner on public.invite_codes for select to authenticated
  using (public.is_patient_owner(patient_id));

-- sessions
drop policy if exists sessions_select on public.sessions;
create policy sessions_select on public.sessions for select to authenticated
  using (public.is_patient_owner(patient_id) or public.is_linked_therapist(patient_id));

drop policy if exists sessions_insert_owner on public.sessions;
create policy sessions_insert_owner on public.sessions for insert to authenticated
  with check (public.is_patient_owner(patient_id));

drop policy if exists sessions_update_owner on public.sessions;
create policy sessions_update_owner on public.sessions for update to authenticated
  using (public.is_patient_owner(patient_id))
  with check (public.is_patient_owner(patient_id));

drop policy if exists sessions_delete_owner on public.sessions;
create policy sessions_delete_owner on public.sessions for delete to authenticated
  using (public.is_patient_owner(patient_id));

-- phrase_attempts
drop policy if exists phrase_attempts_select on public.phrase_attempts;
create policy phrase_attempts_select on public.phrase_attempts for select to authenticated
  using (public.is_patient_owner(patient_id) or public.is_linked_therapist(patient_id));

drop policy if exists phrase_attempts_insert_owner on public.phrase_attempts;
create policy phrase_attempts_insert_owner on public.phrase_attempts for insert to authenticated
  with check (public.is_patient_owner(patient_id));

drop policy if exists phrase_attempts_update_owner on public.phrase_attempts;
create policy phrase_attempts_update_owner on public.phrase_attempts for update to authenticated
  using (public.is_patient_owner(patient_id))
  with check (public.is_patient_owner(patient_id));

drop policy if exists phrase_attempts_delete_owner on public.phrase_attempts;
create policy phrase_attempts_delete_owner on public.phrase_attempts for delete to authenticated
  using (public.is_patient_owner(patient_id));

-- level_history (owner inserts automatic changes only; therapist changes go through set_patient_plan)
drop policy if exists level_history_select on public.level_history;
create policy level_history_select on public.level_history for select to authenticated
  using (public.is_patient_owner(patient_id) or public.is_linked_therapist(patient_id));

drop policy if exists level_history_insert_auto on public.level_history;
create policy level_history_insert_auto on public.level_history for insert to authenticated
  with check (
    public.is_patient_owner(patient_id)
    and reason in ('auto_up', 'auto_down')
    and (changed_by is null or changed_by = (select auth.uid()))
  );

-- phrase_board_items
drop policy if exists phrase_board_items_select on public.phrase_board_items;
create policy phrase_board_items_select on public.phrase_board_items for select to authenticated
  using (public.is_patient_owner(patient_id) or public.is_linked_therapist(patient_id));

drop policy if exists phrase_board_items_insert_owner on public.phrase_board_items;
create policy phrase_board_items_insert_owner on public.phrase_board_items for insert to authenticated
  with check (public.is_patient_owner(patient_id));

drop policy if exists phrase_board_items_update_owner on public.phrase_board_items;
create policy phrase_board_items_update_owner on public.phrase_board_items for update to authenticated
  using (public.is_patient_owner(patient_id))
  with check (public.is_patient_owner(patient_id));

drop policy if exists phrase_board_items_delete_owner on public.phrase_board_items;
create policy phrase_board_items_delete_owner on public.phrase_board_items for delete to authenticated
  using (public.is_patient_owner(patient_id));

-- ---------------------------------------------------------------------------
-- Weekly summary (runs with the caller's RLS)
-- ---------------------------------------------------------------------------

create or replace view public.v_patient_weekly_summary
with (security_invoker = true) as
select
  w.patient_id,
  w.week_start,
  pg_catalog.date_part('isoyear', w.week_start)::integer as iso_year,
  pg_catalog.date_part('week', w.week_start)::integer as iso_week,
  count(*)::integer as sessions,
  round(coalesce(sum(w.minutes), 0), 1) as total_minutes,
  round(avg(w.score_pct), 2) as avg_score_pct
from (
  select
    s.patient_id,
    pg_catalog.date_trunc('week', s.started_at at time zone 'Asia/Jakarta')::date as week_start,
    (pg_catalog.date_part('epoch', s.ended_at - s.started_at) / 60.0)::numeric as minutes,
    s.score_pct
  from public.sessions s
) w
group by w.patient_id, w.week_start;

revoke all on public.v_patient_weekly_summary from public, anon;
grant select on public.v_patient_weekly_summary to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: private "recordings" bucket. Path: {patient_id}/{session_id}/{attempt_id}.{ext}
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recordings', 'recordings', false, 5242880, array['audio/webm', 'audio/mp4'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists recordings_owner_insert on storage.objects;
create policy recordings_owner_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'recordings'
    and pg_catalog.array_length(storage.foldername(name), 1) = 2
    and exists (
      select 1 from public.patients p
      where p.owner_id = (select auth.uid()) and p.id::text = (storage.foldername(name))[1]
    )
  );

drop policy if exists recordings_owner_select on storage.objects;
create policy recordings_owner_select on storage.objects for select to authenticated
  using (
    bucket_id = 'recordings'
    and exists (
      select 1 from public.patients p
      where p.owner_id = (select auth.uid()) and p.id::text = (storage.foldername(name))[1]
    )
  );

drop policy if exists recordings_owner_delete on storage.objects;
create policy recordings_owner_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'recordings'
    and exists (
      select 1 from public.patients p
      where p.owner_id = (select auth.uid()) and p.id::text = (storage.foldername(name))[1]
    )
  );

drop policy if exists recordings_therapist_select on storage.objects;
create policy recordings_therapist_select on storage.objects for select to authenticated
  using (
    bucket_id = 'recordings'
    and exists (
      select 1 from public.therapist_links l
      where l.therapist_id = (select auth.uid()) and l.patient_id::text = (storage.foldername(name))[1]
    )
  );

commit;
