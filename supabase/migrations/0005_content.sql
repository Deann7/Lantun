-- Lantun 0005: educational library for Komunitas (articles, tips, videos, guides, sources).
-- Requires PostgreSQL 15+. Safe to re-run. Run after 0003_community.sql and 0004_journey_audio.sql
-- (it uses is_app_admin()). Non-destructive.
--
-- Everyone may read PUBLISHED content; only admins write. Health content carries a clinical
-- review status so the app can show "not yet reviewed by a health professional".

begin;

create table if not exists public.content_categories (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  label text not null check (char_length(btrim(label)) between 2 and 80),
  sort_order integer not null default 0
);

create table if not exists public.community_content (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  content_type text not null check (content_type in ('artikel', 'tips', 'video', 'panduan', 'sumber')),
  category_slug text not null references public.content_categories (slug) on update cascade,
  title text not null check (char_length(btrim(title)) between 5 and 140),
  summary text not null check (char_length(btrim(summary)) between 10 and 300),
  -- Paragraphs separated by a blank line; no fixed length limit beyond a sanity cap.
  body text not null default '' check (char_length(body) <= 60000),
  cover_image_url text check (cover_image_url ~ '^https://'),
  cover_image_alt text check (char_length(cover_image_alt) <= 200),
  image_credit text check (char_length(image_credit) <= 200),
  video_url text check (video_url ~ '^https://'),
  video_provider text check (video_provider in ('youtube', 'vimeo', 'file', 'other')),
  transcript text check (char_length(transcript) <= 20000),
  source_name text check (char_length(source_name) <= 120),
  source_url text check (source_url ~ '^https://'),
  author_name text check (char_length(author_name) <= 120),
  keywords text[] not null default '{}' check (pg_catalog.cardinality(keywords) <= 20),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  clinical_review_status text not null default 'unreviewed'
    check (clinical_review_status in ('unreviewed', 'in_review', 'approved')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A cover image always needs alternative text; a video needs its link.
  constraint community_content_cover_alt check (cover_image_url is null or char_length(btrim(coalesce(cover_image_alt, ''))) >= 3),
  constraint community_content_video_url check (content_type <> 'video' or video_url is not null),
  constraint community_content_source check (content_type <> 'sumber' or (source_name is not null and source_url is not null))
);

create index if not exists community_content_feed_idx
  on public.community_content (published_at desc) where status = 'published';
create index if not exists community_content_category_idx on public.community_content (category_slug);

create or replace function public.community_content_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  if new.status = 'published' and new.published_at is null then
    new.published_at := pg_catalog.now();
  end if;
  return new;
end;
$$;

drop trigger if exists community_content_write on public.community_content;
create trigger community_content_write before insert or update on public.community_content
  for each row execute function public.community_content_before_write();

revoke execute on function public.community_content_before_write() from public, anon, authenticated;

revoke all on table public.content_categories, public.community_content from anon, authenticated;
grant select on public.content_categories, public.community_content to anon, authenticated;
grant insert, update, delete on public.content_categories, public.community_content to authenticated;

alter table public.content_categories enable row level security;
alter table public.community_content enable row level security;

drop policy if exists content_categories_select on public.content_categories;
create policy content_categories_select on public.content_categories for select to anon, authenticated
  using (true);

drop policy if exists content_categories_admin_insert on public.content_categories;
create policy content_categories_admin_insert on public.content_categories for insert to authenticated
  with check (public.is_app_admin());
drop policy if exists content_categories_admin_update on public.content_categories;
create policy content_categories_admin_update on public.content_categories for update to authenticated
  using (public.is_app_admin()) with check (public.is_app_admin());
drop policy if exists content_categories_admin_delete on public.content_categories;
create policy content_categories_admin_delete on public.content_categories for delete to authenticated
  using (public.is_app_admin());

drop policy if exists community_content_select on public.community_content;
create policy community_content_select on public.community_content for select to anon, authenticated
  using (status = 'published' or public.is_app_admin());

drop policy if exists community_content_admin_insert on public.community_content;
create policy community_content_admin_insert on public.community_content for insert to authenticated
  with check (public.is_app_admin());
drop policy if exists community_content_admin_update on public.community_content;
create policy community_content_admin_update on public.community_content for update to authenticated
  using (public.is_app_admin()) with check (public.is_app_admin());
drop policy if exists community_content_admin_delete on public.community_content;
create policy community_content_admin_delete on public.community_content for delete to authenticated
  using (public.is_app_admin());

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------

insert into public.content_categories (slug, label, sort_order) values
  ('rehabilitasi-pascastroke', 'Rehabilitasi Pascastroke', 10),
  ('latihan-bicara', 'Latihan Bicara', 20),
  ('latihan-di-rumah', 'Latihan di Rumah', 30),
  ('panduan-pendamping', 'Panduan Pendamping Pasien', 40),
  ('edukasi-kesehatan', 'Edukasi Kesehatan', 50),
  ('terapi-musik', 'Terapi Musik', 60),
  ('video-demonstrasi', 'Video Demonstrasi', 70),
  ('tips-rehabilitasi', 'Tips Rehabilitasi', 80),
  ('informasi-keluarga', 'Informasi untuk Keluarga', 90)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Starter content. Nothing here is medical advice: one verified external source
-- (read and summarised, link only) and short guides about using Lantun itself.
-- All are "unreviewed" until a health professional approves them.
-- ---------------------------------------------------------------------------

insert into public.community_content
  (slug, content_type, category_slug, title, summary, body, source_name, source_url, author_name,
   keywords, status, clinical_review_status, published_at)
values
  ('nhs-mengenal-afasia', 'sumber', 'edukasi-kesehatan',
   'Mengenal afasia (NHS, Inggris)',
   'Penjelasan singkat dari layanan kesehatan Inggris tentang afasia: gejala, penyebab, dan terapi wicara.',
   E'Halaman ini menjelaskan bahwa afasia membuat seseorang sulit berkomunikasi: berbicara, memahami orang lain, membaca, dan menulis. Penyebab tersering adalah stroke.\n\nTerapi afasia dilakukan oleh terapis wicara dan bahasa, dan biasanya melibatkan keluarga atau orang terdekat. Latihannya dapat berupa mencocokkan kata dengan gambar, mengulang kata, serta belajar cara berkomunikasi tanpa kata seperti menggambar, gerakan tangan, dan ekspresi wajah.\n\nBaca halaman aslinya untuk informasi lengkap. Ringkasan ini ditulis ulang oleh tim Lantun dan belum ditinjau tenaga kesehatan.',
   'NHS (National Health Service, Inggris)', 'https://www.nhs.uk/conditions/aphasia/', 'Tim Lantun',
   array['afasia', 'stroke', 'terapi wicara'], 'published', 'unreviewed', now()),
  ('cara-berlatih-di-lantun', 'panduan', 'latihan-di-rumah',
   'Cara berlatih di Lantun, langkah demi langkah',
   'Panduan singkat untuk pendamping tentang lima langkah latihan dan cara membantu tanpa terburu-buru.',
   E'Setiap frasa dilatih dalam lima langkah: melihat dan mendengar, bernyanyi atau berucap bersama, suara pemandu memudar, mengulang sendiri, lalu memakai frasa untuk menjawab pertanyaan.\n\nDuduklah berdampingan, pastikan pasien nyaman, dan beri waktu. Tidak ada batas waktu dan tidak ada jawaban yang salah. Puji usahanya, bukan hasilnya.\n\nBila pasien tampak lelah, pilih sesi yang lebih singkat. Bila muncul gejala baru atau yang memburuk, hentikan latihan dan segera cari pertolongan medis.\n\nLantun melengkapi, tidak menggantikan, terapi dari tenaga kesehatan.',
   null, null, 'Tim Lantun',
   array['panduan', 'pendamping', 'latihan'], 'published', 'unreviewed', now()),
  ('memberi-waktu-untuk-menjawab', 'tips', 'tips-rehabilitasi',
   'Memberi waktu untuk menjawab',
   'Menunggu dengan sabar saat pasien mencari kata adalah bantuan sederhana yang bisa dilakukan keluarga.',
   E'Saat pasien mencari kata, tahan dorongan untuk menyela atau menebak. Tersenyum dan menunggu memberi ruang untuk mencoba.\n\nKurangi suara bising seperti televisi, dan duduk berhadapan agar saling melihat wajah.\n\nIni tips umum dari tim Lantun dan belum ditinjau tenaga kesehatan. Setiap pasien berbeda, tanyakan kepada terapis Anda.',
   null, null, 'Tim Lantun',
   array['tips', 'komunikasi', 'keluarga'], 'published', 'unreviewed', now())
on conflict (slug) do nothing;

commit;
