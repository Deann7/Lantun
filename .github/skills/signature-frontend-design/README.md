# signature-frontend-design

Kumpulan aturan desain frontend AeroRelief yang dipaket supaya bisa dibaca AI di project lain dan menghindari tampilan "AI slop".

## Isi

| File                            | Fungsi                                                                    |
| ------------------------------- | ------------------------------------------------------------------------- |
| `SKILL.md`                      | Pintu masuk: ciri khas visual, alur kerja, aturan keras, pengecekan akhir |
| `references/anti-slop.md`       | Daftar pola generik yang dilarang beserta penggantinya                    |
| `references/tokens.md`          | Peran warna, tipografi, layout, border, bayangan, radius                  |
| `references/recipes.md`         | Pola siap salin (hero, nav, daftar bergaris, marquee, form, chat, footer) |
| `references/motion-and-a11y.md` | Komponen gerak, reduced motion, fallback tanpa JS, aksesibilitas          |

## Memakai di project lain

1. Salin seluruh folder ini ke `.github/skills/signature-frontend-design/` di project tujuan (VS Code Copilot / Copilot CLI membacanya otomatis lewat `SKILL.md`).
2. Untuk AI tanpa dukungan skill (Claude Code, Cursor, dll.): tambahkan ke `AGENTS.md`, `CLAUDE.md`, atau `.github/copilot-instructions.md`:

   ```md
   Untuk pekerjaan UI/frontend, baca dan patuhi `.github/skills/signature-frontend-design/SKILL.md`
   dan file di `references/` sebelum menulis markup. Jangan hasilkan pola yang ada di `references/anti-slop.md`.
   ```

3. Prompt singkat saat memulai tugas: "Bangun halaman X memakai skill signature-frontend-design. Ganti palet dan font dengan brand project ini, pertahankan aturannya."
4. Ganti nilai di `tokens.md` (warna, font) dengan brand baru. Pertahankan peran warna, proporsi, dan aturan border/bayangan/radius.
5. Hapus bagian yang tidak relevan (misalnya objek 3D) kalau produknya berbeda; jangan menyalin konten AeroRelief ke produk lain.

## Sumber

Diturunkan dari `src/app/globals.css`, `tailwind.config.ts`, `src/app/layout.tsx`, `src/components/**`, serta skill `purposeful-product-ui` dan `immersive-frontend` di repo ini.
