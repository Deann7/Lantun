# LANTUN — Laporan Implementasi

Tanggal: 2026-12-31 · Rencana: [LANTUN_IMPLEMENTATION_PLAN.md](./LANTUN_IMPLEMENTATION_PLAN.md) · Spesifikasi penilaian: [LANTUN_SPEECH_ASSESSMENT_SPECIFICATION.md](./LANTUN_SPEECH_ASSESSMENT_SPECIFICATION.md)

> Ini baru **Phase 1**. Fase 2–7 belum dikerjakan. Isi program latihan adalah **konfigurasi contoh yang belum ditinjau terapis**, dan aplikasi menampilkan catatan itu di layar.

## 1. Fitur yang diimplementasikan (Phase 1)

| Fitur | Keterangan |
|---|---|
| Perjalanan hari | Program disimpan sebagai data (`src/content/program.json`), bukan di komponen. Jumlah hari **tidak dibatasi**; saat ini 5 hari × 3 level, 42 misi |
| Misi | Tiap misi punya id, hari, judul, deskripsi, jenis (lagu/irama), level, kompetensi, teks acuan, durasi, minimal percobaan. Divalidasi zod beserta pemeriksaan silang (frasa/lagu ada, level cocok, id unik, hari berurutan) |
| Status hari | `locked`, `available`, `in_progress`, `completed`, `review` |
| Buka kunci | Hari berikut terbuka saat semua misi hari sebelumnya selesai. **Tidak ada blokir permanen**: pendamping bisa membuka hari secara manual. Skor rendah hanya menampilkan saran mengulang |
| Progres persisten | Tabel Dexie `questProgress` (versi 3), bertahan setelah refresh. Misi selesai bila sesi berakhir dengan percobaan ≥ minimum |
| Beranda | Kartu "Perjalanan latihan": hari aktif, daftar misi, tombol Mulai/Lanjutkan. Rekomendasi lagu tetap ada di bawahnya |
| Aksesibilitas | Target ≥56 px, `aria-pressed`, label status pada tombol hari, `aria-live` untuk progres, dua bahasa (ID/EN) |

Kemajuan **tidak** ditentukan oleh skor AI; hanya oleh penyelesaian misi.

## 2. Diimplementasikan sebagian
- **Personalisasi**: program mengikuti level A/B/C yang sudah ada. Belum ada profil klinis, tuas kompleksitas fonetik, atau pengaturan jumlah pengulangan per pasien.
- **Rekaman**: sudah ada rekaman dan penyimpanan; pratinjau, putar ulang, dan ulangi sebelum menyimpan belum ada.
- **Perbaikan inti sebelumnya** (di luar brief): sinkron tunggal, review bertahap, sesi menggantung ditutup otomatis, gagal simpan tidak membuat sesi macet, pengaman level untuk sesi singkat, audio Azure.

## 3. Belum diimplementasikan
Penilaian ucapan tambahan (Phase 2), pemantauan terapis per misi (Phase 3), kecepatan putar 0,5×/0,75×, lagu budaya, panduan visual gerak mulut (Phase 4), pengingat istirahat (Phase 5), redesain Komunitas dan konten edukasi (Phase 6), navigasi yang bisa diciutkan (Phase 7).

## 4. Berkas
**Baru:** `src/content/program.json`, `src/core/domain/journey.ts` (+ `journey.test.ts`), `src/features/training/components/journey-card.tsx`, `LANTUN_IMPLEMENTATION_PLAN.md`, `LANTUN_SPEECH_ASSESSMENT_SPECIFICATION.md`, `LANTUN_IMPLEMENTATION_REPORT.md`.
**Diubah:** `src/content/{index.ts,schemas.ts}`, `src/core/data/{types,repositories,dexie-store,index}.ts` (+ tes), `src/core/domain/index.ts`, `src/features/training/{hooks/use-training-session.ts, components/{home-screen,training-screen,session-summary}.tsx}`, halaman `train/[songId]` dan `rhythm/[phraseId]` (menerima `?quest=`), `src/i18n/messages/{id,en}.json`, `e2e/training.spec.ts`. Beberapa file inti lain hanya dirapikan formatnya oleh Prettier.

## 5. Migrasi database
**Tidak ada.** Seluruh Phase 1 berjalan di perangkat (Dexie v3, penambahan tabel saja, tidak merusak data lama). `questId` pada sesi dan `journeyUnlockedDay` pada profil hanya tersimpan lokal; sinkronisasi ke server menunggu migrasi `0004+` yang butuh persetujuan.

## 6. Integrasi API
Tidak ada integrasi baru pada Phase 1. (Sebelumnya: Azure Speech F0 untuk klip suara; Azure App Service + GitHub Actions untuk deploy.)

## 7. Hasil pengujian
| Pemeriksaan | Hasil |
|---|---|
| ESLint | Lulus |
| TypeScript (`tsc --noEmit`) | Lulus |
| Unit test (Vitest) | 128 lulus, 23 berkas (termasuk 7 tes aturan hari/misi dan 1 tes penyimpanan misi) |
| Build produksi | Lulus |
| E2E (Playwright, Pixel 7) | 5 lulus, 1 dilewati (tes suara yang memang khusus bukan-Pixel). Tes baru: tampilan perjalanan + buka kunci manual; misi tercatat selesai setelah sesi dan bertahan setelah refresh |
| E2E Mobile Safari | **Tidak dijalankan** (build WebKit Playwright tidak punya Web Audio/mikrofon) |
| Uji di perangkat nyata | **Tidak dilakukan** |

## 8. Keterbatasan yang diketahui
- Urutan misi dan ambang adalah contoh, bukan protokol klinis.
- Bila level berubah, perjalanan berpindah ke jalur level baru dari Hari 1; progres jalur lama tetap tersimpan tetapi tidak ditampilkan.
- Hari berjalan **per misi**, bukan per tanggal kalender; dosis harian tetap mengikuti saran 5 hari/minggu.
- Misi memakai latihan yang sudah ada; jenis misi mendengarkan suku kata dan perekaman bebas belum ada.
- Config Playwright memakai `next start` yang memperingatkan tidak cocok dengan `output: standalone`; tes tetap berjalan.

## 9. Utang teknis tersisa
Temuan asesmen yang belum ditangani: CSP tanpa `script-src`, peran terapis dipilih sendiri saat daftar, belum ada pembatasan percobaan kode undangan, tidak ada CI untuk e2e, hook latihan dan `turn-runner` hanya tercakup e2e (belum unit test), klip lama tertinggal di server Azure.

## 10. Konfigurasi manual yang dibutuhkan
Tambahkan domain situs ke Supabase → Authentication → URL Configuration. Peninjau klinis untuk `program.json` (ubah `status` menjadi `reviewed` setelah ditinjau; catatan "contoh" di UI otomatis hilang).

## 11. Langkah berikutnya yang disarankan
1. Terapis meninjau `program.json` dan menetapkan ambang.
2. Persetujuan migrasi `0004+` (progres misi, umpan balik terapis, profil klinis).
3. Phase 2: pratinjau rekaman dan metrik akustik berlabel eksperimental.
4. Rekaman Level A (panduan sudah ada) untuk menggantikan suku kata nyanyi sintetis.
