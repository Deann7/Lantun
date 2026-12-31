# Lantun

PWA latihan bicara di rumah untuk dewasa dengan afasia non-fluent pasca-stroke. Melengkapi, tidak menggantikan, perawatan tenaga kesehatan. Konteks proyek, aturan domain, dan struktur folder ada di [AGENTS.md](./AGENTS.md).

## Menjalankan

```bash
npm install
cp .env.example .env.local   # isi kunci Supabase hanya untuk Mode Terpantau
npm run dev
```

Mode Mandiri (pasien dan pendamping, tanpa akun) berjalan penuh tanpa Supabase.

| Perintah                | Fungsi                                              |
| ----------------------- | --------------------------------------------------- |
| `npm run dev`           | Server pengembangan (service worker nonaktif)       |
| `npm run dev:https`     | HTTPS + akses dari jaringan lokal, untuk uji ponsel |
| `npm run lint`          | ESLint                                              |
| `npm run typecheck`     | TypeScript (strict)                                 |
| `npm test`              | Vitest                                              |
| `npm run test:e2e`      | Playwright (mobile Safari + Pixel)                  |
| `npm run build`/`start` | Build produksi dan menjalankannya                   |

Di PowerShell yang memblokir skrip, pakai `npm.cmd`.

## Supabase

Lihat [supabase/README.md](./supabase/README.md): urutan migrasi, kebijakan akses, dan query verifikasi.

## Uji di perangkat (belum bisa diotomatisasi)

1. Jalankan `npm run dev:https`, buka alamat `https://<IP-komputer>:3000/lab` di iPhone Safari dan Android Chrome, lalu percayai sertifikat lokal.
2. Di `/lab`: buka kunci audio, putar nada pemandu, metronom, rekam 3 detik (cek format `webm` atau `mp4`), TTS id-ID, dan kalibrasi jeda.
3. Pasang sebagai PWA (build produksi di HTTPS): iPhone lewat Bagikan, Tambah ke Layar Utama; Android lewat Instal aplikasi.
4. Matikan jaringan dan pastikan Beranda, Papan Frasa, Cerita, dan Progres tetap terbuka setelah sekali dikunjungi.
