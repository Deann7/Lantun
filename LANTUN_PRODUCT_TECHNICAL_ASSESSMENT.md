# LANTUN — Product & Technical Assessment

Assessment date: 2026-12-31 · Scope: whole workspace (`src/`, `supabase/`, `scripts/`, `public/`, `e2e/`) · Mode: **read-only assessment** (no source change proposed here is implemented).

> **How to read this report.** Every finding is tagged **Verified** (observed in code, data, or a measurement I ran), **Inferred** (follows logically from verified facts), or **Unverified** (needs a device, a listener, a lawyer, or an external check). Perceptual audio quality was **not** listened to; no scores in this report claim otherwise.

> **Disclosure (process).** Before this assessment brief arrived, I started making core fixes in this session (sync, data hooks, training hook). Those edits violate the "do not modify source" rule of this phase, so I **reverted all of them**. After the revert, `tsc --noEmit` is clean and `vitest run` passes (20 files, 107 tests). The only new file is this report. The defects I found during that early review are included below as TEC findings.

---

## 0. Important framing: the brief and the product do not fully match

The brief describes learning materials, news, reading articles, a graded assessment with questions, cover images, and an AI voice provider. **Lantun, as implemented, is a speech-rehabilitation PWA (post-stroke non-fluent aphasia) built around melodic-intonation-style practice.** Verified by searching the whole `src/` tree (`article|artikel|news|berita|quiz|kuis|assessment|bacaan`): there is **no news section, no article model, no quiz/question bank, no cover-image pipeline, and no runtime AI service**. What exists instead:

| Brief concept | What Lantun actually has |
|---|---|
| "Learning phrases" | 36 hardcoded phrases (`src/content/phrases.json`) |
| "Songs / culturally relevant material" | 12 "songs" that are playlists of 4 phrases at a BPM, with **no melody or lyrics** (`src/content/songs.json`) |
| "AI audio" | Pre-generated MP3s from a Python script using **edge-tts** (`scripts/generate-kiki-voice.py`) + browser Web Speech as fallback |
| "Assessment (≈2 questions)" | Onboarding **caregiver screening with 2 yes/sometimes/no questions** (`src/i18n/messages/id.json:176-177`) |
| "Reading materials / news" | Not present. Closest: **Komunitas** posts (Supabase, moderated), read aloud by browser TTS |
| "Community Board" | **Komunitas** (Cerita + Berbagi Ilmu) — implemented and well-guarded |

Sections 5–8 therefore assess feasibility against the existing architecture rather than reviewing features that do not exist. Also note that `AGENTS.md` fixes several product constraints (original songs only, no copyrighted lyrics, patient safety copy) that bear directly on the "cultural songs" idea in §5.1.

---

## 11.1 Executive Summary

**Current condition.** Lantun is a *technically solid MVP with a thin content layer.* The engineering core (offline-first storage, MIT-style 5-step flow, rhythm/intonation scoring, therapist sync, moderated community, PWA) is well structured and tested (107 unit tests pass, TypeScript strict). The *learning content and voice* — the things a patient actually experiences — are the weakest part: small, hardcoded, unreviewed, and voiced by single-syllable TTS clips that are pitch-shifted rather than sung.

**Most significant problems**
1. **"Sung" audio is not singing.** Each sung syllable is a separate edge-tts utterance with a pitch offset (AUD-001). I measured the generated files: the intended minor third (3 st) is met on average (2.76 st) but 7 of 67 syllables are wrong (e.g. −6.8 st, +6.8 st, one unmeasurable), and the "low" note itself wanders between ~178 and ~340 Hz across syllables, so the melody is not a stable two-note tune.
2. **Voice provider is an unofficial client** (edge-tts), which the script's own docstring says should be replaced before production (AUD-003).
3. **Content is a 36-phrase JSON file with no authorship, review, source, or version trail** (LRN-001, LRN-005), and the cultural vision (national/regional songs, keroncong) has no home in the data model yet.
4. **No real assessment of learning** exists beyond a 2-question caregiver screening and a 3-point caregiver clarity rating (ASM-001/002). Level changes are driven by that subjective rating plus automatic scores (ASM-003).
5. **No content management**: nothing can be added without a developer, Python, ffmpeg, and a redeploy (CMS-001/002).
6. **A few core-reliability gaps** can strand a session or lose data (TEC-004/005/006).

**Root causes.** (a) Audio was built for *prototype speed* (free TTS, one voice, pitch offsets) rather than for *musical/prosodic correctness*; (b) content is code, not data; (c) the product vision (cultural learning, reading, assessment) has not yet been translated into models or workflows; (d) the quality-assurance loop (human review, objective audio checks, CI) does not exist yet.

**Maturity.** Product: **prototype/MVP** (clear concept, thin content, no content ops). Technical: **solid MVP** (good layering, tests; gaps in resilience, CI, security hardening).

**Immediate priorities (all need approval before any implementation)**
1. Decide the audio strategy (§4.6): recommended **hybrid** — human-recorded/sung core material + pre-generated neural TTS for everything else.
2. Add an objective audio QA gate (interval, duration vs. beat) and replace/validate the 7 bad syllable pairs.
3. Move content out of source into a reviewed, versioned store (schema in §7.3).
4. Fix the three resilience defects in the training/data path (TEC-004/005/006).
5. Clarify product scope for "news/reading" — it is a new feature, not a repair (see §0).

**Overall recommendation.** *Keep the architecture; do not rewrite.* Invest next in **audio fidelity, content operations, and clinically defensible assessment rules**, then add reading content as a small extension of the existing Komunitas/Supabase stack.

---

## 11.2 Current Feature Inventory

| Feature | Current Implementation | Data Source | Status | Evidence | Issues |
|---|---|---|---|---|---|
| Onboarding (profile, taste, screening) | 5-step flow, alias + birth year + genres/artists | Dexie (`profile`) | Implemented | `features/onboarding/components/onboarding-flow.tsx` | Screening answers collapse to one boolean (ASM-001) |
| Caregiver comprehension screening | 2 questions × yes/sometimes/no | i18n strings (hardcoded) | Hardcoded | `screening-step.tsx`, `profile-form.ts:7-8`, `id.json:176-177` | Not a validated instrument; no scoring depth |
| Karaoke training (5 steps) | Pure state machine + turn runner | `phrases.json`, `songs.json` | Implemented | `training/lib/flow.ts`, `turn-runner.ts` | Content volume small (LRN-001) |
| Rhythm mode | Metronome + low-pitch clips | Same content | Implemented | `turn-runner.ts:72,114,128` | Not truly monotone (AUD-006) |
| Kiki sung-syllable audio | 68 syllables × low/high MP3 | `kiki-voice.json` + `public/voice/kiki` | Implemented (pre-generated) | `generate-kiki-voice.py:23-29,85-88` | Pitch-shifted TTS; 7/67 intervals off (AUD-001) |
| Phrase/question voice | edge-tts MP3 by exact text, Web Speech fallback | `kiki-voice.json` | Implemented | `clip-tts.ts:43` | Exact-match lookup; silent voice switch (AUD-004) |
| Microphone recording | `MediaRecorder` webm/mp4 | Dexie `recordings` | Implemented | `core/audio/recorder.ts` | Hang/leak edge cases (TEC-008) |
| Pitch/intonation scoring | pitchy autocorrelation, direction vs target | Computed | Implemented | `core/audio/pitch.ts`, `domain/scoring.ts:84` | Speaker bleed unverified (AUD-008) |
| Rhythm scoring | Tap time vs beat time, latency-corrected | Computed | Implemented | `domain/scoring.ts:21` | Scores taps, not speech onsets (AUD-008) |
| Clarity scoring | Caregiver 0/1/2 (skippable) | Dexie | Implemented | `caregiver-score-card.tsx` | Subjective, uncalibrated (ASM-002) |
| Speech recognition / pronunciation evaluation | — | — | Not implemented | grep for `SpeechRecognition`, STT vendors: none | By design today |
| Auto leveling | Rule: ≥80% ×2 up, <50% down | Dexie sessions | Implemented | `domain/leveling.ts:22`, `use-training-session.ts:101-125` | Tiny sessions can trigger changes (ASM-003) |
| Song recommendation | Rule-based weights | `songs.json` + profile | Implemented | `domain/recommendation.ts:3,59` | Only 12 songs |
| Papan Frasa (phrase board) | Mastered phrases → own recording, TTS fallback | Dexie | Implemented | `phrase-board/hooks/use-board-player.ts:25-69` | Server table `phrase_board_items` unused by client (TEC-007) |
| Progress + printable summary | Stats + Recharts | Dexie | Implemented | `features/progress` | Not deeply reviewed |
| Komunitas (Cerita, Berbagi Ilmu) | Supabase feed, read w/o login, write w/ login | Supabase `community_*` + Dexie cache | Implemented | `community/lib/gateway.ts`, `0003_community.sql` | Text-only, 50-item cap (COM-002) |
| Moderation | Admin queue + RPCs | Supabase | Implemented | `moderation-queue.tsx:124-126`, `0003:231-319` | Admin set via SQL only |
| Read-aloud of posts | Browser Web Speech, per sentence | Browser voices | Implemented | `use-sentence-player.ts:28`, `sentences.ts:1` | Device-dependent voice (AUD-007) |
| Therapist review & sync (Mode Terpantau) | Offline-first sync, RPC reviews | Supabase | Implemented | `core/data/sync.ts:176` | Concurrency, unbounded pulls (TEC-001/002) |
| Auth | Supabase Auth, role in metadata | Supabase | Implemented | `0001_init.sql:149-178` | Self-selected therapist role (TEC-009) |
| PWA/offline | Serwist + offline page + Dexie | — | Implemented | `app/sw.ts` | Device behaviour **Unable to verify** |
| Safety (F.A.S.T. / 119) | Dialog + stop-session event | i18n | Implemented | `components/layout/safety/*` | Not deeply reviewed |
| Settings (theme, text size, tap hand, latency, guide volume) | Zustand persisted | localStorage | Implemented | `features/settings/store.ts` | — |
| **News / reading articles** | — | — | **Not implemented** | grep: no matches | New feature (CMS-001) |
| **Learning assessment / quiz** | — | — | **Not implemented** | grep: no matches | New feature (ASM-001) |
| **Cover images / image hosting** | Only logo + Kiki SVG | `public/official` | Not implemented | `next/image` only in `brand/logo.tsx` | UX-002 |
| **Runtime AI generation** | — | — | Not implemented | No AI SDK/keys in code or `package.json` | Reduces cost/risk (TEC-012) |
| Content management UI | — | — | Not implemented | — | CMS-002 |

---

## 11.3 Product Readiness Scorecard

**Rubric (0–100).** 0–20 absent · 21–40 prototype / hardcoded · 41–60 partly working with significant gaps · 61–80 solid with known gaps · 81–100 production-grade *and verified*. `N/A` = insufficient evidence (I did not run listening tests, device tests, or e2e).

| Dimension | Score | Evidence | Main problem |
|---|---|---|---|
| Audio quality | **N/A** (perceptual). Instrumental only: 60/67 syllable intervals within 2–4 st | Measurement in AUD-001/002; no listening test | Not sung; inconsistent pitch/length; unofficial provider |
| Learning content | **35** | 36 phrases / 12 playlist-"songs", no sources/review (`phrases.json`, `songs.json`) | Small, hardcoded, no cultural material, step-5 prompt mismatches |
| Assessment quality | **N/A** | No learning assessment exists; 2-question screening + 3-point caregiver rating | Feature absent; leveling driven by subjective scores |
| Content management | **10** | No CMS; content in JSON/i18n/SQL | Developer + Python + redeploy for every change |
| UI/UX | **70** (code review only; no device/visual test) | Patient-first nav, accessibility-aware components, e2e axe spec exists (not run) | No imagery pipeline; hierarchy fine today; unverified on devices |
| Community Board | **75** | RLS, pending-by-default, rate limits, reports, labels (`0003`) | Scope/feature fit fine; text-only, 50-item cap, TTS quality |
| Technical architecture | **78** | Layered core, DI via interfaces, offline-first, zod boundaries | Resilience gaps, CSP, role self-selection, no CI |
| Maintainability | **80** | Strict TS, 107 passing unit tests, clear folders | Hooks/turn-runner untested; manual audio pipeline |

---

## 4. Assessment A — Audio and Voice Quality

### 4.2 Audio architecture (verified)

| Item | Finding | Evidence |
|---|---|---|
| Provider | **edge-tts** (unofficial Python client of Microsoft Edge's online read-aloud TTS; GitHub description: "No Edge or API key needed") | `generate-kiki-voice.py:5,75,85`; github.com/rany2/edge-tts |
| Model / version | Not exposed; edge-tts selects the service-side neural model. **Unverified** which model version | — |
| TTS engine at runtime | None (pre-generated MP3). Fallback: browser `speechSynthesis` | `core/tts/*` |
| STT engine | **None** | grep |
| Voice | `id-ID-GadisNeural` (female) | `generate-kiki-voice.py:23` |
| Locale | `id-ID` (Web Speech default `id-ID`) | `web-speech-tts.ts:15` |
| Rate / pitch | Phrases: `-12%` / `+18Hz`. Sung: `-25%`; low `+8Hz`, high `+38Hz` | `generate-kiki-voice.py:24-29` |
| Format | MP3, files named `sha1(text)[:12].mp3`; 178 files (36 phrase + question clips + 68×2 syllables) | `public/voice/kiki`, `kiki-voice.json` |
| Pre/post-processing | Leading/trailing silence trimmed on sung clips with ffmpeg `silenceremove`; phrase clips untrimmed | `generate-kiki-voice.py:31-45,88` |
| Segmentation | Hand-authored `words[][]` syllables in JSON; schema checks they spell the text and fit the level | `schemas.ts:27-38` |
| Stress/pitch pattern | Penultimate syllable of **each word** = HIGH; others LOW | `mit.ts:73-82`, `mit.ts:43` |
| Storage / caching | Static files in `public/`, service worker runtime cache (`defaultCache`); manifest committed | `app/sw.ts:20` |
| Playback | Web Audio `AudioBufferSource` for syllables; `<audio>` for phrase clips; synth tone if a clip is missing | `synth.ts:85-107`, `clip-tts.ts` |
| Pronunciation evaluation | None. Caregiver rates clarity; app scores tap rhythm and pitch *direction* | `scoring.ts`, `caregiver-score-card.tsx` |

```mermaid
flowchart LR
  A[phrases.json<br/>text + hand syllables] --> B[generate-kiki-voice.py<br/>manual, offline]
  C[id.json question strings] --> B
  B -->|edge-tts id-ID-GadisNeural<br/>rate/pitch offsets| D[raw MP3 per text<br/>and per syllable low/high]
  D -->|ffmpeg trim silence<br/>sung clips only| E[public/voice/kiki/*.mp3<br/>+ kiki-voice.json]
  E --> F[Next.js static + Serwist cache]
  F --> G{Runtime}
  G -->|known text| H[ClipTTS: Audio element]
  G -->|unknown text| I[WebSpeechTTS: browser voice]
  G -->|Kiki turn / guide| J[turn-runner: decode clips<br/>AudioBufferSource at beat times]
  J -->|clip missing| K[GuideSynth sine/triangle tone]
  L[Patient mic] --> M[MediaRecorder + PitchTracker]
  M --> N[scoreRhythm taps / scoreIntonation direction]
```

### 4.3 Root-cause analysis

| # | Suspected cause | Verdict | Evidence | Confidence |
|---|---|---|---|---|
| 1 | Poorly constructed phrases | **Partly** — phrases are short, functional, plausible; but prompts/phrases are loosely matched (LRN-002) and not reviewed | `phrases.json`, `id.json:231-237` | Medium |
| 2 | Incorrect segmentation | **Possible** — hand-syllabified; e.g. `mau → ma-u`, `ayo → a-yo` should be checked by a linguist | `phrases.json` | Low (unverified) |
| 3 | Incorrect punctuation | **Unlikely** for phrase clips (no punctuation); **possible** for community text (regex splits on `. `, so "dr. Rina" splits) | `sentences.ts:1` | Medium |
| 4 | AI model limitations | **Likely contributor** — a TTS model asked for a single syllable ("ha", "ta", "ter") has no phrase context; pitch offsets on isolated syllables are applied unevenly (measured) | AUD-001 | High (measurement) / Medium (perception) |
| 5 | Wrong language/locale | **No** — `id-ID` end to end | `generate-kiki-voice.py:23` | High |
| 6 | Generation settings | **Yes** — fixed `+8/+38 Hz` offsets are voice/syllable-agnostic; `+18Hz` uniformly raises phrases; no SSML | `generate-kiki-voice.py:24-29` | High |
| 7 | Playback interruptions | **Possible** — long syllable clips overlap the next beat (AUD-002); community TTS re-resolves voices per sentence (`web-speech-tts.ts:69,74`) | measurement; code | Medium |
| 8 | Pre/post-processing | **Partial** — sung clips trimmed, phrase clips not; no loudness normalisation observed | script | Medium |
| 9 | No pronunciation guidance | **Yes** — no phonetic hints, no slow/normal pair, no lexicon | content schema | High |
| 10 | STT/pronunciation evaluation limits | **N/A** — there is none, so errors cannot originate there; it is a *capability gap* | grep | High |

Problem classes: **Speech synthesis** = causes 4, 6, 7, 8. **Learning content** = 1, 2, 9. **Speech recognition** = absent (capability gap, not a defect).

### 4.4 Audio quality benchmark

**Listening scores: N/A — I cannot listen.** Instead, objective measurements I ran on the committed sung clips (method below), plus a manual protocol.

**Objective measurement (non-destructive; method: ffmpeg → 16 kHz mono → frame-wise autocorrelation f0 → median per clip; ≈ crude estimator, octave errors possible, short clips unreliable).**

| Metric | Result |
|---|---|
| Syllables with both low & high measurable | 67 of 68 (`ha` high clip: 0 voiced frames) |
| Mean low→high interval | **2.76 st** (target 3.0) · sd 1.46 |
| Within 2–4 st | 60 / 67 |
| Outliers | `ir` 0.7 · `ki` 1.1 · `man` 1.4 · `sih` −1.2 (high is *lower*) · `ta` −6.8 · `ter` +6.8 |
| "Low" clip f0 range | ≈178 Hz (`lam`) to ≈340 Hz (`ta`,`to`) |
| Clip duration | min 207 ms · median 481 ms · max 1147 ms (`bil`) |
| Clips longer than the beat interval of the song they appear in | **35 / 215 syllable plays (16.3%)** — Level A 0/33, B 12/69, C 23/113 |
| Share of syllables sung HIGH | 46.3% |

**Reproducible manual listening procedure (to fill the benchmark honestly)**
1. Pick 10 phrases (3 per level + 1 from each category) and 5 songs; export each phrase clip and the Kiki-turn audio of the song (run `/train/<id>`, step 1).
2. Recruit ≥3 native Indonesian listeners incl. 1 speech-language pathologist (SLP) and, ideally, 1 older adult. Blind-order the clips.
3. Rate 1–5 for: naturalness, pronunciation, intonation, segmentation, rhythm, consistency (across 5 repeats of the same word), cultural suitability, intelligibility (also at 70% volume on a phone speaker).
4. Record free-text on: "sounds sung vs spoken", "melody stays on two notes", "syllables run into each other".
5. Report mean + range per dimension; treat any rating ≤2 as a blocker for Level-A content.

### 4.5 Alternative providers (official docs where reachable; everything else marked unverified)

| Option | Verified | Unverified (must check before choosing) |
|---|---|---|
| **edge-tts (current)** | Unofficial library of Edge's online TTS; no API key; the script docstring itself says to regenerate with Azure Speech for production (`generate-kiki-voice.py:5-7`) | Commercial rights for output; service stability |
| **Azure AI Speech** | Same voice name family (`id-ID-GadisNeural` is an Azure neural voice name per the script); official docs list TTS, STT, and **Pronunciation Assessment** as separate per-locale capabilities (learn.microsoft.com, updated 2026-12-17) | `id-ID` coverage per capability (TTS/STT/pronunciation assessment), SSML phoneme/lexicon support for Indonesian, pricing, custom voice |
| **Google Cloud TTS** | Voice families: Chirp 3 HD (GA, SSML + voice controls), Studio, Neural2, WaveNet, Standard | `id-ID` per family, pricing, whether Chirp 3 HD supports Indonesian |
| **ElevenLabs** | Eleven v4 "90+ languages", v3 "70+", Multilingual v2 "29", Flash v2.5 "32"; STT (Scribe) exists | Whether Indonesian is in each list, pronunciation dictionary behaviour, licensing/consent for commercial use |
| **OpenAI TTS** | `tts-1`, `tts-1-hd`, `gpt-4o-mini-tts` are **deprecated, shutdown January 6, 2027**; new work should use the Realtime API; usage policy requires disclosing the voice is AI-generated | Indonesian quality; not recommended for a new integration given the shutdown |
| **Gemini TTS** | `gemini-3.8-flash-tts` family; controllable style/accent/pace/tone; needs `v1beta` | Indonesian coverage and pricing; determinism for repeated clips |
| **Human recording** | Native speakers give correct prosody; rights are simple if contracted | Cost/time (project-specific) |
| **Singing synthesis** | **None of the above documents a singing/melody synthesis feature.** Do not assume TTS can sing | — |

Comparison on the requested axes (qualitative, from verified facts; cost/latency/commercial terms **unverified** for all vendors — check the vendors' pricing and terms pages):

| Axis | edge-tts | Azure | Google | ElevenLabs | OpenAI | Gemini | Human |
|---|---|---|---|---|---|---|---|
| Pre-generation fits cache model | ✔ | ✔ | ✔ | ✔ | ✔ (until shutdown) | ✔ | ✔ |
| Phrase/segment control | Rate+pitch only | SSML | SSML (family-dependent) | Tags/settings (model-dependent) | Prompt-style | Tags/metadata | Total |
| Custom pronunciation | None | Likely (SSML/lexicon) — verify | SSML — verify | Dictionary — verify | — | — | Total |
| Singing | No | No (documented) | No (documented) | Not documented | No | Not documented | Yes |
| Rights clarity | Weak | Contractual | Contractual | Contractual | Contractual | Contractual | Contract |

### 4.6 Audio generation strategy

| Approach | Quality | Scale | Cost | Maintainability | Cultural authenticity | Fit for Lantun |
|---|---|---|---|---|---|---|
| A. Real-time AI audio | Variable | High | Recurring + latency | Needs keys/server | Medium | ✘ Offline PWA, patient needs instant, repeatable audio |
| B. Pre-generated AI audio in storage | Good if validated | High | One-off | Good (already how it works) | Medium | ✔ for UI strings, questions, articles |
| C. Human-recorded | Best | Low | Per-minute | Fine if versioned | **Best** | ✔ for the 36 core phrases + songs |
| D. **Hybrid** | Best where it matters | Good | Moderate | Good | High | **✔ Recommended** |
| E. Externally produced upload | Depends | Good | Varies | Needs intake workflow | High | ✔ as the *intake path* for C |

**Recommendation (not implemented): D, hybrid.** Use human (and, for the melodic songs, a real vocalist) for Level A–C phrases and any song material; keep pre-generated neural TTS for long-form/reading and UI strings; never generate at request time. Add an objective gate (interval 2.5–3.5 st, no overlap with the beat, loudness consistency) so no clip ships without passing — the same checks that exposed AUD-001/002.

---

## 5. Assessment B — Learning Materials & Cultural Content

**Origin (verified).** Hardcoded JSON in the repo, validated by zod on import: 36 phrases (12 per level) and 12 songs (4 per level, each a list of 4 phrases). No database, no API, no AI generation. Content is hand-curated by the developer; no author/reviewer/source fields exist (`schemas.ts`).

**Quality.** Linguistically simple and *functionally useful* (needs, greetings, feelings, family) — a good fit for early aphasia therapy. Weaknesses: tiny volume; no personalisation by vocabulary, no phonetic difficulty grading (only syllable count + BPM); unreviewed syllabification; playlists are "songs" in name only.

### 5.1 Cultural direction — feasibility

| Capability | Supported by current architecture? |
|---|---|
| Phrase-based learning | ✔ today |
| Song-based learning | ◐ Only as a phrase playlist at a BPM. No melody/lyrics model |
| Pronunciation practice | ◐ Practice exists; no automatic pronunciation feedback |
| Listening exercises | ◐ Kiki turns serve as listening; no graded listening items |
| Vocabulary exploration / cultural explanations / history | ✘ No fields (`meaning`, `culturalNote`, `source`) |
| Audio per phrase / complete material | ✔ per phrase / ✘ complete melodic piece |

Distinguish **spoken lyrics** (a phrase read at rhythm — supported), **melodic singing** (pitch contour per syllable — only two pitches today), and **pronunciation exercises** (needs a reference audio + evaluation — absent). A real melody requires per-syllable pitch *and duration* data, not a two-level high/low flag.

**Rights (unverified; legal review needed).** Do not assume old/traditional songs are free: composition, lyrics, arrangement, and *each recording* carry separate rights; being old, "traditional", or an official national song does not by itself settle either. Indonesian copyright duration/ownership rules and any collecting-society obligations must be confirmed with counsel. Keroncong Kemayoran and regional songs need provenance checks per song. The current approach (original melodies "in the style of" named artists, no borrowed lyrics) is the safest and matches `AGENTS.md`. Note: naming artists in `styleOf` is internal; avoid showing it in marketing as endorsement.

### 5.2 Content QA — what exists vs. what is needed

| Mechanism | Exists? |
|---|---|
| Human content review / linguistic validation / cultural validation | ✘ |
| Source attribution, licence record | ✘ |
| Difficulty classification | ◐ syllable count + BPM only (`schemas.ts:27`) |
| Approval state, versioning | ✘ (git history only) |
| Audio quality approval | ✘ (this report is the first objective check) |

**Recommended workflow:** Draft → linguist (syllabification, naturalness) → SLP (level, functional value, safety) → cultural reviewer (if cultural) → rights clearance → audio QA (listening panel + objective gate) → approve → versioned publish with `reviewedBy`, `source`, `license`, `version`.

---

## 6. Assessment C — Learning Assessment & Question Quality

### 6.2 What exists (verified)

| Question | Answer |
|---|---|
| Where are questions stored? | i18n JSON: `onboarding.q1/q2` (`id.json:176-177`); step-5 prompts `training.question.*` (`id.json:231-237`) |
| Hardcoded or generated? | Hardcoded; **no AI** |
| Exact AI prompt | N/A (no AI) |
| Based on learning material? | No — screening is about the patient's state; step-5 prompts are one per *category* |
| Verified correct answers / distractors? | N/A (no right/wrong answers; yes/sometimes/no) |
| Scoring | Screening: pass unless any answer is "no" (`profile-form.ts:7-8`). Practice: rhythm (auto), intonation (auto), clarity (caregiver 0–2); session % = earned/max |
| Stored? | Screening: only a boolean `screeningPassed`. Attempts/sessions: Dexie (+ Supabase in Mode Terpantau) |
| Randomized / repeats? | Fixed order, same 2 questions |

**Conclusion.** The "two questions" the brief mentions are the **caregiver screening**. It is a reasonable *triage prototype* (copy is gentle, never blocks use), not an educational assessment and not a validated instrument.

### 6.3 Educational validity of representative items
- *"Bisakah pasien mengikuti perintah sederhana, misalnya 'angkat tangan'?"* — clear, observable, appropriate as a triage item; but one question cannot establish comprehension level, and only the pass/fail boolean is retained.
- *"Apakah pasien terjaga dan nyaman duduk selama sekitar 10 menit?"* — about stamina, not comprehension; useful for dose planning, mislabelled as comprehension screening.
- Step-5 prompts ("Bagaimana Anda menyapa seseorang?", "Apa rencana Anda hari ini?") are generic by category, so the *same* prompt precedes very different phrases. Examples where the phrase is a weak answer: **"Hari ini cerah"** for "Apa rencana Anda hari ini?"; **"Terima kasih"/"Selamat malam"** for "Bagaimana Anda menyapa seseorang?". *(Judgement; SLP review needed.)*

### 6.4 Recommended framework (feasibility)
Patients with aphasia may have impaired comprehension; classic quizzes can frustrate. Recommend separating:
- **Patient practice measures** (keep automatic + caregiver ratings; add objective items, e.g. repeat-after-Kiki accuracy once recognition exists).
- **Caregiver/family knowledge checks** (multiple-choice on Berbagi Ilmu articles) — here the proposed counts make sense: quick check 3–5, lesson 5–8, module 10–12. Do not exceed ~10 items for patients.
- A **structured, human-reviewed question bank** (each item: stem, options, correct key, rationale, linked objective/article, reviewer, version) is preferable to unrestricted AI generation, because correctness and cultural/clinical safety need accountability. If AI drafts questions, require review before publish.

Supportable now vs. new work: multiple-choice, vocabulary recognition, phrase completion/ordering — all **new** (no model). Listening and pronunciation tasks reuse audio + recorder but need evaluation logic.

---

## 7. Assessment D — Reading Materials & Content Management

### 7.1 Current state (verified)
No article/news model, route, or table. Content locations: JSON (`src/content`), i18n JSON, and **sample community posts embedded in a SQL migration** (`0003_community.sql:480-510`). No editor, no media storage, no preview/draft for official content. Community posts have status `pending|published|rejected|hidden` and an admin queue.

### 7.3 Architecture options & proposed model

| Option | Verdict for this stack |
|---|---|
| Hardcoded frontend | ✘ Requires deploy per article |
| Markdown in repo | ◐ Fine for a few editor-developers; still a deploy |
| **Database-managed (Supabase, already used)** | **✔ Recommended — no new infrastructure** |
| Rich text / headless CMS | Optional later; adds a vendor |

Conceptual model (proposal only; **no database changes made**):

```
articles
  id uuid PK
  slug text UNIQUE
  title text
  summary text
  body text                -- markdown; multi-paragraph, no fixed limit
  cover_image_url text NULL
  cover_image_alt text NULL      -- required when cover_image_url is set
  image_credit text NULL
  author_name text
  category text              -- e.g. cerita-budaya, bahasa, keroncong, perawatan
  status text                -- draft | in_review | published | archived
  published_at timestamptz NULL
  source_url text NULL
  content_version int
  reviewed_by uuid NULL
  created_at timestamptz, updated_at timestamptz
```
Reuse patterns already proven in Komunitas: RLS with `anon` read of published only, admin-only write RPCs, status transitions, Dexie cache for offline reading, sentence-by-sentence read-aloud.

### 7.4 Workflow capability matrix

| Capability | Today |
|---|---|
| Create article / multi-paragraph body | ✘ (community posts only, user-authored) |
| Upload cover image | ✘ |
| Preview | ✘ |
| Save draft | ✘ (community has `pending`) |
| Publish | ◐ moderation `publish` action (`moderation-queue.tsx`, `moderate_post`) |
| Edit published | ◐ author edit → back to `pending` (`0003:167-179`) |
| Archive | ◐ `hide` action |

---

## 8. Assessment E — UI/UX & Visual Assets

**Verified by code only; no browser/device session was shared, so visual quality, spacing, and motion are Unverified.**

- **Hierarchy (UX-001).** Bottom nav: Beranda, Papan, Komunitas, Progres (`patient-bottom-nav.tsx:12-15`). Practice is launched from Beranda, whose featured card is the recommended song (`home-screen.tsx:80`+). Komunitas is a peer tab but contains no daily-return mechanics (no feed push, no notifications) — consistent with the "supporting" intent in `AGENTS.md`.
- **Visual assets (UX-002).** Only Kiki (3 SVGs + an inline pose component), logo, and icons. Appropriate for a patient screen with minimal distraction; there is **no image pipeline**: `next/image` is used only in `brand/logo.tsx`, no remote image config, no placeholders/alt-text policy for content.
- **News/article journey (UX-003).** Feasible: Komunitas already has list → detail routes (`/komunitas`, `/komunitas/[id]`). A "Baca" section would copy this pattern; cards need image slots and `alt` enforcement.
- **Mobile/accessibility.** Touch-target and focus rules are enforced in components; Playwright suite includes an axe spec (`e2e/accessibility.spec.ts`) — **not run here**.
- **Image strategy (recommended).** Supabase Storage public bucket for editorial images (admin-only upload), `next/image` with `remotePatterns`, WebP/AVIF, intrinsic width/height + blur placeholder, mandatory alt text and credit/licence fields, lazy-load below the fold, **no decorative imagery on patient training screens**.

---

## 9. Assessment F — Community Board

**What it is (verified):** a *moderated reading-and-sharing board* with two sections (Cerita, Berbagi Ilmu), anonymous reading, authenticated writing/replying/reporting, pending-by-default moderation, aliases only, mandatory disclaimers and "Contoh" labels, per-day rate limits (5 posts / 20 replies, `0003:138-160,183-205`), RLS on every table, and offline cache of published content (`dexie-store.ts` `communityFeed/communityDetail`).

**Assessment:** It is *not* a social network — no feeds of follows, likes, DMs, media, or links. It already matches the "supporting feature" brief. **Recommendation: retain as is; do not extend socially.** Possible simplifications: postpone replies until moderation capacity exists; link relevant articles into practice results (not the reverse).

Residual points: feed capped at 50, replies at 100 with no pagination (`gateway.ts:76,98`); admin and professional verification only via SQL (`supabase/README.md`); read-aloud uses browser voices (AUD-007).

---

## 10. Assessment G — Technical Architecture & Maintainability

### Current state

```mermaid
flowchart TB
  subgraph Browser [PWA — Next.js 16 App Router]
    UI[features/* + components] --> Core[core/domain pure functions]
    UI --> Audio[core/audio: Web Audio, MediaRecorder, pitchy]
    UI --> TTS[core/tts: ClipTTS → WebSpeech]
    UI --> Store[(Dexie: profile, sessions, attempts, recordings, board, community cache)]
    Store <--> Sync[core/data/sync.ts]
    SW[Serwist service worker]
  end
  Content[(src/content JSON + i18n)] --> UI
  Voice[(public/voice/kiki mp3)] --> TTS
  Sync <-->|RemoteGateway| Supa[(Supabase: Auth, Postgres RLS, Storage recordings)]
  UI -->|community feed/writes| Supa
  Admin[/admin/moderasi server component/] --> Supa
  Script[scripts/generate-kiki-voice.py<br/>edge-tts + ffmpeg, manual] --> Voice
```

### Proposed future state (minimal change)

```mermaid
flowchart TB
  subgraph Browser
    UI --> Core
    UI --> Store[(Dexie)]
    UI --> TTS
  end
  subgraph Supabase
    Articles[(articles, phrases, songs, questions<br/>status + version + review)]
    Media[(Storage: images, audio)]
    RLS[RLS: anon reads published only]
  end
  Editor[Admin/Editor UI<br/>draft → review → publish] --> Articles
  Editor --> Media
  Audio[Audio intake: human recordings<br/>+ pre-generated neural TTS] --> QA{Objective audio gate<br/>+ listening panel}
  QA --> Media
  UI -->|cached read, offline| Articles
  UI --> Media
  CI[CI: lint, typecheck, unit, e2e, content validation] --> UI
```

### Cross-functional review

| Area | State |
|---|---|
| Frontend | Strong: server components by default, small hooks, state-machine training flow |
| Backend | Supabase only; no custom API; community/RPCs well designed |
| Database | RLS on every table, column grants, security-definer RPCs. Table `phrase_board_items` exists but the client never writes it |
| AI integration | None at runtime (positive for cost/offline/privacy) |
| Audio/Image storage | Audio static in repo; recordings in private bucket; no image storage |
| API security | See TEC-009 |
| Error/Loading states | Skeletons present; some data paths lack failure handling (TEC-004) |
| Caching | Dexie + Serwist; community offline cache |
| Performance | Fine at current scale; sync reads all blobs/reviews each cycle (TEC-002) |
| Accessibility | Designed in; e2e axe exists, not run |
| Testing | 107 unit tests pass; no tests for training hook, turn runner, sync hook; e2e not run; **no CI** |
| Deployment | No deploy/CI config in repo; `.env.local` exists (contents not inspected); `.env.example` lists only the two Supabase variables |

---

## 11.4 Detailed Findings

Severity: Critical / High / Medium / Low / Info. Confidence: High/Medium/Low.

### Audio

#### AUD-001 — "Sung" syllables are pitch-shifted isolated TTS, with unreliable intervals
- **Current:** Each syllable is synthesised alone with `+8Hz` (low) or `+38Hz` (high) (`generate-kiki-voice.py:28-29,85-88`). Comment claims ≈ +40 Hz = minor third, yet the offset between the two settings is 30 Hz.
- **Expected:** A stable two-note melody a minor third (3 st) apart, consistent across syllables.
- **Evidence (Verified, measured):** mean interval 2.76 st; 7/67 outside tolerance (`ta` −6.8, `ter` +6.8, `sih` −1.2, `ir` 0.7, `ki` 1.1, `man` 1.4; `ha` unmeasurable); low-clip f0 ≈178–340 Hz.
- **Root cause:** Hz offsets applied to a model that re-chooses base pitch per utterance; no verification step.
- **User impact:** Melodic contour may sound wrong or arbitrary; patient intonation target (direction only) can be contradicted by the guide.
- **Product impact:** Weakens the core MIT value proposition.
- **Severity:** High · **Confidence:** High (measurement) / Medium (perceptual; estimator is crude)
- **Recommended:** Replace with recorded/sung material (see §4.6) or, if TTS stays, generate whole phrases with SSML pitch contours and add an automated interval check.

#### AUD-002 — Clips overrun the beat, mostly at Levels B/C
- **Current:** `playBuffer` starts each clip at its beat and never truncates (`synth.ts:85-107`; `turn-runner.ts:114`).
- **Evidence (Verified):** 35/215 syllable plays (16.3%) are longer than the beat interval (A 0/33, B 12/69, C 23/113); longest clip 1147 ms (`bil`) vs 545–750 ms beats at B/C.
- **Impact:** Syllables bleed into the next one, hurting the clear one-syllable-per-beat model. **Severity:** Medium · **Confidence:** High.
- **Recommended:** Duration cap/fade per clip and QA gate on duration ≤ 85% of the shortest beat in use.

#### AUD-003 — Voice provider is an unofficial service client
- **Evidence (Verified):** `generate-kiki-voice.py:5-7,75,85`; edge-tts README states it needs no key and wraps Edge's online TTS. The script docstring itself says to regenerate with Azure Speech for production.
- **Impact:** Possible terms/availability risk; no SLA. **Severity:** High for any public/commercial release (legal reading **Unverified**) · **Confidence:** High on facts.
- **Recommended:** Move to a contractually licensed provider or human recordings before launch.

#### AUD-004 — Phrase clips: uniform prosody and fragile exact-match lookup
- **Current:** Same `-12%/+18Hz` for every phrase/question (`generate-kiki-voice.py:24-25`); runtime picks a clip only if `text.trim()` exactly equals the key (`clip-tts.ts:43`), otherwise silently switches to the browser voice. The manifest is built manually and `kikiVoiceSchema` only validates filename format, not coverage of `phrases.json`.
- **Impact:** Any copy edit or new string can change the speaking voice mid-flow; stale manifest is undetected. **Severity:** Medium · **Confidence:** High (code) / Medium (perceptual).
- **Recommended:** CI check that every spoken string has a clip; keyed IDs instead of text keys.

#### AUD-005 — Stress model marks a word-level peak on every word
- **Current:** `stressedIndicesOfWords`: penultimate syllable of each word is HIGH (`mit.ts:73-82`). Result: 46.3% of syllables are HIGH.
- **Impact:** Multi-word phrases alternate high/low like a sing-song rather than one natural phrase-level emphasis. Indonesian stress is weakly lexical, so the rule is a design assumption. **Severity:** Medium · **Confidence:** Medium (needs phonetician/SLP).
- **Recommended:** SLP/linguist-defined stress per phrase in content data (`stressIndices` as authored data, not computed).

#### AUD-006 — "Rhythm (monotone) mode" is not monotone
- **Evidence (Verified):** Rhythm mode still passes `voice: KIKI_SINGING` (`use-training-session.ts:208`), and `turn-runner.ts:72,114` plays the *low* clip per syllable; low clips vary ≈178–340 Hz (AUD-001).
- **Impact:** The guide in a mode meant to remove melody still carries pitch variation. **Severity:** Medium · **Confidence:** Medium.

#### AUD-007 — Read-aloud of posts depends on browser voices and per-sentence utterances
- **Current:** `WebSpeechTTS` (`web-speech-tts.ts`) speaks each sentence separately: `synth.cancel()` + voice lookup each call (`:69`), regex split on `[.!?…]\s+` (`sentences.ts:1`) so "dr. Rina" or "Bu. Ani" splits mid-sentence; base rate 0.8 (`use-sentence-player.ts:28`).
- **Impact:** Voice differs per device (Android/iOS/desktop) and from Kiki; pauses between sentences; availability of an `id-ID` voice is **Unverified** per device. **Severity:** Medium · **Confidence:** Medium.

#### AUD-008 — No pronunciation evaluation; rhythm measures taps, intonation may hear the guide
- **Current:** No STT. Rhythm compares **tap** timestamps to beats (`scoring.ts:21-52`), not speech onsets. Intonation = pitch-direction match (`scoring.ts:84-130`) on the mic stream while the guide plays from the speaker.
- **Impact:** The app can reward tapping accuracy while speech is unclear, and guide leakage into the mic could pollute the contour (**Unverified** — needs a device test with speakers on/off).
- **Severity:** Medium · **Confidence:** Medium. *Capability gap by design; relevant to the "pronunciation" vision.*

### Learning content

#### LRN-001 — Content is a small hardcoded dataset; "songs" have no melody or lyrics
- **Evidence:** 36 phrases, 12 songs (4 phrases each) (`phrases.json`, `songs.json`); songs carry `bpm`, `genre`, `styleOf`, `eraFrom/To` only.
- **Impact:** Cultural learning has no vehicle; replay value low. **Severity:** High (vs. product vision) · **Confidence:** High.
- **Recommended:** Extend the model (per-syllable pitch/duration, lyrics, cultural note, source) and move to a reviewed store (§7.3).

#### LRN-002 — Step-5 "Pakai" prompts are per category, not per phrase
- **Evidence:** `training-screen.tsx:207-211` shows `question.${phrase.category}`; examples in §6.3.
- **Impact:** Weak real-life transfer; confusing "answer with this phrase". **Severity:** Medium · **Confidence:** Medium (SLP review).

#### LRN-003 — Song playlists lack coherence
- **Evidence:** e.g. "Ayo Jalan" mixes *Ayo kita jalan / Hari ini cerah / Saya ingin istirahat / Selamat pagi Ibu*; "Segelas Air" includes *Hari ini cerah*. **Severity:** Low–Medium · **Confidence:** Medium.

#### LRN-004 — Difficulty is syllable count + BPM only
- **Evidence:** `schemas.ts:27-31`, `levels.ts`. No phonetic complexity (clusters such as `pang-gil-kan`, `ba-nyak`, `is-ti-ra-hat`), no frequency or personal relevance. **Severity:** Low–Medium · **Confidence:** Medium.

#### LRN-005 — No content QA, provenance, or versioning
- **Evidence:** §5.2. **Severity:** High for a health-adjacent product · **Confidence:** High.

#### LRN-006 — Licensing guard for cultural songs
- **Current:** Original melodies "in the style of" (Sheila on 7, Rhoma Irama, Chrisye, Hetty Koes Endang, Didi Kempot, Bimbo); no lyrics borrowed (consistent with `AGENTS.md`). **Risk:** adding existing songs/recordings without clearance. **Severity:** High *if* existing songs are added · **Confidence:** Low-legal (Unverified). Do not treat age as public domain.

### Assessment

#### ASM-001 — No learning assessment; screening is a 2-question boolean
- **Evidence:** §6.2; `profile-form.ts:7-8` (any "no" → not passed), only `screeningPassed` stored (`onboarding-flow.tsx:~40`). **Severity:** High for the stated objective, Info for MVP · **Confidence:** High.

#### ASM-002 — Clarity rating is subjective and skippable
- **Evidence:** `caregiver-score-card.tsx` (0/1/2, "Lewati penilaian" → `null`). Clarity enters session % and leveling (`scoring.ts:sessionPercent`). **Impact:** Level moves can hinge on uncalibrated judgments; nulls reduce the denominator and can inflate %. **Severity:** Medium · **Confidence:** Medium.

#### ASM-003 — Leveling can react to very short/abandoned sessions
- **Evidence:** `finalize` runs on stop/finish **and** on component unmount (`use-training-session.ts:101-135` and the cleanup effect that follows it); `decideLevel` uses any finished session with a non-null `scorePct` (`leveling.ts:22-50`), including a session ended after one attempt. Rule "<50% → down" applies to the latest session alone.
- **Impact:** One early exit with a low score can demote the patient (**Inferred**; not reproduced). In Mode Terpantau, the local level change is also pushed as the plan (`sync.ts:385+`). **Severity:** Medium–High (clinical) · **Confidence:** Medium.

#### ASM-004 — Question-bank and count proposals
- See §6.4. Recommended counts are for caregiver knowledge checks, not patient drills.

### Content management

#### CMS-001 — No article/news content system
- **Evidence:** grep, §7.1. **Severity:** High *if* reading/news is a product goal · **Confidence:** High.

#### CMS-002 — Every content change requires developer + Python + ffmpeg + deploy
- **Evidence:** `generate-kiki-voice.py` (manual run), `content/index.ts` (static import), `kiki-voice.json` committed. **Severity:** Medium · **Confidence:** High.

#### CMS-003 — Official posts only possible via SQL
- **Evidence:** sample posts are SQL inserts (`0003:480-510`); admin/verification via SQL (`supabase/README.md`). **Severity:** Low · **Confidence:** High.

### UI/UX

#### UX-001 — Navigation hierarchy matches "Lantun first" today (Info)
- `patient-bottom-nav.tsx:12-15`; featured recommendation on home. Risk appears only if reading/news get equal tab weight.

#### UX-002 — No image/asset pipeline for editorial content
- §8. **Severity:** Medium *if* articles are added · **Confidence:** High.

#### UX-003 — Visual/device quality unverified
- No browser or device was inspected; e2e and axe suites were not run. **Severity:** Info · **Confidence:** n/a.

### Community

#### COM-001 — Scope is appropriate; keep as supporting (Info)
- §9. 

#### COM-002 — Feed/reply caps without pagination
- `gateway.ts:76,98` (`limit(50)`, `limit(100)`). **Severity:** Low · **Confidence:** High.

#### COM-003 — Moderation depends on a single SQL-managed admin set
- **Severity:** Low (MVP) · **Confidence:** High.

### Technical

#### TEC-001 — Sync has no cross-instance single-flight
- **Evidence:** the running guard lives in each `useSync` instance (`use-sync.ts:17-25`); `AutoSync` and `LinkPanel` each create one, so two syncs can overlap. Inserts are idempotent, but edit/`mark()` timestamp updates can race (`sync.ts:220-237`). **Severity:** Medium · **Confidence:** Medium (**Inferred**).

#### TEC-002 — Unbounded/full pulls every 5 minutes
- **Evidence:** `fetchReviews` has no cursor or paging (`supabase-gateway.ts:144-150`) and runs each cycle (`auto-sync.tsx:11`); the upload loop calls `getRecording` for **every** attempt with a recording each sync (`sync.ts:283-286`), loading blob rows. A 1000-row API response cap would silently truncate reviews on large histories (**Unverified** for this project's configuration). **Severity:** Medium · **Confidence:** Medium.

#### TEC-003 — Store queries can apply out of order
- **Evidence:** `useStoreQuery` re-runs on every write and applies whichever promise resolves last (`core/data/context.tsx:59-75`). **Severity:** Low–Medium · **Confidence:** Medium.

#### TEC-004 — A storage failure can strand the training session
- **Evidence:** `submitScore` wraps `attempts.add` in `try/finally` with no `catch` (`use-training-session.ts:267-281`): on failure (e.g. quota), `pending` is cleared and `score-done` is never dispatched, so the flow stays in "scoring" with nothing to submit. `finalize` has no error handling (`:101-132`), so a failed write means no summary. **Severity:** Medium–High · **Confidence:** Medium (**Inferred**; not reproduced).

#### TEC-005 — Sessions are persisted before they are finished and can be orphaned
- **Evidence:** `begin` creates the session with `endedAt: null` (`use-training-session.ts:169-190`); closure happens only via `finalize` (stop/unmount). Killing the tab leaves it open forever; sync sends only `endedAt !== null` sessions (`sync.ts:220-228`), and attempts require a synced session (`:240-247`). **Severity:** Medium · **Confidence:** Medium.

#### TEC-006 — No request for persistent storage
- **Evidence:** grep for `storage.persist` returns nothing. Recordings and scores live only in IndexedDB. Some browsers may evict site data for non-installed sites (**documented browser behaviour, Unverified on target devices**). **Severity:** Medium · **Confidence:** Low–Medium.

#### TEC-007 — Server schema/client mismatch
- `phrase_board_items` is created in `0001_init.sql` and typed, but no client code writes it; profile edits (alias, birth year, favourites) are not pushed after the first `ensurePatient` (only the plan is, `sync.ts:385-420`). **Severity:** Low · **Confidence:** High.

#### TEC-008 — Audio edge cases
- `MediaRecorderRecorder.start` can be called concurrently (two `getUserMedia` prompts) and leaks the stream if the `MediaRecorder` constructor throws (`recorder.ts:77-95`); the turn finalizer awaits `recorder.stop()` with no timeout (`turn-runner.ts:157-170`) so a missing `onstop` could hang the turn; the metronome schedules late beats immediately after a background throttle (`metronome.ts` `scheduleClick` uses `Math.max(time, currentTime)`). All **Inferred**, not reproduced. **Severity:** Low–Medium.

#### TEC-009 — Security hardening
- **CSP** has only `frame-ancestors/base-uri/form-action/object-src` — no `default-src`/`script-src` (`next.config.ts:14-17`), so it gives little XSS protection.
- **Role is chosen at sign-up** through user metadata (`0001_init.sql:149-178`, `supabase/README.md`): anyone can register as a therapist. Access to patient data still requires a patient-issued invite code, but therapist identity is unverified.
- **Redeem-code attempts are unthrottled** (stated in `supabase/README.md`).
- `proxy.ts`/`session.ts:30` only refreshes the session ("no route protection yet"); the `(therapist)` layout has no guard — protection is per page (`requireTherapist`, `moderation-queue.tsx:124-126`). A new page added without the call would be open.
- **Positive:** RLS everywhere, column grants, RPC re-checks, private recordings bucket, sample posts flagged, aliases only.
- **Severity:** Medium · **Confidence:** High on facts.

#### TEC-010 — Test and delivery gaps
- **Verified now:** `tsc --noEmit` clean; Vitest 20 files / 107 tests pass. **Not run:** Playwright e2e (6 specs), lint, build. **Gaps:** no tests for `use-training-session`, `turn-runner`, `use-sync`, components; **no CI workflow** (`.github/` contains only agent skills). **Severity:** Medium · **Confidence:** High.

#### TEC-011 — Deployment and environment
- No deploy configuration in the repo; only two Supabase variables are documented; `.env.local` exists (not opened). Hosting target, secrets management, and backups are **Unverified**.

#### TEC-012 — No runtime AI dependency (Info/positive)
- No AI SDK in `package.json`, no keys in `src`. Cost, latency, privacy and offline behaviour are favourable; any future AI generation should remain a build-time, human-reviewed step.

---

## 12. Prioritised recommendations (proposals only — none implemented)

| Priority | Action | Findings |
|---|---|---|
| P0 | Decide audio strategy (hybrid) and a licensed provider; stop shipping unvalidated sung clips | AUD-001/002/003 |
| P0 | Fix training-flow resilience (score save failure, finalize, orphan sessions, persistent storage) | TEC-004/005/006 |
| P1 | Add objective audio QA gate + CI content/manifest validation | AUD-001/002/004, TEC-010 |
| P1 | Clinical review of leveling rules (minimum attempts per session; Terpantau interaction) | ASM-003 |
| P1 | Content model v2 (stress authored, melody data, cultural fields, provenance, version, review status) | LRN-001/005, AUD-005 |
| P2 | Supabase-backed reading content (`articles` + images) reusing Komunitas patterns | CMS-001, UX-002/003 |
| P2 | Sync hardening (single-flight, incremental review pull, upload selection) | TEC-001/002 |
| P2 | CSP and therapist-role verification | TEC-009 |
| P3 | Pronunciation evaluation research (provider-supported `id-ID`?) | AUD-008 |
| P3 | Caregiver knowledge checks with a reviewed question bank | ASM-004 |

## 13. Open questions for the Product Owner
1. Is "news/reading/assessment" a **new scope** for Lantun, or does the brief describe a different product/branch?
2. Who are the clinical (SLP) and linguistic reviewers, and will they sign off content?
3. Is Mode Terpantau meant to let the therapist *own* level decisions (and auto-leveling pause)?
4. Release target (competition demo vs. public)? It changes the weight of AUD-003 and TEC-009.
5. Budget/time for recording a vocalist and native speaker vs. continuing with TTS.

## Appendix A — Verification log
- `tsc --noEmit`: pass · `vitest run`: 20 files / 107 tests pass (after reverting my early edits).
- Audio measurement: ffmpeg decode + numpy autocorrelation over 136 committed syllable clips and ffprobe durations; script was run ad hoc (not saved in the repo). Estimator is crude (octave errors, very short clips).
- External docs consulted (2026-12-31): Azure Speech language support and pronunciation assessment pages; Google Cloud TTS voice list; ElevenLabs models; OpenAI text-to-speech guide (deprecation notice); Gemini speech generation; edge-tts GitHub page.
- **Not done:** listening tests, device/PWA tests, Playwright e2e, lint/build, visual review, legal review, pricing verification.
- No secrets were read or reproduced; `.env.local` was not opened.
