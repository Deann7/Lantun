---
name: signature-frontend-design
description: Portable frontend design system and anti-"AI slop" rulebook distilled from the AeroRelief web portal (flat neo-brutalist editorial look, hard black borders, offset shadows, display grotesque type, mono eyebrows, pill controls, purposeful motion). Use when building or restyling any landing page, marketing site, dashboard shell, or product UI that should look intentional instead of like a generic AI template.
---

# Signature frontend design

This skill encodes one specific visual language so that every page it produces looks authored, not generated. It is derived from the AeroRelief portal. Copy this whole folder to another project's `.github/skills/` (or paste it into `AGENTS.md` / `.github/copilot-instructions.md`) and swap the palette, fonts, and copy; keep the rules.

Read in this order:

1. This file: principles, signature, process, delivery checks.
2. [references/anti-slop.md](references/anti-slop.md): the banned patterns and their replacements. Read it before writing any markup.
3. [references/tokens.md](references/tokens.md): palette roles, type scale, spacing, borders, shadows, radii, z-index.
4. [references/recipes.md](references/recipes.md): copy-ready Tailwind classes and React components (hero, nav, section header, ruled list, marquee, reveal, counter, form, chat bubbles, footer).
5. [references/motion-and-a11y.md](references/motion-and-a11y.md): motion stack, reduced motion, hydration safety, no-JS fallback, focus, status honesty.

Complements (do not duplicate): `purposeful-product-ui` for task-first screens, `immersive-frontend` when the brief wants cinematic effects.

## The signature in one paragraph

Flat, saturated colour fields. Ink-black `2px` borders on everything that is a surface. Hard offset shadows (`6px 6px 0 #000`), never blurred drop shadows. Huge, tightly tracked display type with `clamp()` sizing. Small uppercase monospace eyebrows with a number (`01 — Section name`). Pill-shaped actions and navigation, large rounded panels (`1.75–2rem`), and chat or card items with one squared corner. Page rhythm is alternating full-width colour bands. Lists are ruled rows that invert to black on hover, not grids of identical cards. Illustration is custom SVG or CSS built from the brand's own geometric shapes, never stock imagery, emoji, or glowing 3D blobs. Motion is fast-out, short, and always has a purpose; everything still works with it turned off.

## Process (do these steps, in order)

1. **Interview the content, not the style.** Write down: audience, the one primary action, the worst misunderstanding the UI could cause, real copy and real numbers. If real copy is missing, ask or mark placeholders explicitly. Never invent testimonials, logos, metrics, or feature claims.
2. **Fix the tokens first.** Choose 4 to 6 flat colours with roles (see tokens.md), one display font, one body font, one mono font. Put them in `tailwind.config` (or CSS variables). No raw hex in components except inside SVG illustrations.
3. **Plan the page as bands.** List sections top to bottom, assign each a surface (`dark` / `light` / `accent`), a number, and one job. Alternate surfaces. Mark one hero statement, one interactive "proof" element (simulation, counter, live demo), one conversion moment.
4. **Build static first.** The page must read and navigate with no JS and no animation. Add motion after, per section, from the recipes only.
5. **Add one memorable object.** One bespoke illustration or interaction that could only belong to this product (AeroRelief: a draggable CSS-3D relay node and a six-step message journey simulator). Skip if the brief is a plain utility screen.
6. **Review against anti-slop.md** line by line, then run the delivery checks below.

## Hard rules (short form)

- One display font used big and heavy, one readable body font, one mono for labels, codes, numbers, timestamps. Never more than three families.
- Colour is flat. No gradient text, no purple-to-blue hero gradients, no glassmorphism cards, no neon glow. A single `backdrop-blur` is allowed on the floating nav only. Tiny functional gradients (a solar cell, a dot grid mask) are fine.
- Surfaces get `border-2 border-<ink>`; elevated surfaces get a hard offset shadow in ink or an accent colour. Never `shadow-lg` / `shadow-xl`.
- Radius vocabulary: `rounded-full` (buttons, nav, tags), `rounded-[1.75rem]`/`rounded-[2rem]` (panels), `rounded-2xl` (list items), `rounded-xl` (inputs). Do not mix in `rounded-md` / `rounded-lg` ad hoc.
- Hierarchy through type size, weight, spacing, and rules. Not through extra boxes, icons, or badges.
- Every heading is real content. No "Welcome to", "Unlock the power of", "Seamless", "Elevate", "Supercharge", "Revolutionize".
- Interactive things need hover, `focus-visible`, disabled, pending, error, and empty states. Hit targets at least `min-h-11` (44px), primary at `min-h-12` to `min-h-14`.
- Respect `prefers-reduced-motion`, keyboard, screen readers, narrow phones, and no-JS.
- Status text must be truthful (queued is not delivered). Do not animate a success the system has not confirmed.

## Delivery checks

Run what the repo provides (typecheck, lint, tests, e2e). Then verify in a browser at ~375px and ~1280px: no horizontal scroll, long text wraps, headline does not clip, focus ring visible on both light and dark bands, keyboard can reach and operate everything, reduced motion shows final state, page is readable with JS disabled. Report what was verified and what was not. Do not claim the result is flawless.
