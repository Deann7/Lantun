# Panduan Rekaman Suara Lantun

Untuk: pengisi suara (Anda) · Tujuan: mengganti suara TTS (edge-tts) yang tidak stabil dengan rekaman manusia, sesuai strategi **hybrid** di [LANTUN_PRODUCT_TECHNICAL_ASSESSMENT.md](./LANTUN_PRODUCT_TECHNICAL_ASSESSMENT.md) §4.6.

Keputusan yang sudah disepakati: konteks MVP kompetisi (MTIC 2027, data dummy/berizin), tanpa tahap sign-off reviewer, level otomatis tetap berjalan di Mode Terpantau, bacaan/artikel masuk ke Komunitas, pengisi suara = Anda.

> **Urutan kerja yang disarankan.** Rekam **Level A dulu** (12 frasa, Bagian 4). Level B dan C **tunggu** konfirmasi saya soal pola nada, karena aturan "satu nada tinggi per kata" di aplikasi saat ini membuat frasa panjang terdengar naik-turun terus (temuan AUD-005). Kalau pola berubah setelah Anda merekam, rekaman harus diulang.

---

## 1. Peralatan dan ruangan

| Perlu | Catatan |
|---|---|
| Ponsel apa pun atau mikrofon USB | Jarak mulut ke mik ±15–20 cm, sedikit di samping (hindari letupan "p/b") |
| Earphone berkabel | Untuk mendengar metronom **tanpa** bunyinya masuk ke rekaman |
| Aplikasi metronom gratis | Atur BPM sesuai level (A = 60, B = 80, C = 100) |
| Aplikasi piano gratis (untuk acuan nada) | Lihat Bagian 3 |
| Audacity (gratis) atau perekam suara bawaan | Pemotongan tidak wajib, lihat Bagian 5 |
| Ruangan | Kamar berkarpet/lemari baju terbuka lebih baik dari ruang kosong; matikan kipas/AC/kulkas |

**Format file.** WAV 48 kHz mono 16/24-bit paling baik. m4a/mp3 dari perekam ponsel juga diterima skrip pemeriksa. **Jangan** pakai efek noise-reduction/auto-tune/kompresor berat. Volume puncak sekitar -6 dB (jangan sampai merah/clipping).

## 2. Cara membawakan (karakter Kiki)

- **Hangat, tenang, tersenyum saat bicara** (senyum terdengar). Bukan suara "iklan" atau "guru galak".
- **Pelan dan jelas**: sekitar 0,8× kecepatan bicara biasa. Setiap suku kata utuh, huruf akhir (k, t, m, n, ng) tetap terdengar, tapi tidak dilebih-lebihkan.
- **Bahasa Indonesia baku** tanpa logat daerah yang kuat. "Saya", bukan "gue/aku".
- **Volume sama** untuk semua suku kata dalam satu frasa. Jangan menekan keras suku kata tinggi: perbedaannya di **nada**, bukan keras-lemah.
- Satu kali ambil per file. Kalau salah, hening 2 detik lalu ulang dari awal; pilih take terbaik.
- Jangan menarik napas keras di awal/akhir. Jangan menghela napas panjang di ujung.

## 3. Tiga jenis rekaman per frasa

Setiap frasa direkam **tiga varian**. Nama file: `<id-frasa>__<varian>.wav`.

| Varian | Dipakai untuk | Cara |
|---|---|---|
| `sing` | Mode Karaoke (pemandu pasien) | Satu suku kata per ketukan, nada **rendah** atau **tinggi** sesuai tabel |
| `rhythm` | Mode Berirama (monoton) | Satu suku kata per ketukan, **semua di satu nada rendah** (seperti bicara datar berirama) |
| `speak` | Papan Frasa, langkah "Lihat & dengar" | Ucapan alami pelan, seperti bicara dengan pasien |

### Nada rendah dan tinggi (selang 3 semitone = terts minor)

Pilih satu nada rendah yang **nyaman**, lalu nada tinggi = **3 tuts ke kanan** di piano (termasuk tuts hitam).

| Suara | Nada rendah → tinggi | Cara hitung |
|---|---|---|
| Pria | C3 → Eb3 | C, C#, D, **D#/Eb** |
| Wanita | C4 → Eb4 | C, C#, D, **D#/Eb** |

Tinggi mutlak tidak penting (aplikasi menilai arah dan selisih), **selisih 3 semitone yang konsisten** itulah yang penting. Latih dulu 3 menit: nyanyikan "la-LA-la" dengan acuan piano.

### Cara merekam varian `sing` dan `rhythm` (pakai metronom)

1. Atur metronom ke BPM level (A = 60 → satu ketukan per detik). Pasang earphone, mulai rekam.
2. **Dua ketukan pertama: diam** (hitung dalam hati "satu, dua").
3. Mulai bersuara **tepat di ketukan ke-3**, **satu suku kata per ketukan**, tahan sekitar 80% ketukan, lalu lepas (jangan menyambung ke suku kata berikut).
4. Berhenti setelah suku kata terakhir, tahan hening 1 ketukan, lalu stop. **File tidak perlu dipotong**: dua ketukan hening di depan itu **memang diharapkan** aplikasi.

Contoh `a-minum__sing` (60 BPM): [hening 2 detik] **MI** (tinggi) … **num** (rendah).
Contoh `b-mau-minum__sing` (80 BPM): [hening 2 ketukan] **MA** (tinggi) … u (rendah) … **MI** (tinggi) … num (rendah).

### Cara merekam varian `speak`

Ucapkan frasa **sekali, alami, pelan**, dengan jeda hening ±0,2–0,3 detik sebelum mulai dan sesudah selesai. Tanpa metronom.

## 4. Daftar frasa

**HURUF BESAR = nada tinggi**, huruf kecil = nada rendah (untuk varian `sing`). Varian `rhythm` dan `speak` tidak memakai pola ini. Tempo: Level A = 60, B = 80, C = 100 BPM.

**Tahap 1 (rekam sekarang): Level A, 12 frasa × 3 varian = 36 file.**

| # | ID | Teks | Level | BPM | Pola nyanyi | Suku kata |
|---|---|---|---|---|---|---|
| 1 | `a-halo` | Halo | A | 60 | HA-lo | 2 |
| 2 | `a-selamat` | Selamat | A | 60 | se-LA-mat | 3 |
| 3 | `a-minum` | Minum | A | 60 | MI-num | 2 |
| 4 | `a-makan` | Makan | A | 60 | MA-kan | 2 |
| 5 | `a-tolong` | Tolong | A | 60 | TO-long | 2 |
| 6 | `a-lapar` | Lapar | A | 60 | LA-par | 2 |
| 7 | `a-sakit` | Sakit | A | 60 | SA-kit | 2 |
| 8 | `a-capek` | Capek | A | 60 | CA-pek | 2 |
| 9 | `a-senang` | Senang | A | 60 | SE-nang | 2 |
| 10 | `a-pulang` | Pulang | A | 60 | PU-lang | 2 |
| 11 | `a-ibu` | Ibu | A | 60 | I-bu | 2 |
| 12 | `a-bapak` | Bapak | A | 60 | BA-pak | 2 |

**Tahap 2 (tunggu konfirmasi pola nada): Level B dan C.** Pola di bawah adalah aturan aplikasi **saat ini**, jangan direkam dulu.

| # | ID | Teks | Level | BPM | Pola nyanyi (aturan saat ini) | Suku kata |
|---|---|---|---|---|---|---|
| 13 | `b-mau-minum` | Mau minum | B | 80 | MA-u MI-num | 4 |
| 14 | `b-mau-makan` | Mau makan | B | 80 | MA-u MA-kan | 4 |
| 15 | `b-saya-lapar` | Saya lapar | B | 80 | SA-ya LA-par | 4 |
| 16 | `b-saya-capek` | Saya capek | B | 80 | SA-ya CA-pek | 4 |
| 17 | `b-tolong-saya` | Tolong saya | B | 80 | TO-long SA-ya | 4 |
| 18 | `b-sudah-makan` | Sudah makan | B | 80 | SU-dah MA-kan | 4 |
| 19 | `b-saya-senang` | Saya senang | B | 80 | SA-ya SE-nang | 4 |
| 20 | `b-ibu-datang` | Ibu datang | B | 80 | I-bu DA-tang | 4 |
| 21 | `b-ayo-pulang` | Ayo pulang | B | 80 | A-yo PU-lang | 4 |
| 22 | `b-selamat-pagi` | Selamat pagi | B | 80 | se-LA-mat PA-gi | 5 |
| 23 | `b-selamat-malam` | Selamat malam | B | 80 | se-LA-mat MA-lam | 5 |
| 24 | `b-terima-kasih` | Terima kasih | B | 80 | te-RI-ma KA-sih | 5 |
| 25 | `c-saya-mau-minum-air` | Saya mau minum air | C | 100 | SA-ya MA-u MI-num A-ir | 8 |
| 26 | `c-tolong-ambilkan-air` | Tolong ambilkan air | C | 100 | TO-long am-BIL-kan A-ir | 7 |
| 27 | `c-saya-sudah-makan` | Saya sudah makan | C | 100 | SA-ya SU-dah MA-kan | 6 |
| 28 | `c-saya-ingin-istirahat` | Saya ingin istirahat | C | 100 | SA-ya IN-gin is-ti-RA-hat | 8 |
| 29 | `c-saya-ke-kamar-mandi` | Saya mau ke kamar mandi | C | 100 | SA-ya MA-u KE KA-mar MAN-di | 9 |
| 30 | `c-tolong-panggilkan-dokter` | Tolong panggilkan dokter | C | 100 | TO-long pang-GIL-kan DOK-ter | 7 |
| 31 | `c-kepala-saya-pusing` | Kepala saya pusing | C | 100 | ke-PA-la SA-ya PU-sing | 7 |
| 32 | `c-terima-kasih-banyak` | Terima kasih banyak | C | 100 | te-RI-ma KA-sih BA-nyak | 7 |
| 33 | `c-selamat-pagi-ibu` | Selamat pagi Ibu | C | 100 | se-LA-mat PA-gi I-bu | 7 |
| 34 | `c-saya-sayang-keluarga` | Saya sayang keluarga | C | 100 | SA-ya SA-yang ke-lu-AR-ga | 8 |
| 35 | `c-hari-ini-cerah` | Hari ini cerah | C | 100 | HA-ri I-ni CE-rah | 6 |
| 36 | `c-ayo-kita-jalan` | Ayo kita jalan | C | 100 | A-yo KI-ta JA-lan | 6 |

**Kalimat pertanyaan (rekam varian `speak` saja, 6 file):** `q-needs` "Apa yang Anda butuhkan sekarang?" · `q-greeting` "Bagaimana Anda menyapa seseorang?" · `q-feelings` "Bagaimana perasaan Anda?" · `q-family` "Siapa yang Anda sayangi?" · `q-daily` "Apa rencana Anda hari ini?" · `q-mood` "Bagaimana perasaan Anda hari ini?"

Catatan: tempo lagu di `songs.json` saat ini bervariasi (56–104 BPM). Setelah rekaman masuk, tempo semua lagu akan diseragamkan ke tempo level (60/80/100) supaya cocok dengan rekaman. Itu bagian pekerjaan saya.

## 5. Penamaan, folder, dan pemeriksaan otomatis

Simpan di folder di luar repo, misalnya `D:\lantun-rekaman\level-a\`:

```
a-minum__sing.wav   a-minum__rhythm.wav   a-minum__speak.wav
a-halo__sing.wav    a-halo__rhythm.wav    a-halo__speak.wav
```

Periksa sebelum dikirim (butuh `ffmpeg` dan `pip install numpy`):

```powershell
python scripts\audio-qa.py D:\lantun-rekaman\level-a
```

Skrip memeriksa clipping, kebisingan, dua ketukan hening di depan, posisi tiap suku kata terhadap ketukan, selisih nada tinggi-rendah (harus 2–4 semitone), dan kemonotonan varian `rhythm`. Hasil: **PASS**, **WARN** (dengarkan ulang) atau **FAIL** (rekam ulang). File berstatus FAIL tidak akan saya masukkan ke aplikasi. Skrip ini sudah saya uji pada audio sintetis; **belum** pernah dijalankan pada suara manusia, jadi ambang WARN bisa saya sesuaikan setelah melihat 3–4 rekaman pertama Anda.

## 6. Lagu lama untuk konten budaya (fase 2)

Aturan yang saya pakai: hanya lagu yang **pencipta atau penggubah aslinya sudah wafat lebih dari 70 tahun** atau yang benar-benar **tradisional tanpa pencipta tercatat**, **rekaman Anda sendiri** (bukan rekaman orang lain, bukan aransemen orang lain). Yang saya tulis di bawah adalah pengetahuan umum, **bukan nasihat hukum**: masa perlindungan hak cipta di Indonesia setahu saya seumur hidup pencipta + 70 tahun (UU 28/2014), tetapi belum saya verifikasi ke sumber resmi hari ini. Untuk MVP kompetisi risikonya kecil, namun cek ulang sebelum rilis publik.

| Lagu | Asal | Perkiraan status | Saran |
|---|---|---|---|
| **Ibu Kita Kartini** | W.R. Supratman (wafat 1938) | Kemungkinan besar sudah bebas | ✔ Pakai. Mudah dan pendek |
| **Lir-Ilir** | Tradisional Jawa (sering dikaitkan dengan Sunan Kalijaga, penciptaan tak pasti) | Kemungkinan besar bebas | ✔ Pakai. Bahasa Jawa, lirik antarversi bervariasi, pakai versi yang Anda hafal |
| **Cublak-Cublak Suweng** | Tradisional Jawa (lagu dolanan) | Kemungkinan besar bebas | ✔ Pakai. Lirik bervariasi |
| **Indonesia Raya** | W.R. Supratman (wafat 1938) | Karyanya sudah bebas, **tetapi** lagu kebangsaan diatur UU 24/2009 (setahu saya melarang mengubah nada/irama/lirik dan memakainya untuk iklan/komersial; belum saya verifikasi) | ✘ **Jangan** dipakai dalam latihan dua-nada karena itu mengubah melodi. Kalau mau dimasukkan, hanya sebagai rekaman utuh yang tidak diubah dan hormat. Untuk MVP lebih aman dilewati |
| **Keroncong Kemayoran** | Tidak bisa saya verifikasi pencipta dan tahunnya | Tidak diketahui | ✘ Jangan pakai dulu. Kalau Anda punya sumber (pencipta, tahun wafat, lirik), kirim, nanti saya nilai. Alternatif: lagu orisinal bergaya keroncong (di bawah) |
| Rayuan Pulau Kelapa, Halo-Halo Bandung, Bengawan Solo, dan lagu "daerah" yang tercantum nama pengarang yang wafat setelah 1955 | Pencipta tercatat | Belum bebas atau tidak pasti | ✘ Hindari |

**Lagu orisinal bergaya keroncong** (tulisan saya, bebas Anda pakai; melodi Anda karang sendiri, lambat, 60 BPM):

> Selamat pagi, Ibu
> Mari kita minum teh
> Hari ini cerah
> Terima kasih, Ibu

### Cara merekam tiap lagu

Untuk tiap lagu, dua jenis file (per baris lirik, jadi jangan satu lagu utuh):

- `lagu-<slug>-b<nn>__baca.wav`: baris dibaca pelan, alami (seperti varian `speak`). Contoh: `lagu-ibu-kita-kartini-b01__baca.wav`.
- `lagu-<slug>-b<nn>__nyanyi.wav`: baris dinyanyikan dengan **melodi aslinya**, lambat (±60–70 BPM, tiap suku kata jelas), tanpa musik latar, hening ±1 detik di depan.

Contoh baris **Ibu Kita Kartini** (bait 1): b01 "Ibu kita Kartini" · b02 "Putri sejati" · b03 "Putri Indonesia" · b04 "Harum namanya". **Penting:** fitur lagu dengan melodi asli **belum ada** di aplikasi (model sekarang hanya dua nada). Jadi rekaman Bagian 6 dipakai di fase 2 setelah Level A–C selesai; jangan rekam sekarang kalau waktu terbatas.

## 7. Izin suara Anda

Suara adalah data pribadi. Simpan satu pernyataan tertulis (boleh di catatan proyek) berisi: nama, tanggal, bahwa rekaman di folder ini boleh dipakai di aplikasi Lantun (termasuk kompetisi dan publikasi), dan kalau ada batas waktu/pencabutan. Tidak perlu notaris untuk MVP.

## 8. Opsi AI voice (sebagai pendamping)

**Batasan jujur**

- **Claude tidak bisa menghasilkan file audio**; ia hanya menghasilkan teks. Claude/GPT berguna di sini untuk **menulis naskah dan prompt**, bukan untuk bersuara.
- **ChatGPT/OpenAI:** dari halaman resmi OpenAI (dicek hari ini), model TTS API `tts-1`, `tts-1-hd`, `gpt-4o-mini-tts` **akan dimatikan 6 Januari 2027**. Jangan dibangun di atasnya. Mode suara di aplikasi ChatGPT setahu saya tidak mengeluarkan file yang bisa dikontrol, belum saya verifikasi.
- Alat yang memang mengeluarkan file audio dan bisa diarahkan gayanya: **Google AI Studio (Gemini TTS, dokumentasi resmi menyebut gaya, kecepatan, nada bisa diatur)**, ElevenLabs, atau Azure Speech. Dukungan bahasa Indonesia dan harga **belum saya verifikasi**: coba dulu dengan 3 kalimat.
- Dari ukuran saya pada suara edge-tts yang sekarang, AI **buruk dalam menjaga selisih nada 3 semitone dan jatuh tepat di ketukan**. Jadi: AI hanya untuk varian **`speak`** dan kalimat pertanyaan. Varian **`sing`** wajib manusia. Varian `rhythm` boleh dicoba AI, tapi harus lolos `audio-qa.py`.
- Beri label "suara dihasilkan AI" di aplikasi bila memakai suara AI.

### Prompt 1: arahan suara (tempel sebagai system/style prompt di alat TTS)

```
Kamu adalah pengisi suara "Kiki", maskot aplikasi latihan bicara untuk orang dewasa
yang sedang pemulihan pasca-stroke (afasia). Pendengarmu butuh ucapan yang sangat jelas.

Gaya suara:
- Bahasa Indonesia baku, aksen netral (id-ID), tanpa logat daerah.
- Hangat, tenang, ramah, terdengar tersenyum. Bukan nada iklan, bukan nada menggurui.
- Kecepatan lambat: sekitar 80% dari bicara normal. Setiap suku kata terdengar utuh,
  termasuk huruf akhir (k, t, m, n, ng). Jangan menelan suku kata.
- Intonasi alami seperti orang yang berbicara pelan kepada keluarga. Satu penekanan
  ringan per frasa, tanpa dramatisasi.
- Volume stabil. Tanpa tawa, desahan, napas keras, atau suara tambahan.
- Hening sekitar 0,25 detik di awal dan di akhir.

Ucapkan HANYA teks yang kuberikan di antara tanda <teks> dan </teks>, persis tanpa
menambah, mengurangi, atau menerjemahkan kata. Jangan membaca tanda kurung atau tag.
```

### Prompt 2: daftar teks varian `speak` (satu file per baris)

```
Hasilkan satu file audio terpisah untuk setiap baris. Nama file = id di depan titik dua.
Gunakan gaya suara Kiki di atas.

a-halo: <teks>Halo</teks>
a-selamat: <teks>Selamat</teks>
a-minum: <teks>Minum</teks>
a-makan: <teks>Makan</teks>
a-tolong: <teks>Tolong</teks>
a-lapar: <teks>Lapar</teks>
a-sakit: <teks>Sakit</teks>
a-capek: <teks>Capek</teks>
a-senang: <teks>Senang</teks>
a-pulang: <teks>Pulang</teks>
a-ibu: <teks>Ibu</teks>
a-bapak: <teks>Bapak</teks>
q-needs: <teks>Apa yang Anda butuhkan sekarang?</teks>
q-greeting: <teks>Bagaimana Anda menyapa seseorang?</teks>
q-feelings: <teks>Bagaimana perasaan Anda?</teks>
q-family: <teks>Siapa yang Anda sayangi?</teks>
q-daily: <teks>Apa rencana Anda hari ini?</teks>
q-mood: <teks>Bagaimana perasaan Anda hari ini?</teks>
```

Kalau alat Anda hanya menerima satu teks per permintaan, kirim satu baris per kali dan simpan sebagai `<id>__speak.wav`.

### Prompt 3: varian `rhythm` (monoton, satu suku kata per ketukan), eksperimen

```
Gunakan gaya suara Kiki, tetapi untuk file ini ucapkan secara monoton (satu nada datar,
tanpa naik-turun intonasi). Ucapkan setiap suku kata TERPISAH dengan jarak tepat 1,0 detik
dari awal suku kata satu ke awal suku kata berikutnya (60 ketukan per menit). Mulai suku
kata pertama tepat 2,0 detik setelah audio dimulai (2 detik hening di depan). Tiap suku
kata terdengar sekitar 0,8 detik lalu jeda. Jangan menyambung antar suku kata.

Ucapkan: <teks>mi - num</teks>
```

(Ganti suku kata dan jarak untuk frasa lain: Level A 1,0 detik, B 0,75 detik, C 0,6 detik.) Periksa hasilnya dengan `audio-qa.py`; jika sering WARN pada drift, rekam sendiri.

### Prompt 4: minta Claude/GPT menyiapkan naskah (teks saja)

```
Saya akan merekam suara untuk aplikasi latihan bicara afasia berbahasa Indonesia.
Dari daftar frasa berikut, buatkan tabel: id, teks, jumlah suku kata, pembagian suku kata,
dan catatan pelafalan yang sering salah untuk penutur Indonesia (misalnya diftong "au",
"ng", "ny", huruf akhir "k"). Jangan mengubah teks. Tandai frasa yang pembagian suku
katanya mungkin diperdebatkan dan jelaskan alasannya.

[tempel tabel dari Bagian 4]
```

## 9. Setelah file Anda siap

Kirim path folder. Yang akan saya kerjakan: (1) jalankan `audio-qa.py` dan laporkan; (2) tambahkan manifes audio per frasa (`sing`/`rhythm`/`speak`) beserta validasi zod dan pengecekan CI bahwa semua frasa punya klip; (3) ubah `turn-runner` agar memutar klip frasa utuh pada ketukan yang tepat, dengan cadangan klip suku kata lama; (4) seragamkan tempo lagu per level; (5) jalankan lint, typecheck, test, build.
