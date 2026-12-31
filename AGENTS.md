<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Lantun — Project Context

## Product
Lantun is a PWA for home-based speech practice for adults with post-stroke **non-fluent aphasia** (e.g. Broca), subacute up to 12 months. It complements professional care and never replaces it. It never promises a cure (never "bisa bicara lagi").
- **Patient:** big UI, minimal text, one phrase per screen, no time limit, no "fail" sounds. Tap button on the LEFT by default (configurable).
- **Caregiver:** operates the app and inputs clarity scores. Uses the same account as the patient.
- **Therapist (OPTIONAL):** separate account. Reviews recordings, corrects scores, sets level and mode.
- **Mode Mandiri (default):** patient + caregiver only. Every feature except therapist review must work without a therapist.
- **Mode Terpantau:** active only after a therapist redeems the patient's invite code.
- **Without a therapist:**
  - Onboarding includes a simple comprehension screening for the caregiver (e.g. "Bisakah pasien mengikuti perintah sederhana?"). If failed, gently recommend a health professional.
  - The level is set and adjusted automatically. Copy says "level awal, akan menyesuaikan otomatis", never "perlu konfirmasi terapis".
  - A printable/shareable progress summary is available for doctor visits.
  - Gently encourage a check-up at rehabilitasi medik or puskesmas, without blocking usage.
- Competition MVP (MTIC 2027): dummy or consented data only.

## Core features
1. **Karaoke (MIT-based, "Lagu Sorot"):**
   - Two synthetic pitches a minor third apart (3 semitones). Stressed syllable is high. Left-hand tap per syllable.
   - Turns: A = Kiki sings (not scored); B = patient sings (recorded, scored).
   - Steps: Lihat & dengar → Nyanyi bersama → Suara memudar → Ulang sendiri → Pakai (answer a question).
   - Guide volume on turn B: level A 50%, B 30%, C 0–10%.
2. **Mode Berirama:** monotone speech, one syllable per metronome beat, metronome fades out. Scores rhythm and clarity only.
3. **Papan Frasa:** mastered phrases become buttons that play the patient's best own recording (fallback TTS).
4. **Komunitas** (replaces "Pojok Cerita"): support and knowledge from other families and professionals. Two sections: **Cerita** (experiences using Lantun and recovery stories) and **Berbagi Ilmu** (care and communication tips from health professionals and families). Posts are read aloud sentence by sentence with the TTS module (Web Speech API, id-ID), with a sentence highlight. See "Komunitas rules".
5. **Progress** (+ printable summary) and **therapist review** (Mode Terpantau only).
6. **Settings:** light/dark, large text, UI language ID/EN (training content stays Indonesian), tap hand, latency calibration, guide volume.

Product roles: **Latihan** = recovering speech, **Papan Frasa** = communicating now, **Komunitas** = support and knowledge.

## Komunitas rules
- Reading and listening to posts needs NO login and works in Mode Mandiri (published feed and opened posts are cached for offline).
- Writing posts, replying, and reporting require Supabase Auth login. Writing is never queued offline.
- Every new post or reply is `pending` until an admin approves it. Editing a post sets it back to `pending`. Admins are listed in `app_admins` (managed only via the SQL editor); moderation goes through the `moderate_post` / `moderate_reply` RPCs.
- Posts from families in "Berbagi Ilmu" always show the label: "Pengalaman keluarga, bukan saran medis".
- The "Tenaga kesehatan" badge is only for accounts verified manually by an admin (`health_professional_verifications`).
- No photos, audio uploads, or links in MVP posts. Aliases only, never real names, hospital names, or medical claims.
- A persistent disclaimer is shown in Komunitas: "Konten komunitas bukan pengganti saran dokter atau terapis."
- Sample posts are fictional, flagged `is_sample`, and show the text "Contoh" in the UI.

## Domain rules
- Levels: A ≤70 bpm, 2–3 syllables. B ≤90 bpm, 3–5 syllables. C ≤110 bpm, ≥5 syllables.
- Per-phrase scores (0–2):
  - Rhythm: automatic. Taps vs beats after latency offset. Tolerance A ±200ms, B ±150ms, C ±120ms.
  - Intonation: automatic, karaoke only. Pitch-contour DIRECTION vs target, relative semitones, never absolute pitch. Null when voiced frames < 50%.
  - Clarity: human (caregiver; therapist may correct).
  - Support level: full | partial | independent.
- Session % = earned / max points (null scores excluded).
- Level up when ≥80% in 2 consecutive sessions. Level down when <50%. Clamp A..C.
- Recommendation is rule-based.
  - First filter by level (tempo, phrase length, vocabulary).
  - Then weight: genre/artist 35%, functional phrases 25%, age proximity (songs popular at age 15–30) 20%, chorus repetition 10%, history 10%.
  - Show top 3 with reasons. Patient choice always wins.
- Content: original songs/melodies only, no copyrighted lyrics.
- Safety:
  - New or worsening neuro symptoms → stop and show F.A.S.T. + "Hubungi 119 / IGD".
  - Mood "tired" → shorter session (good/okay/tired = 20/15/10 min).
  - Dose suggestion: 20–30 min, 5×/week.

## Stack
- Next.js 16 App Router + TypeScript strict. Uses `src/proxy.ts` (not middleware.ts). Read `node_modules/next/dist/docs/` when unsure.
- Tailwind CSS. **shadcn style base-nova (Base UI) — use Base UI component APIs**, not Radix.
- next-themes, next-intl (cookie `LANTUN_LOCALE`, no locale in URL), Zustand, zod, react-hook-form.
- Dexie (IndexedDB), Supabase (@supabase/ssr; clients in `src/core/supabase`, already exist — do not recreate).
- Tone.js + Web Audio, pitchy, Recharts.
- PWA: @serwist/turbopack.
- Tests: Vitest + Testing Library, Playwright (mobile Safari + Pixel).
- Package manager: npm. Use `npm.cmd` in PowerShell.

## Folder structure
```
src/
  app/                    # routes only: thin pages composing features
    (auth)/ (patient)/ (therapist)/ offline/ serwist/ lab/   # (patient) holds /komunitas/*; (therapist) holds /admin/moderasi
  features/<feature>/     # training, rhythm, phrase-board, community, progress, therapist, auth, settings, onboarding
    components/ hooks/ lib/ types.ts index.ts
  core/
    domain/               # pure functions: mit, scoring, leveling, recommendation, board
    audio/                # audio context, synth, metronome, recorder, pitch, latency
    tts/                  # TTSEngine interface + WebSpeechTTS
    data/                 # repository interfaces, Dexie local store, Supabase remote, sync
    supabase/             # client.ts, server.ts, session helper
    config/env.ts         # zod-validated env
  components/
    ui/                   # shadcn (base-nova); edit only to extend variants
    brand/                # Kiki, Logo
    layout/               # PatientShell, TherapistShell, nav, safety/
    common/
  content/                # phrases.json, songs.json + zod schemas
  i18n/                   # config, request, messages/id.json, en.json
  types/database.types.ts
  proxy.ts
supabase/migrations/ supabase/seed.sql supabase/README.md
e2e/
```

## Engineering rules
- **Functional core, imperative shell.** Domain logic is pure, typed, and unit-tested. React only orchestrates.
- **Dependency inversion.** UI depends on interfaces (TTSEngine, Recorder, SessionRepository, …). Implementations are injected via providers so tests can use fakes.
- **Server Components by default.** Add "use client" only where browser APIs or state are needed. Mutations go through Server Actions or RPC.
- **Validate every boundary with zod:** env, JSON content, Supabase rows, forms.
- **TypeScript and exports:** no `any`. Named exports only (default exports only where Next.js requires them). kebab-case filenames.
- **Components and state:** small single-purpose components and hooks. No prop drilling beyond 2 levels (use context or a store). Training flow is an explicit state machine with pure transitions.
- **Copy:** all UI strings in i18n messages, never hardcoded. Tone: warm, short, polite "Anda". Praise effort, not results.
- **Accessibility:** touch targets ≥56px, visible focus, aria-live for turn changes, AA contrast in both themes, respect prefers-reduced-motion.
- **Hygiene:** comments only for non-obvious logic. No commented-out code. No console.log.
- **Verification:** after each task, run `npm.cmd run lint`, `typecheck`, `test`, `build` and fix all errors.
- **Scope:** do not edit `.github/`. Keep `.prettierignore` excluding `.github` and `AGENTS.md`.
- **Reply format:** a short list of changed files and manual steps. No long explanations.

## Data rules (Supabase)
- Schema lives in `supabase/migrations/`. RLS is on for every table. Therapists have SELECT only; their writes go through RPCs (`review_attempt`, `set_patient_plan`, `redeem_invite_code`). Patients create codes via `create_invite_code`.
- Column grants forbid updating `id`, `patient_id`, `started_at`, and `session_id`. Sync must:
  - First insert with `ignoreDuplicates` (ON CONFLICT DO NOTHING).
  - Then send later changes with `.update()`, excluding key columns.
  - Never use merge upserts on `sessions` or `phrase_attempts`.
- IDs for sessions and attempts are client-generated UUIDs (offline-first, idempotent).
- Storage uploads:
  - Bucket `recordings`, path `{patient_id}/{session_id}/{attempt_id}.{ext}`.
  - contentType without codec parameters (`audio/webm` | `audio/mp4`).
  - `upsert: false`. Treat "Duplicate/already exists" as success.
- Never store real names. Patients use an alias. Recordings are sensitive personal data (UU 27/2022).

## Agent skills (.github/skills) — these belong to THIS project
Before any UI work, read the relevant SKILL.md files and apply them within the Lantun constraints above.
- **purposeful-product-ui:** default for every screen (layout, hierarchy, component choices).
- **professional-ux-designer:** flows and usability — onboarding, training steps, caregiver scoring, therapist dashboard, empty/error states, accessibility.
- **signature-frontend-design:** brand identity — Kiki, Logo, color/typography polish, home and result screens.
- **immersive-frontend:** motion only — Kiki animations, syllable highlight, beat pulse, celebration. Keep it gentle: no flashing, no fast or large motion, no parallax/3D. Always honor prefers-reduced-motion. Never distract from the phrase being trained.

Priority when skills conflict: patient safety & accessibility (AGENTS.md) > professional-ux-designer > purposeful-product-ui > signature-frontend-design > immersive-frontend.

## Design tokens (warm & friendly)
- **Light:** bg #FFF8EE, card #FFFFFF, ink #4A3426, muted #9B8574, primary/amber #F2A541 (pressed #C9802A), mint #7FC4A0, peach #F7C9A8, danger-soft #FBE1DC.
- **Dark (warm, not pure black):** bg #1E1712, card #2A211B, ink #F5E9DC, muted #B9A595, same accents slightly desaturated.
- **Typography:** Nunito (next/font). Patient base 18px; phrase text 40–48px bold. Large-text mode scales the root to 118%.
- **Shape and interaction:** radius 20–24px. "Pressable" = bottom shadow in the darker shade; pressed = translateY(4px).
- **Areas:** patient area is playful with Kiki visible. Therapist area is calm, denser, data-first, with Kiki only as a small accent.
- **Mascot Kiki:** yellow canary with a mint scarf. Poses: idle, wave, sing, listen, tap, cheer, rest. Never a sad or fail pose.
