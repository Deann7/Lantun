# LANTUN — Spesifikasi Penilaian Ucapan

Tanggal: 2026-12-31 · Status: **hanya metrik yang benar-benar dihitung yang dicantumkan**. Tidak ada skor yang dibuat acak, disimulasikan, atau diklaim tervalidasi klinis.

## 1. Arsitektur saat ini (terverifikasi dari kode)

```
Mikrofon ──► MediaRecorder (webm/mp4) ──► rekaman disimpan di perangkat (Dexie), diunggah di Mode Terpantau
    │
    └──► PitchTracker (pitchy, 30 ms) ──► kontur nada ──► scoreIntonation
Ketukan tap ──► scoreRhythm
Pendamping ──► kejelasan 0–2 (terapis dapat mengoreksi)
```

Tidak ada layanan AI yang dipanggil saat penilaian berlangsung. Semua perhitungan berjalan di browser dan berupa fungsi murni (`src/core/domain/scoring.ts`).

## 2. Dimensi yang didukung

| Dimensi | Cara dihitung | Mewakili | Keterbatasan | Validasi klinis |
|---|---|---|---|---|
| **Irama** | Tiap ketukan dicocokkan dengan **ketukan tap terdekat** yang belum terpakai dalam toleransi (A ±200 ms, B ±150, C ±120), setelah dikurangi latensi perangkat. Rasio kena ≥0,8 → 2, ≥0,5 → 1, selain itu 0 | Ketepatan **ketukan tangan** terhadap irama | Mengukur tap, bukan awal bunyi ucapan. Pasien bisa mengetuk tepat tanpa bicara jelas | Belum |
| **Intonasi** (hanya karaoke) | Kontur nada dari mikrofon; median nada tiap suku kata dalam semiton relatif terhadap median penutur; **arah** perubahan antar suku kata (naik/turun/sama, ambang 1 semiton) dibandingkan dengan pola target. Skor dari rasio arah yang cocok. `null` bila bersuara <50% | Kemampuan mengikuti naik-turun nada, bukan nada mutlak | Estimator autokorelasi (`pitchy`, kejernihan ≥0,9, 70–1000 Hz) bisa salah oktaf; suara pemandu dari speaker mungkin bocor ke mikrofon (belum diuji) | Belum |
| **Kejelasan** | Penilaian pendamping 0/1/2, boleh dilewati; terapis dapat mengoreksi | Kesan kejelasan ucapan | Subjektif, belum dikalibrasi | Tidak berlaku (penilaian manusia) |
| **Skor sesi** | Σ poin / Σ maksimum (skor `null` tidak dihitung) | Ringkasan partisipasi dan kualitas dalam satu sesi | Bukan ukuran pemulihan neurologis | Belum |

Level naik bila ≥80% dua sesi berturut-turut dan turun bila <50%; sesi dengan percobaan sangat sedikit tidak ikut dihitung. Aturan ini **tidak boleh dipakai sebagai satu-satunya penentu** kemajuan klinis.

## 3. Dimensi yang belum tersedia

| Dimensi (brief) | Status | Alasan |
|---|---|---|
| Akurasi suku kata | **Belum tersedia** | ASR dilatih pada ucapan tipikal; keandalan pada ucapan afasia/apraksia **tidak terverifikasi** |
| Akurasi pelafalan / fonem | **Tidak tersedia** | Azure Pronunciation Assessment untuk `id-ID` mengembalikan **skor kosong** pada satu uji (terverifikasi sekali). Penyelarasan paksa (forced alignment) untuk Bahasa Indonesia belum dievaluasi |
| Kelancaran | **Belum tersedia** | Butuh pengukuran jeda dan durasi bicara; kandidat eksperimen di bagian 5 |
| Kelengkapan | **Belum tersedia** (saat ini hanya "ada percobaan") | Kandidat eksperimen di bagian 5 |

## 4. Dukungan Bahasa Indonesia (terverifikasi)
- Azure Speech-to-Text `id-ID`: **15 dari 15 sampel suara sintetis** terbaca benar. Ini **bukan** bukti akurasi pada ucapan pasien.
- Suara: `id-ID-GadisNeural` mendukung pengaturan kecepatan (SSML); suara HD tidak diandalkan untuk itu.
- Praat/Parselmouth/Librosa, Whisper, Google STT: belum dievaluasi.

## 5. Kandidat berikutnya (Phase 2, label **eksperimental**)
Semuanya akustik murni di browser, tanpa mengirim rekaman ke layanan luar:
1. **Kelengkapan**: jumlah onset bunyi vs jumlah suku kata target, dan durasi bersuara.
2. **Waktu bicara dan jeda**: envelope energi, jeda panjang tak terduga.
3. **Keselarasan irama ucapan**: posisi onset bunyi terhadap ketukan (menggantikan tap sebagai bukti irama).

Setiap metrik baru wajib: ditulis di dokumen ini dengan rumusnya, diberi label eksperimental di UI, dan dibandingkan dengan penilaian terapis pada rekaman nyata sebelum dipakai untuk keputusan apa pun. ASR sebagai indikator tambahan hanya boleh dipakai dengan **persetujuan eksplisit** pasien untuk pengiriman rekaman ke layanan eksternal (data kesehatan sensitif, UU 27/2022).

## 6. Alur tinjauan terapis
Terapis hanya membaca data pasien yang tertaut. Koreksi kejelasan, catatan, dan perubahan rencana dilakukan lewat fungsi server (`review_attempt`, `set_patient_plan`); sinkron menarik hasilnya kembali ke perangkat pasien. Perbandingan rekaman antarhari dan umpan balik per misi (Phase 3) membutuhkan migrasi database dan belum dibuat.

## 7. Persyaratan validasi klinis
1. Terapis wicara meninjau definisi tiap metrik dan teks umpan balik.
2. Rekaman nyata dinilai oleh terapis, lalu dibandingkan dengan metrik otomatis (korelasi dan kasus meleset) sebelum metrik dipakai dalam keputusan.
3. Uji pada suara beragam (usia, jenis kelamin, perangkat, kebisingan) dan pada ucapan afasia/apraksia.
4. Sampai selesai, semua metrik otomatis diberi keterangan "belum divalidasi klinis".
