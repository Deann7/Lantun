# LANTUN — Rencana Implementasi

Tanggal: 2026-12-31 · Dasar: brief "Rehabilitation Journey & Product Enhancement" dan [LANTUN_PRODUCT_TECHNICAL_ASSESSMENT.md](./LANTUN_PRODUCT_TECHNICAL_ASSESSMENT.md).
Status tiap butir: **Terverifikasi** (diperiksa di kode atau diuji), **Asumsi** (belum diuji), **Perlu validasi klinis**.

> Semua urutan latihan, ambang, dan jumlah pengulangan di dokumen ini adalah **konfigurasi contoh, bukan protokol klinis tervalidasi**. Isinya harus ditinjau terapis wicara atau dokter rehabilitasi medik sebelum diklaim sebagai terapi.

## 1. Arsitektur yang ada (terverifikasi)

| Lapisan            | Kondisi                                                                                              |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| Frontend           | Next.js 16 App Router, TypeScript strict, Tailwind + shadcn (Base UI), next-intl, Zustand            |
| Data lokal         | Dexie (IndexedDB): profil, sesi, percobaan, rekaman, papan frasa, cache komunitas. **Offline-first** |
| Backend            | Supabase (Auth, Postgres + RLS, Storage `recordings` privat). Sinkron hanya di Mode Terpantau        |
| Audio              | Web Audio (sintetis + klip), `MediaRecorder`, `pitchy` (nada), metronom, kalibrasi latensi           |
| Suara Kiki         | Klip MP3 pra-hasil Azure Speech (frasa) dan edge-tts (suku kata nyanyi)                              |
| Penilaian saat ini | Irama (ketukan tap vs ketukan), intonasi (arah kontur nada), kejelasan (pendamping)                  |
| Hosting            | Azure App Service F1, CD lewat GitHub Actions                                                        |

Yang bisa dipakai ulang: mesin alur 5 langkah (`training/lib/flow.ts`), `turn-runner`, rekaman + sinkron, tinjauan terapis, level otomatis, rekomendasi lagu, aturan keselamatan, Komunitas berikut moderasinya.

## 2. Inventaris fitur vs brief

| #   | Fitur brief                                             | Kondisi sekarang                                 | Kelas                                   |
| --- | ------------------------------------------------------- | ------------------------------------------------ | --------------------------------------- |
| 1   | Perjalanan harian + misi                                | Tidak ada; latihan lepas per lagu/frasa          | **Bisa dengan arsitektur ada**          |
| 2   | Personalisasi kesulitan                                 | Level A/B/C otomatis; belum ada profil klinis    | Sebagian; sisanya perlu validasi klinis |
| 3   | Buka kunci hari                                         | Tidak ada                                        | **Bisa dengan arsitektur ada**          |
| 4   | Penilaian ucapan: irama, intonasi                       | Ada (tap dan kontur nada)                        | Ada, **belum tervalidasi klinis**       |
| 5   | Penilaian: akurasi suku kata, pelafalan, kelancaran     | Tidak ada                                        | Perlu layanan eksternal; lihat bagian 4 |
| 6   | Rekaman: mulai/henti, simpan, upload                    | Ada (disimpan lokal, diunggah di Mode Terpantau) | Sebagian                                |
| 7   | Rekaman: pratinjau, putar ulang, ulangi, progres upload | Belum                                            | Bisa dengan arsitektur ada              |
| 8   | Tinjauan terapis + bandingkan antarhari                 | Ada tinjauan per percobaan                       | Perlu perubahan DB (hari/misi)          |
| 9   | Musik: kecepatan 0,5×/0,75×/1×                          | Tempo mengikuti BPM level                        | Bisa (bagian 5)                         |
| 10  | Musik: lagu budaya                                      | Hanya daftar frasa; tidak ada melodi/lirik       | Perlu aset + izin hak cipta             |
| 11  | Panduan visual gerak mulut                              | Tidak ada                                        | Perlu aset visual                       |
| 12  | Beranda: hari ini, misi, lanjutkan                      | Beranda berisi rekomendasi lagu                  | Bisa dengan arsitektur ada              |
| 13  | Pengingat dalam aplikasi (istirahat)                    | Hanya dialog "waktu cukup" per sesi              | Bisa (klien saja)                       |
| 14  | Komunitas kartu + gambar + video + pencarian            | Daftar teks; tidak ada gambar                    | Perlu perubahan DB + aset               |
| 15  | Navigasi ikon yang bisa diciutkan                       | Bilah navigasi tetap                             | Bisa; prioritas rendah                  |

## 3. Rencana per kelas

**A. Bisa dengan arsitektur yang ada (tanpa mengubah DB server):** perjalanan hari dan misi (konten JSON + Dexie), buka kunci, beranda baru, pengingat istirahat berbasis waktu aktif, pratinjau/ulangi rekaman, kecepatan putar.

**B. Perlu perubahan DB (butuh persetujuan, tidak dilakukan otomatis):**
`quest_progress` (sinkron progres misi untuk terapis), kolom `quest_id` pada `sessions`, `therapist_feedback`, `clinical_profiles` (profil klinis dari terapis), `community_content` + kategori + media, `notification_preferences` (opsional, bisa tetap lokal). Semua lewat migrasi baru `0004+` yang aman diulang, RLS aktif, tanpa menghapus data.

**C. Perlu layanan AI eksternal:**

- ASR Bahasa Indonesia: **Azure Speech-to-Text `id-ID` berfungsi** (terverifikasi pada 15 sampel suara sintetis).
- **Pronunciation Assessment `id-ID`: skor kosong pada satu uji** (terverifikasi sekali; dianggap **tidak tersedia**).
- Mengirim rekaman pasien ke layanan eksternal = data kesehatan sensitif (UU 27/2022). **Wajib persetujuan eksplisit sebelum dipakai** dan butuh keputusan Anda.

**D. Perlu aset audio/visual:** rekaman Level A (panduan sudah ada), video/animasi gerak mulut, gambar dan video artikel, musik berizin.

**E. Perlu validasi klinis:** urutan misi, ambang buka kunci, jumlah pengulangan, tempo, redaksi umpan balik, klaim NMT, isi konten edukasi.

**F. Belum bisa dilakukan andal sekarang:** akurasi tingkat fonem untuk Bahasa Indonesia, akurasi suku kata pada ucapan afasia/apraksia (ASR dilatih pada ucapan tipikal; **tidak terverifikasi**), animasi mulut dari TTS (dukungan viseme untuk `id-ID` **tidak terverifikasi**), penentuan keparahan klinis oleh aplikasi.

## 4. Penilaian ucapan (ringkas; rinci di `LANTUN_SPEECH_ASSESSMENT_SPECIFICATION.md`)

Prinsip: hanya metrik yang benar-benar dihitung yang ditampilkan; sisanya "belum tersedia". Tidak ada skor acak atau simulasi.

| Dimensi                     | Status        | Cara                                                                         |
| --------------------------- | ------------- | ---------------------------------------------------------------------------- |
| Irama (ketukan)             | Ada           | Tap vs ketukan, toleransi per level                                          |
| Intonasi                    | Ada           | Arah kontur nada relatif semiton                                             |
| Kelengkapan                 | Bisa          | Durasi bersuara + jumlah onset suara vs jumlah suku kata (akustik, tanpa AI) |
| Waktu bicara/jeda           | Bisa          | Envelope energi di browser                                                   |
| Kelancaran                  | Bisa terbatas | Jeda tak terduga dan durasi, **eksperimental**                               |
| Pelafalan/akurasi suku kata | Tidak andal   | ASR bisa dicoba sebagai indikator **eksperimental**, bukan skor klinis       |

## 5. Fase dan kriteria penerimaan

| Fase | Isi                                                           | Kriteria penerimaan                                                                                                                                        | Status                                                              |
| ---- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1    | Perjalanan hari, misi, buka kunci, progres tersimpan, beranda | Hari dan misi dimuat dari konfigurasi; progres bertahan setelah refresh; hari berikut terbuka saat misi selesai; tidak ada blokir permanen; tes unit lulus | **Dikerjakan**                                                      |
| 2    | Pratinjau rekaman, metrik akustik, umpan balik                | Rekaman bisa didengar sebelum disimpan; metrik hanya yang terhitung; metrik belum tersedia diberi label                                                    | **Dikerjakan** (pratinjau + metrik eksperimental)                   |
| 3    | Pemantauan terapis                                            | Terapis hanya melihat pasien tertaut; bandingkan rekaman antarhari; umpan balik tersimpan                                                                  | **Dikerjakan** (migrasi 0004 belum dijalankan)                      |
| 4    | Musik dan visual                                              | Kecepatan 0,5/0,75/1× tanpa mengubah nada; media artikulasi hasil rekaman manusia                                                                          | **Sebagian** (kecepatan dan panel artikulasi ada; aset media belum) |
| 5    | Pengingat                                                     | Tidak muncul saat merekam/audio; memakai waktu aktif; bisa ditunda                                                                                         | **Dikerjakan**                                                      |
| 6    | Komunitas                                                     | Kartu, kategori, pencarian, detail artikel, konten dari DB                                                                                                 | **Dikerjakan** (migrasi 0005 belum dijalankan)                      |
| 7    | Navigasi + QA                                                 | Aksesibilitas, responsif, lint/typecheck/test/build                                                                                                        | **Dikerjakan**                                                      |

## 6. Keamanan dan privasi

Rekaman tetap di bucket privat dengan RLS; terapis hanya membaca. Tidak ada rekaman yang dikirim ke layanan AI tanpa persetujuan. Hanya alias, tanpa nama asli. Kebijakan retensi dan penghapusan rekaman perlu diputuskan (belum ada). CSP dan verifikasi peran terapis masih terbuka (TEC-009).

## 7. Keputusan yang perlu persetujuan Anda

1. Menjalankan migrasi DB `0004` dan `0005` di Supabase (progres misi, umpan balik terapis, audio referensi, konten komunitas; profil klinis belum dibuat).
2. Memakai Azure STT pada rekaman pasien (butuh persetujuan pasien dan penyimpanan di region yang disepakati).
3. Pembuatan aset: video/animasi mulut, gambar artikel.
4. Terapis peninjau konten dan ambang (belum ditentukan).
