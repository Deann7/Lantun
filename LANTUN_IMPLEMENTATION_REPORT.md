# LANTUN — Laporan Implementasi

Rencana: [LANTUN_IMPLEMENTATION_PLAN.md](./LANTUN_IMPLEMENTATION_PLAN.md) · Spesifikasi penilaian: [LANTUN_SPEECH_ASSESSMENT_SPECIFICATION.md](./LANTUN_SPEECH_ASSESSMENT_SPECIFICATION.md) · Database: [supabase/README.md](./supabase/README.md)

> Phase 1–7 sudah dikerjakan di kode. **Migrasi 0004 dan 0005 belum dijalankan di Supabase asli** (tidak ada kredensial database di sini); keduanya hanya divalidasi pada PostgreSQL lokal (PGlite). Isi program latihan dan konten Pustaka adalah **contoh yang belum ditinjau tenaga kesehatan**, dan UI menampilkan catatan itu.

## 1. Fitur per fase

| Fase | Fitur               | Keterangan                                                                                                                                                                                                                                                                    |
| ---- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Perjalanan hari     | `src/content/program.json` (5 hari × 3 level, 42 misi, divalidasi zod). Status hari `locked/available/in_progress/completed/review`; hari berikut terbuka setelah misi selesai, dan pendamping bisa membuka manual. Kemajuan ditentukan oleh penyelesaian misi, bukan skor AI |
| 2    | Rekaman dan akustik | Pratinjau, putar ulang, dan ulangi rekaman sebelum skor disimpan. Metrik akustik lokal (durasi, jeda, jumlah suku kata terdeteksi, keselesaian) **berlabel eksperimental**; tidak menilai ketepatan pengucapan                                                                |
| 3    | Pemantauan terapis  | Ringkasan perjalanan per pasien, umpan balik terapis (tampil di Beranda pasien), pembukaan hari lewat RPC (hanya menaikkan), perbandingan rekaman                                                                                                                             |
| 4    | Media latihan       | Kecepatan latihan (0,5×/0,75×/1×) lewat `scaledBpm`; panel artikulasi yang membaca `articulation_media` dari database (**tersembunyi bila belum ada media**); suara Kiki dan panduan bisa dimuat dari database dengan cache                                                   |
| 5    | Pengingat           | Pengingat istirahat berdasarkan aktivitas (default 10 menit, dapat diatur), tanpa suara mengejutkan                                                                                                                                                                           |
| 6    | Pustaka Komunitas   | Tab Pustaka (default) berisi artikel/tips/video/panduan/sumber dengan pencarian, kategori, baca-nyaring, status tinjauan klinis; halaman admin `/admin/konten` dan unggah sampul                                                                                              |
| 7    | Navigasi dan UI     | Menu samping bisa diciutkan menjadi ikon (ingatan di perangkat), panel info Beranda bisa dilipat                                                                                                                                                                              |
| DB   | Audio dan provenans | Lihat bagian 5                                                                                                                                                                                                                                                                |

## 2. Perbaikan inti (di luar brief)

Sinkron tunggal, review bertahap, sesi menggantung ditutup otomatis, gagal simpan tidak membuat sesi macet, pengaman level untuk sesi singkat, suara Azure (`id-ID-GadisNeural`, terverifikasi STT), CD ke Azure App Service.

## 3. Belum diimplementasikan / sengaja ditunda

- Penilaian ketepatan suku kata/kata (Azure Pronunciation Assessment untuk id-ID mengembalikan skor kosong → dianggap tidak didukung).
- Azure STT pada rekaman pasien: **tidak dibuat** karena memerlukan persetujuan eksplisit dan kebijakan data.
- Media artikulasi (gambar/video gerak mulut) dan lagu budaya: belum ada aset.
- Rekaman suara manusia untuk Level A (panduan di `AUDIO_RECORDING_GUIDE.md`).
- Digitalisasi TADIR (butuh lisensi): terapis memasukkan skor subtes secara manual.

## 4. Berkas utama

**Domain:** `acoustics.ts`, `journey.ts`, `levels.ts` (+ tes). **Data:** `sync.ts`, `supabase-gateway.ts`, `dexie-store.ts` (v4), `reference-audio.ts`, `maintenance.ts`. **Fitur:** `training/components/{journey-card,recording-preview,acoustic-summary,articulation-panel,remote-voice-loader,feedback-card}.tsx`, `therapist/components/{journey-overview,feedback-panel,recording-compare}.tsx`, `community/{lib/library.ts,components/{library-screen,content-detail,content-admin,cover-upload}.tsx}`, `settings/lib/reminder.ts`, `layout/{nav-collapse,patient-bottom-nav}.tsx`. **Rute baru:** `/komunitas/baca/[slug]`, `/admin/konten`. **Skrip:** `scripts/upload-reference-audio.py`, `scripts/generate-azure-voice.py`.

## 5. Migrasi database

| Berkas                   | Isi                                                                                                                                                                                                                                                                                                               |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0004_journey_audio.sql` | Kolom perjalanan pada `sessions`/`patients`, `phrase_attempts.acoustic`; tabel `quest_progress`, `therapist_feedback`, `reference_audio`, `articulation_media`; RPC `add_therapist_feedback`, `set_journey_unlock`, `set_recording_consent`; bucket publik `reference-audio`, `content-media` (tulis hanya admin) |
| `0005_content.sql`       | `content_categories` (9), `community_content`, RLS (anon hanya membaca yang terbit), 3 konten awal berstatus "belum ditinjau"                                                                                                                                                                                     |

**Audio AI:** baris `reference_audio` dengan `source = 'ai'` wajib mengisi `provider`, `voice`, dan `generated_at`; klip suara manusia ditandai terpisah. `scripts/upload-reference-audio.py` mengunggah 178 klip di `public/voice` dengan provenans itu (`--dry-run` sudah dicoba).

**Rekaman pasien:** diunggah hanya setelah pemilik memberi persetujuan (`recording_consent_at`), dapat dihapus dari Pengaturan. Kebijakan retensi belum ditetapkan.

**Kompatibilitas:** gateway sinkron kembali ke bentuk lama bila tabel/kolom baru belum ada, sehingga situs yang sudah berjalan tidak rusak sebelum migrasi dijalankan.

## 6. Integrasi API

Azure Speech F0 (sintesis dan verifikasi STT, hanya saat pembuatan klip, bukan saat runtime). Azure App Service F1 + GitHub Actions.

## 7. Hasil pengujian

| Pemeriksaan                            | Hasil                                                                                                                            |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| ESLint, TypeScript                     | Lulus                                                                                                                            |
| Unit test (Vitest)                     | 161 lulus                                                                                                                        |
| Build produksi                         | Lulus                                                                                                                            |
| E2E Playwright (Pixel 7)               | 16 lulus, 1 dilewati (tes suara khusus bukan-Pixel); tes baru: Pustaka, artikel, ciutkan menu, jalur offline, axe pada rute baru |
| Migrasi SQL                            | 0001–0005 dijalankan dua kali pada PGlite + 36 pemeriksaan perilaku lulus                                                        |
| Migrasi pada Supabase asli             | **Belum dijalankan**                                                                                                             |
| E2E Mobile Safari, uji perangkat nyata | **Tidak dilakukan**                                                                                                              |

## 8. Keterbatasan

- Urutan misi, ambang, dan konten Pustaka adalah contoh, bukan protokol klinis; semuanya perlu peninjau klinis.
- Metrik akustik belum divalidasi terhadap penilaian klinis; suku kata yang disambung bisa terhitung kurang.
- Hari berjalan per misi, bukan per tanggal kalender.
- Status hak cipta lagu lama belum diverifikasi hukum.
- Layanan F1 Azure: cold start dan kuota 60 menit CPU/hari.

## 9. Konfigurasi manual

1. Jalankan `0004` dan `0005` di Supabase SQL Editor, lalu periksa dengan kueri di `supabase/README.md`.
2. Masukkan akun Anda ke `app_admins` (dibutuhkan untuk konten, unggah media, dan klip suara).
3. Jalankan `scripts/upload-reference-audio.py` dengan `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` (jangan di-commit).
4. Tambahkan domain situs ke Supabase → Authentication → URL Configuration.
5. Sediakan media artikulasi, peninjau klinis, dan putuskan kebijakan retensi rekaman.
