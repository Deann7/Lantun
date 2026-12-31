-- Lantun 0004: rehabilitation journey, reference audio, therapist feedback, recording consent.
-- Requires PostgreSQL 15+. Safe to re-run. Run after 0001_init.sql and 0003_community.sql
-- (it uses is_app_admin() from 0003). Non-destructive: only adds tables, columns, policies.
--
-- Reference audio (Kiki's voice, spoken or sung) is stored in a public bucket and described in
-- public.reference_audio. Audio made by an AI service MUST record who made it (source = 'ai'
-- needs provider, voice and generated_at), so the origin of every clip stays traceable.

begin;

-- ---------------------------------------------------------------------------
-- Journey: link sessions to quests, therapist-controlled unlock, acoustic metrics, consent
-- ---------------------------------------------------------------------------

alter table public.sessions
  add column if not exists quest_id text check (char_length(quest_id) <= 100),
  add column if not exists journey_day smallint check (journey_day between 1 and 365);

alter table public.patients
  add column if not exists journey_unlocked_day smallint not null default 0
    check (journey_unlocked_day between 0 and 365),
  add column if not exists recording_consent_at timestamptz;

-- Experimental, locally computed acoustic measures of an attempt (see the speech assessment
-- specification). Never a clinical score.
alter table public.phrase_attempts
  add column if not exists acoustic jsonb
    check (acoustic is null or (pg_catalog.jsonb_typeof(acoustic) = 'object' and pg_catalog.length(acoustic::text) <= 2000));

create table if not exists public.quest_progress (
  patient_id uuid not null references public.patients (id) on delete cascade,
  quest_id text not null check (char_length(quest_id) between 1 and 100),
  session_id uuid,
  completed_at timestamptz not null,
  attempts smallint not null check (attempts >= 0),
  score_pct numeric(5, 2) check (score_pct between 0 and 100),
  primary key (patient_id, quest_id),
  constraint quest_progress_session_fkey foreign key (session_id, patient_id)
    references public.sessions (id, patient_id) on delete set null (session_id)
);

create index if not exists quest_progress_session_idx on public.quest_progress (session_id, patient_id);

create table if not exists public.therapist_feedback (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  therapist_id uuid not null references public.profiles (id) on delete cascade,
  attempt_id uuid,
  quest_id text check (char_length(quest_id) <= 100),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  recommended_quest_ids text[] not null default '{}'
    check (pg_catalog.cardinality(recommended_quest_ids) <= 20),
  created_at timestamptz not null default now(),
  constraint therapist_feedback_attempt_fkey foreign key (attempt_id, patient_id)
    references public.phrase_attempts (id, patient_id) on delete set null (attempt_id)
);

create index if not exists therapist_feedback_patient_idx on public.therapist_feedback (patient_id, created_at desc);
create index if not exists therapist_feedback_therapist_idx on public.therapist_feedback (therapist_id);
create index if not exists therapist_feedback_attempt_idx on public.therapist_feedback (attempt_id, patient_id);

-- ---------------------------------------------------------------------------
-- Reference audio and articulation media
-- ---------------------------------------------------------------------------

create table if not exists public.reference_audio (
  id uuid primary key default gen_random_uuid(),
  -- Exact spoken text, or the syllable (lower case) for syllable_low / syllable_high clips.
  content_key text not null check (char_length(btrim(content_key)) between 1 and 200),
  kind text not null check (kind in ('speak', 'sing', 'rhythm', 'prompt', 'syllable_low', 'syllable_high')),
  language text not null default 'id-ID' check (language ~ '^[a-z]{2}-[A-Z]{2}$'),
  -- Path inside the "reference-audio" bucket.
  storage_path text not null check (storage_path ~ '^[a-z0-9][a-z0-9._/-]*\.(mp3|wav|webm|m4a|ogg)$'),
  mime_type text not null check (mime_type in ('audio/mpeg', 'audio/wav', 'audio/webm', 'audio/mp4', 'audio/ogg')),
  duration_ms integer check (duration_ms >= 0),
  source text not null check (source in ('human', 'ai')),
  provider text check (char_length(provider) <= 60),
  voice text check (char_length(voice) <= 100),
  generation_settings jsonb not null default '{}'::jsonb check (pg_catalog.jsonb_typeof(generation_settings) = 'object'),
  generated_at timestamptz,
  content_sha256 text check (content_sha256 ~ '^[0-9a-f]{64}$'),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  review_status text not null default 'unreviewed' check (review_status in ('unreviewed', 'approved', 'rejected')),
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reference_audio_unique unique (content_key, kind, language, version),
  -- AI audio must say which service and voice made it, and when.
  constraint reference_audio_ai_provenance check (
    source <> 'ai' or (provider is not null and voice is not null and generated_at is not null)
  )
);

create index if not exists reference_audio_published_idx
  on public.reference_audio (language, kind) where status = 'published';

create table if not exists public.articulation_media (
  id uuid primary key default gen_random_uuid(),
  -- Phrase id or syllable the media demonstrates.
  content_key text not null check (char_length(btrim(content_key)) between 1 and 200),
  media_type text not null check (media_type in ('video', 'image')),
  -- Path inside the "content-media" bucket.
  storage_path text not null check (storage_path ~ '^[a-z0-9][a-z0-9._/-]*\.(mp4|webm|png|jpg|jpeg|webp)$'),
  alt_text text not null check (char_length(btrim(alt_text)) between 3 and 300),
  caption_text text check (char_length(caption_text) <= 500),
  duration_ms integer check (duration_ms >= 0),
  source text not null check (source in ('human', 'ai')),
  provider text check (char_length(provider) <= 60),
  generated_at timestamptz,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  review_status text not null default 'unreviewed' check (review_status in ('unreviewed', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint articulation_media_ai_provenance check (
    source <> 'ai' or (provider is not null and generated_at is not null)
  )
);

create index if not exists articulation_media_key_idx
  on public.articulation_media (content_key) where status = 'published';

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists reference_audio_touch on public.reference_audio;
create trigger reference_audio_touch before update on public.reference_audio
  for each row execute function public.touch_updated_at();

drop trigger if exists articulation_media_touch on public.articulation_media;
create trigger articulation_media_touch before update on public.articulation_media
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- RPCs (therapist writes go through the database, never directly to tables)
-- ---------------------------------------------------------------------------

create or replace function public.add_therapist_feedback(
  pid uuid,
  body text,
  attempt_id uuid default null,
  quest_id text default null,
  recommended text[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_linked_therapist(pid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if body is null or pg_catalog.char_length(pg_catalog.btrim(body)) not between 1 and 1000 then
    raise exception 'invalid_feedback' using errcode = '22023';
  end if;
  if add_therapist_feedback.attempt_id is not null and not exists (
    select 1 from public.phrase_attempts a
    where a.id = add_therapist_feedback.attempt_id and a.patient_id = pid
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  insert into public.therapist_feedback (patient_id, therapist_id, attempt_id, quest_id, body, recommended_quest_ids)
  values (
    pid, v_uid, add_therapist_feedback.attempt_id, nullif(pg_catalog.btrim(add_therapist_feedback.quest_id), ''),
    pg_catalog.btrim(body), coalesce(add_therapist_feedback.recommended, '{}')
  )
  returning id into v_id;
  return v_id;
end;
$$;

-- A therapist can open journey days for a patient (progression requirements stay adjustable).
create or replace function public.set_journey_unlock(pid uuid, day integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_linked_therapist(pid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if day is null or day not between 0 and 365 then
    raise exception 'invalid_day' using errcode = '22023';
  end if;
  update public.patients p set journey_unlocked_day = set_journey_unlock.day where p.id = pid;
end;
$$;

-- The patient (owner) records or withdraws consent for storing recordings on the server.
create or replace function public.set_recording_consent(pid uuid, granted boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_patient_owner(pid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.patients p
  set recording_consent_at = case when set_recording_consent.granted then pg_catalog.now() else null end
  where p.id = pid;
end;
$$;

revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.add_therapist_feedback(uuid, text, uuid, text, text[]) from public, anon;
revoke execute on function public.set_journey_unlock(uuid, integer) from public, anon;
revoke execute on function public.set_recording_consent(uuid, boolean) from public, anon;
grant execute on function public.add_therapist_feedback(uuid, text, uuid, text, text[]) to authenticated;
grant execute on function public.set_journey_unlock(uuid, integer) to authenticated;
grant execute on function public.set_recording_consent(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

grant insert (quest_id, journey_day) on public.sessions to authenticated;
grant update (quest_id, journey_day) on public.sessions to authenticated;
grant insert (acoustic) on public.phrase_attempts to authenticated;
grant update (acoustic) on public.phrase_attempts to authenticated;

revoke all on table
  public.quest_progress, public.therapist_feedback, public.reference_audio, public.articulation_media
from anon, authenticated;

grant select on public.quest_progress to authenticated;
grant insert (patient_id, quest_id, session_id, completed_at, attempts, score_pct)
  on public.quest_progress to authenticated;
grant update (session_id, completed_at, attempts, score_pct) on public.quest_progress to authenticated;
grant delete on public.quest_progress to authenticated;

grant select on public.therapist_feedback to authenticated;

grant select on public.reference_audio, public.articulation_media to anon, authenticated;
grant insert, update, delete on public.reference_audio, public.articulation_media to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.quest_progress enable row level security;
alter table public.therapist_feedback enable row level security;
alter table public.reference_audio enable row level security;
alter table public.articulation_media enable row level security;

drop policy if exists quest_progress_select on public.quest_progress;
create policy quest_progress_select on public.quest_progress for select to authenticated
  using (public.is_patient_owner(patient_id) or public.is_linked_therapist(patient_id));

drop policy if exists quest_progress_insert_owner on public.quest_progress;
create policy quest_progress_insert_owner on public.quest_progress for insert to authenticated
  with check (public.is_patient_owner(patient_id));

drop policy if exists quest_progress_update_owner on public.quest_progress;
create policy quest_progress_update_owner on public.quest_progress for update to authenticated
  using (public.is_patient_owner(patient_id))
  with check (public.is_patient_owner(patient_id));

drop policy if exists quest_progress_delete_owner on public.quest_progress;
create policy quest_progress_delete_owner on public.quest_progress for delete to authenticated
  using (public.is_patient_owner(patient_id));

-- Feedback is read by the patient's owner and linked therapists; writes only through the RPC.
drop policy if exists therapist_feedback_select on public.therapist_feedback;
create policy therapist_feedback_select on public.therapist_feedback for select to authenticated
  using (public.is_patient_owner(patient_id) or public.is_linked_therapist(patient_id));

-- Reference audio and articulation media: everyone reads published items; admins manage all.
drop policy if exists reference_audio_select on public.reference_audio;
create policy reference_audio_select on public.reference_audio for select to anon, authenticated
  using (status = 'published' or public.is_app_admin());

drop policy if exists reference_audio_admin_insert on public.reference_audio;
create policy reference_audio_admin_insert on public.reference_audio for insert to authenticated
  with check (public.is_app_admin());

drop policy if exists reference_audio_admin_update on public.reference_audio;
create policy reference_audio_admin_update on public.reference_audio for update to authenticated
  using (public.is_app_admin()) with check (public.is_app_admin());

drop policy if exists reference_audio_admin_delete on public.reference_audio;
create policy reference_audio_admin_delete on public.reference_audio for delete to authenticated
  using (public.is_app_admin());

drop policy if exists articulation_media_select on public.articulation_media;
create policy articulation_media_select on public.articulation_media for select to anon, authenticated
  using (status = 'published' or public.is_app_admin());

drop policy if exists articulation_media_admin_insert on public.articulation_media;
create policy articulation_media_admin_insert on public.articulation_media for insert to authenticated
  with check (public.is_app_admin());

drop policy if exists articulation_media_admin_update on public.articulation_media;
create policy articulation_media_admin_update on public.articulation_media for update to authenticated
  using (public.is_app_admin()) with check (public.is_app_admin());

drop policy if exists articulation_media_admin_delete on public.articulation_media;
create policy articulation_media_admin_delete on public.articulation_media for delete to authenticated
  using (public.is_app_admin());

-- ---------------------------------------------------------------------------
-- Storage: public read, admin write.
--   reference-audio : Kiki's voice clips (human or AI, described in public.reference_audio)
--   content-media   : article images, videos and articulation media
-- Patient recordings stay in the private "recordings" bucket (0001).
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('reference-audio', 'reference-audio', true, 2097152,
   array['audio/mpeg', 'audio/wav', 'audio/webm', 'audio/mp4', 'audio/ogg']),
  ('content-media', 'content-media', true, 52428800,
   array['image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/webm'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists reference_audio_objects_admin_insert on storage.objects;
create policy reference_audio_objects_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('reference-audio', 'content-media') and public.is_app_admin());

drop policy if exists reference_audio_objects_admin_update on storage.objects;
create policy reference_audio_objects_admin_update on storage.objects for update to authenticated
  using (bucket_id in ('reference-audio', 'content-media') and public.is_app_admin())
  with check (bucket_id in ('reference-audio', 'content-media') and public.is_app_admin());

drop policy if exists reference_audio_objects_admin_delete on storage.objects;
create policy reference_audio_objects_admin_delete on storage.objects for delete to authenticated
  using (bucket_id in ('reference-audio', 'content-media') and public.is_app_admin());

commit;
