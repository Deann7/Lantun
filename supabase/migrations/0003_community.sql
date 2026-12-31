-- Lantun 0003: Komunitas (Cerita + Berbagi Ilmu).
-- Requires PostgreSQL 15+ (unique nulls not distinct, security_invoker views). Safe to re-run.
-- Run after 0001_init.sql. Does not depend on 0002_sync_ids.sql.
--
-- Rules: anyone may read PUBLISHED posts and replies; writing needs login; everything new is
-- "pending" until an admin approves it through moderate_post / moderate_reply.

begin;

-- ---------------------------------------------------------------------------
-- Enums (create type has no IF NOT EXISTS)
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                 where n.nspname = 'public' and t.typname = 'community_section') then
    create type public.community_section as enum ('cerita', 'ilmu');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                 where n.nspname = 'public' and t.typname = 'moderation_status') then
    create type public.moderation_status as enum ('pending', 'published', 'rejected', 'hidden');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                 where n.nspname = 'public' and t.typname = 'report_reason') then
    create type public.report_reason as enum (
      'spam', 'kasar', 'info_medis_menyesatkan', 'data_pribadi', 'lainnya'
    );
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admins and verified professionals
-- ---------------------------------------------------------------------------

-- Managed only through the SQL editor: no grants and no policies for clients.
create table if not exists public.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.app_admins a where a.user_id = (select auth.uid())
  );
$$;

create table if not exists public.health_professional_verifications (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  profession text not null check (char_length(btrim(profession)) between 2 and 80),
  verified_by uuid default auth.uid() references public.profiles (id) on delete set null,
  verified_at timestamptz not null default now()
);

create index if not exists hpv_verified_by_idx on public.health_professional_verifications (verified_by);

-- ---------------------------------------------------------------------------
-- Posts, replies, reports
-- ---------------------------------------------------------------------------

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid default auth.uid() references public.profiles (id) on delete cascade,
  -- Snapshot of the display alias, set by trigger (clients cannot write it).
  author_alias text not null default '' check (char_length(author_alias) <= 80),
  section public.community_section not null,
  title text not null check (char_length(btrim(title)) between 5 and 120),
  body text not null check (char_length(btrim(body)) between 20 and 4000),
  status public.moderation_status not null default 'pending',
  reject_reason text check (char_length(reject_reason) <= 300),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  constraint community_posts_author_required check (is_sample or author_id is not null)
);

create table if not exists public.community_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  author_alias text not null default '' check (char_length(author_alias) <= 80),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  status public.moderation_status not null default 'pending',
  reject_reason text check (char_length(reject_reason) <= 300),
  created_at timestamptz not null default now()
);

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  post_id uuid references public.community_posts (id) on delete cascade,
  reply_id uuid references public.community_replies (id) on delete cascade,
  reason public.report_reason not null,
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  constraint community_reports_one_target check (num_nonnulls(post_id, reply_id) = 1),
  constraint community_reports_unique unique nulls not distinct (reporter_id, post_id, reply_id)
);

create index if not exists community_posts_feed_idx
  on public.community_posts (section, published_at desc) where status = 'published';
create index if not exists community_posts_author_idx on public.community_posts (author_id, created_at desc);
create index if not exists community_posts_status_idx on public.community_posts (status, created_at);
create index if not exists community_replies_post_idx on public.community_replies (post_id, created_at);
create index if not exists community_replies_author_idx on public.community_replies (author_id, created_at desc);
create index if not exists community_replies_status_idx on public.community_replies (status, created_at);
create index if not exists community_reports_post_idx on public.community_reports (post_id);
create index if not exists community_reports_reply_idx on public.community_reports (reply_id);

-- ---------------------------------------------------------------------------
-- Triggers: alias snapshot, forced "pending", rate limits
-- ---------------------------------------------------------------------------

-- Patient alias first (never an e-mail based name); therapists may use their display name.
create or replace function public.community_alias(uid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select nullif(pg_catalog.btrim(pa.alias), '') from public.patients pa where pa.owner_id = uid limit 1),
    (select nullif(pg_catalog.btrim(pr.display_name), '')
       from public.profiles pr where pr.id = uid and pr.role = 'therapist'),
    'Anggota Lantun'
  );
$$;

create or replace function public.community_posts_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Seeds and the SQL editor run without a JWT; clients always have one.
  if (select auth.uid()) is null then
    return new;
  end if;

  if (select pg_catalog.count(*) from public.community_posts p
      where p.author_id = (select auth.uid())
        and p.created_at > pg_catalog.now() - interval '24 hours') >= 5 then
    raise exception 'Batas 5 tulisan per 24 jam sudah tercapai. Silakan coba lagi besok.'
      using errcode = 'P0001';
  end if;

  new.author_id := (select auth.uid());
  new.author_alias := public.community_alias(new.author_id);
  new.status := 'pending';
  new.reject_reason := null;
  new.published_at := null;
  new.is_sample := false;
  return new;
end;
$$;

create or replace function public.community_posts_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  if new.title is distinct from old.title or new.body is distinct from old.body then
    new.status := 'pending';
    new.published_at := null;
    new.reject_reason := null;
  end if;
  return new;
end;
$$;

create or replace function public.community_replies_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if (select auth.uid()) is null then
      return new;
    end if;
    if (select pg_catalog.count(*) from public.community_replies r
        where r.author_id = (select auth.uid())
          and r.created_at > pg_catalog.now() - interval '24 hours') >= 20 then
      raise exception 'Batas 20 balasan per 24 jam sudah tercapai. Silakan coba lagi besok.'
        using errcode = 'P0001';
    end if;
    new.author_id := (select auth.uid());
    new.author_alias := public.community_alias(new.author_id);
    new.status := 'pending';
    new.reject_reason := null;
  elsif new.body is distinct from old.body then
    new.status := 'pending';
    new.reject_reason := null;
  end if;
  return new;
end;
$$;

drop trigger if exists community_posts_before_insert on public.community_posts;
create trigger community_posts_before_insert
  before insert on public.community_posts
  for each row execute function public.community_posts_before_insert();

drop trigger if exists community_posts_before_update on public.community_posts;
create trigger community_posts_before_update
  before update on public.community_posts
  for each row execute function public.community_posts_before_update();

drop trigger if exists community_replies_before_write on public.community_replies;
create trigger community_replies_before_write
  before insert or update on public.community_replies
  for each row execute function public.community_replies_before_write();

-- ---------------------------------------------------------------------------
-- Moderation RPCs (admins only)
-- ---------------------------------------------------------------------------

create or replace function public.moderate_post(post_id uuid, action text, reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(pg_catalog.btrim(moderate_post.reason), '');
  v_found boolean;
begin
  if not public.is_app_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if action not in ('publish', 'reject', 'hide') then
    raise exception 'invalid_action' using errcode = '22023';
  end if;
  if action = 'reject' and v_reason is null then
    raise exception 'reason_required' using errcode = '22023';
  end if;

  update public.community_posts p
  set status = case moderate_post.action
        when 'publish' then 'published'::public.moderation_status
        when 'reject' then 'rejected'::public.moderation_status
        else 'hidden'::public.moderation_status end,
      published_at = case when moderate_post.action = 'publish'
        then coalesce(p.published_at, pg_catalog.now()) else p.published_at end,
      reject_reason = case when moderate_post.action = 'reject' then left(v_reason, 300) else null end
  where p.id = moderate_post.post_id
  returning true into v_found;

  if v_found is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.moderate_reply(reply_id uuid, action text, reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(pg_catalog.btrim(moderate_reply.reason), '');
  v_found boolean;
begin
  if not public.is_app_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if action not in ('publish', 'reject', 'hide') then
    raise exception 'invalid_action' using errcode = '22023';
  end if;
  if action = 'reject' and v_reason is null then
    raise exception 'reason_required' using errcode = '22023';
  end if;

  update public.community_replies r
  set status = case moderate_reply.action
        when 'publish' then 'published'::public.moderation_status
        when 'reject' then 'rejected'::public.moderation_status
        else 'hidden'::public.moderation_status end,
      reject_reason = case when moderate_reply.action = 'reject' then left(v_reason, 300) else null end
  where r.id = moderate_reply.reply_id
  returning true into v_found;

  if v_found is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges
-- ---------------------------------------------------------------------------

revoke execute on function public.community_posts_before_insert() from public, anon, authenticated;
revoke execute on function public.community_posts_before_update() from public, anon, authenticated;
revoke execute on function public.community_replies_before_write() from public, anon, authenticated;
revoke execute on function public.community_alias(uuid) from public, anon, authenticated;

-- Policies call is_app_admin() as the querying role, including anon.
revoke execute on function public.is_app_admin() from public;
grant execute on function public.is_app_admin() to anon, authenticated;

revoke execute on function public.moderate_post(uuid, text, text) from public, anon;
revoke execute on function public.moderate_reply(uuid, text, text) from public, anon;
grant execute on function public.moderate_post(uuid, text, text) to authenticated;
grant execute on function public.moderate_reply(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Table privileges (strict column grants)
-- ---------------------------------------------------------------------------

revoke all on table
  public.app_admins, public.health_professional_verifications,
  public.community_posts, public.community_replies, public.community_reports
from anon, authenticated;

-- Everyone may see who is verified (to show the badge), nothing more.
grant select (user_id) on public.health_professional_verifications to anon, authenticated;
grant insert (user_id, profession, verified_by) on public.health_professional_verifications to authenticated;
grant update (profession) on public.health_professional_verifications to authenticated;
grant delete on public.health_professional_verifications to authenticated;

-- Anonymous readers never see author ids of other users' pending work or reject reasons.
grant select (id, author_id, author_alias, section, title, body, status, is_sample,
              created_at, updated_at, published_at)
  on public.community_posts to anon;
grant select on public.community_posts to authenticated;
grant insert (section, title, body) on public.community_posts to authenticated;
grant update (title, body) on public.community_posts to authenticated;

grant select (id, post_id, author_id, author_alias, body, status, created_at)
  on public.community_replies to anon;
grant select on public.community_replies to authenticated;
grant insert (post_id, body) on public.community_replies to authenticated;
grant update (body) on public.community_replies to authenticated;

grant select on public.community_reports to authenticated;
grant insert (post_id, reply_id, reason, note) on public.community_reports to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.app_admins enable row level security;
alter table public.health_professional_verifications enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_replies enable row level security;
alter table public.community_reports enable row level security;

-- app_admins: RLS on, no policy, no grant => invisible to clients.

drop policy if exists hpv_select on public.health_professional_verifications;
create policy hpv_select on public.health_professional_verifications for select
  to anon, authenticated using (true);

drop policy if exists hpv_admin_insert on public.health_professional_verifications;
create policy hpv_admin_insert on public.health_professional_verifications for insert
  to authenticated with check (public.is_app_admin());

drop policy if exists hpv_admin_update on public.health_professional_verifications;
create policy hpv_admin_update on public.health_professional_verifications for update
  to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

drop policy if exists hpv_admin_delete on public.health_professional_verifications;
create policy hpv_admin_delete on public.health_professional_verifications for delete
  to authenticated using (public.is_app_admin());

-- posts
drop policy if exists community_posts_select on public.community_posts;
create policy community_posts_select on public.community_posts for select
  to anon, authenticated
  using (
    status = 'published'
    or author_id = (select auth.uid())
    or public.is_app_admin()
  );

drop policy if exists community_posts_insert on public.community_posts;
create policy community_posts_insert on public.community_posts for insert
  to authenticated
  with check (author_id = (select auth.uid()) and status = 'pending');

drop policy if exists community_posts_update_author on public.community_posts;
create policy community_posts_update_author on public.community_posts for update
  to authenticated
  using (author_id = (select auth.uid()) and status = 'pending')
  with check (author_id = (select auth.uid()) and status = 'pending');

-- replies
drop policy if exists community_replies_select on public.community_replies;
create policy community_replies_select on public.community_replies for select
  to anon, authenticated
  using (
    status = 'published'
    or author_id = (select auth.uid())
    or public.is_app_admin()
  );

drop policy if exists community_replies_insert on public.community_replies;
create policy community_replies_insert on public.community_replies for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and status = 'pending'
    and exists (
      select 1 from public.community_posts p where p.id = post_id and p.status = 'published'
    )
  );

drop policy if exists community_replies_update_author on public.community_replies;
create policy community_replies_update_author on public.community_replies for update
  to authenticated
  using (author_id = (select auth.uid()) and status = 'pending')
  with check (author_id = (select auth.uid()) and status = 'pending');

-- reports: insert your own, only admins read
drop policy if exists community_reports_insert on public.community_reports;
create policy community_reports_insert on public.community_reports for insert
  to authenticated with check (reporter_id = (select auth.uid()));

drop policy if exists community_reports_select_admin on public.community_reports;
create policy community_reports_select_admin on public.community_reports for select
  to authenticated using (public.is_app_admin());

-- ---------------------------------------------------------------------------
-- Public feeds (run with the caller's RLS)
-- ---------------------------------------------------------------------------

create or replace view public.community_feed
with (security_invoker = true) as
select
  p.id,
  p.section,
  p.title,
  p.body,
  p.author_alias,
  p.is_sample,
  p.published_at,
  p.created_at,
  (p.author_id is not null and exists (
    select 1 from public.health_professional_verifications v where v.user_id = p.author_id
  )) as is_verified_professional,
  (select pg_catalog.count(*)::integer
     from public.community_replies r
     where r.post_id = p.id and r.status = 'published') as reply_count
from public.community_posts p
where p.status = 'published';

create or replace view public.community_reply_feed
with (security_invoker = true) as
select
  r.id,
  r.post_id,
  r.author_alias,
  r.body,
  r.created_at,
  exists (
    select 1 from public.health_professional_verifications v where v.user_id = r.author_id
  ) as is_verified_professional
from public.community_replies r
where r.status = 'published';

revoke all on public.community_feed, public.community_reply_feed from public;
grant select on public.community_feed, public.community_reply_feed to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Fictional sample posts (flagged is_sample; the UI labels them "Contoh")
-- ---------------------------------------------------------------------------

insert into public.community_posts
  (id, author_id, author_alias, section, title, body, status, is_sample, published_at)
values
  ('a0000000-0000-4000-8000-000000000001', null, 'Keluarga contoh', 'cerita',
   'Satu kata setiap pagi',
   'Setiap pagi kami duduk di teras dan mencoba satu kata saja. Hari ini katanya "minum". Tidak sempurna, tetapi kami tersenyum bersama. Pelan-pelan, kami belajar bahwa usaha kecil setiap hari itu berarti.',
   'published', true, now() - interval '6 days'),
  ('a0000000-0000-4000-8000-000000000002', null, 'Anggota contoh', 'cerita',
   'Menyanyi bersama Kiki',
   'Awalnya saya malu bernyanyi. Lalu saya mencoba mengetuk setiap suku kata sambil mendengarkan Kiki. Ternyata menyenangkan. Kami sekeluarga jadi punya kebiasaan baru sebelum makan malam.',
   'published', true, now() - interval '4 days'),
  ('a0000000-0000-4000-8000-000000000003', null, 'Keluarga contoh', 'cerita',
   'Hari yang berat, tetapi kami tetap mencoba',
   'Ada hari ketika Bapak merasa lelah dan tidak mau berlatih. Kami memilih istirahat dulu. Besoknya kami mulai lagi dari satu frasa pendek. Tidak apa-apa melangkah pelan.',
   'published', true, now() - interval '2 days'),
  ('a0000000-0000-4000-8000-000000000004', null, 'Keluarga contoh', 'ilmu',
   'Memberi waktu untuk menjawab',
   'Dalam keluarga kami, kami mencoba tidak memotong saat Ibu sedang mencari kata. Kami menunggu dengan sabar dan tersenyum. Ini pengalaman kami saja, setiap keluarga bisa berbeda.',
   'published', true, now() - interval '5 days'),
  ('a0000000-0000-4000-8000-000000000005', null, 'Anggota contoh', 'ilmu',
   'Mengurangi suara bising saat mengobrol',
   'Kami mematikan televisi saat berbicara dengan Bapak supaya suasana lebih tenang. Kami juga duduk berhadapan agar saling melihat wajah. Ini kebiasaan keluarga kami, bukan anjuran resmi.',
   'published', true, now() - interval '3 days'),
  ('a0000000-0000-4000-8000-000000000006', null, 'Keluarga contoh', 'ilmu',
   'Papan frasa di dekat tempat tidur',
   'Kami menaruh daftar frasa sehari-hari di dekat tempat tidur. Ibu bisa menunjuk atau membunyikan frasa yang dibutuhkan. Cara ini cocok untuk kami, mungkin belum cocok untuk semua orang.',
   'published', true, now() - interval '1 day')
on conflict (id) do nothing;

commit;
