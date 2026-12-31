# Design tokens

Values below are the AeroRelief instance. When porting, keep the **roles** and swap the values. Keep the proportions: one very dark ink, one deep brand colour, one vivid brand colour, one light accent for dark surfaces, a tinted off-white, a tinted divider, a muted text colour.

## Colour roles

| Token    | AeroRelief value | Role                                                                                                                       |
| -------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `void`   | `#000000`        | Ink: borders, hard shadows, one fully black band, hover-invert background                                                  |
| `navy`   | `#1D1C73`        | Default body text on light, dark band background, dark panels                                                              |
| `indigo` | `#3533CD`        | Primary action background, hero band, outgoing chat bubbles, light-surface focus ring, links                               |
| `azure`  | `#0081CC`        | Secondary brand. Large text and graphics only (fails body-contrast on light)                                               |
| `sky`    | `#70CBFF`        | Accent on dark surfaces: eyebrows, highlighted headline line, CTA on dark, selection colour; also a full light accent band |
| `paper`  | `#F5F8FF`        | Default page background (tinted off-white)                                                                                 |
| `mist`   | `#E4ECFF`        | Hover fill, read-only notices, subtle chips                                                                                |
| `line`   | `#C9D5EF`        | Dividers inside surfaces, empty input border                                                                               |
| `subtle` | `#4D5875`        | Secondary text on light                                                                                                    |
| `ok`     | `#1F7A55`        | Success text                                                                                                               |
| `alert`  | `#B3261E`        | Errors, destructive                                                                                                        |

Rules:

- Text on light: `navy` (primary), `subtle` (secondary). Text on dark: `white`, `white/85` (body), `white/75` to `white/70` (inactive), accent `sky`.
- Do not put `azure` body text on light. Do not put `sky` text on light.
- Primary button on light surface: `bg-indigo text-white hover:bg-navy`. On dark surface: `bg-sky text-void hover:bg-white`.
- Selection: `::selection { background: #70cbff; color: #000 }`.
- Section number labels use `text-indigo` on light and `text-sky` on dark.

`tailwind.config.ts` fragment:

```ts
theme: { extend: {
  colors: { void:"#000000", navy:"#1D1C73", indigo:"#3533CD", azure:"#0081CC", sky:"#70CBFF",
            paper:"#F5F8FF", mist:"#E4ECFF", line:"#C9D5EF", subtle:"#4D5875", ok:"#1F7A55", alert:"#B3261E" },
  fontFamily: {
    display: ["var(--font-display)", "system-ui", "sans-serif"],
    sans: ["var(--font-body)", "system-ui", "sans-serif"],
    mono: ["var(--font-mono)", "ui-monospace", "Consolas", "monospace"],
  },
}}
```

## Typography

Fonts (self-hosted through `next/font/google`, `display: "swap"`, CSS variables): Bricolage Grotesque (display), Instrument Sans (body), JetBrains Mono (mono). Swap for another characterful grotesque + neutral humanist sans + mono; keep the three-role split. Never default to Inter or system-only for display.

| Use                                 | Classes                                                                                                  |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Hero H1                             | `font-display text-[clamp(3rem,7.6vw,7.25rem)] font-extrabold leading-[0.94] tracking-[-0.045em]`        |
| Section H2                          | `font-display text-[clamp(2.4rem,5.5vw,4.5rem)] font-extrabold leading-[0.96] tracking-[-0.035em]`       |
| Statement paragraph                 | `font-display text-[clamp(1.75rem,4.2vw,3.5rem)] font-bold leading-[1.12] tracking-tight`                |
| Big stat number                     | `font-display text-[clamp(3rem,7vw,5.5rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums` |
| Row title                           | `font-display text-[clamp(1.9rem,4.2vw,3.5rem)] font-extrabold leading-none tracking-tight`              |
| Panel title                         | `font-display text-xl font-extrabold tracking-tight sm:text-2xl`                                         |
| Body                                | `leading-relaxed`, `text-lg` for lead paragraph, `max-w-xl` / `max-w-md` measure                         |
| Eyebrow / label                     | `font-mono text-xs font-medium uppercase tracking-[0.22em]` (sometimes `0.16em`/`0.18em`/`0.2em`)        |
| Number / code / timestamp / counter | `font-mono tabular-nums`                                                                                 |
| Giant footer wordmark               | `font-display text-[19vw] font-extrabold leading-[0.9] tracking-[-0.04em]`                               |

Eyebrow pattern: `01 — Mengenal AeroRelief` (two-digit number, em dash, short name). Numbers run in section order down the page.

Two-tone headline: first phrase `text-white`, second `text-sky` (dark band); on light, highlight keywords with `text-indigo`.

Copy discipline: short lines, `max-w-3xl` on H2, `break-words` / `[overflow-wrap:anywhere]` for user content, `break-all` for identifiers.

## Layout

- Page wrapper: `mx-auto max-w-7xl px-5 sm:px-8`.
- Section vertical padding: `py-20 sm:py-32`. Hero: `pb-16 pt-28 sm:pb-24 sm:pt-36` (top clears the floating nav).
- Grid: 12 columns at `lg`. Typical splits `5/7`, `6/6`, `7/2/2`. Gaps `gap-12 lg:gap-14`.
- Sticky side column on long right-hand content: `lg:sticky lg:top-28 lg:self-start`.
- Narrow content pages (reading, conversation): `max-w-3xl`.
- Anchor targets: `scroll-mt-4`.
- Z-index: floating nav `z-50`; mobile menu overlay `z-[60]`; skip link `z-[80]`.
- Tap targets: `min-h-11` (nav, links), `min-h-12` (buttons), `min-h-14` (hero form / primary CTA on dark). Digit input cell `h-14 sm:h-16`. Buttons carry text; no icon-only controls.

## Surfaces, borders, shadows, radii

| Element               | Recipe                                                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surface border        | `border-2 border-void` (dark panels inside dark bands: `border-2 border-white/30`, hover `border-sky`)                                                              |
| Primary panel         | `rounded-[1.75rem] border-2 border-void bg-white p-5 shadow-[6px_6px_0_0_#000] sm:p-6`                                                                              |
| Large demo panel      | `rounded-[2rem] border-2 border-void bg-navy shadow-[8px_8px_0_0_#000]`                                                                                             |
| Accent-shadow variant | `shadow-[6px_6px_0_0_#70CBFF]` on navy band, `shadow-[6px_6px_0_0_#3533CD]` on paper band                                                                           |
| Section dividers      | `border-t-2 border-void` / `border-b-2 border-void`; marquee `border-y-2`                                                                                           |
| Stat block            | `border-t-2 border-void pt-4` (on dark: `border-sky`)                                                                                                               |
| Chat bubble (them)    | `rounded-2xl rounded-tl-sm border-2 border-void bg-white text-navy`                                                                                                 |
| Chat bubble (us)      | `rounded-2xl rounded-tr-sm bg-indigo text-white`                                                                                                                    |
| Input                 | `rounded-xl border-2 border-line bg-paper`; filled `border-navy bg-white`; focus `border-indigo` + `shadow-[0_0_0_4px_rgba(112,203,255,0.7)]`; error `border-alert` |
| Textarea              | `rounded-2xl border-2 border-navy bg-paper focus-visible:bg-white aria-[invalid=true]:border-alert`                                                                 |
| Buttons, tags, nav    | `rounded-full`                                                                                                                                                      |

Surface switching: mark each band with `data-surface="dark" | "light"` so the focus-ring colour follows.

## Surface bands (page rhythm)

Example landing order: `bg-indigo` hero (dots) → `bg-paper` manifesto + stats → `bg-void` marquee → `bg-navy` interactive journey → `bg-sky` roles/tabs → `bg-paper` reasons (ruled list) → `bg-void` principles (outlined cards) → `bg-navy` footer. Never two adjacent bands with the same colour.

## Decorative primitives

- **Dot grid** (hero): `absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(255,255,255,0.22)_1.2px,transparent_1.2px)] [background-size:26px_26px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]`. On navy demo panel: `rgba(112,203,255,0.28)` at `24px`.
- **Soft light behind the hero object**: one `bg-azure/45 blur-3xl` circle. Only there.
- **Geometric tile set**: ten SVG shapes on a `100×100` viewBox (arrow, ring, vertical stripes, horizontal stripes, half, quarter, peaks, dot, diamond, arc), each in a two-colour pair from the palette; used for floors, strips, role art. Build your own set from the product's brand motif.
- **Role/avatar art**: custom SVG squares in palette colours instead of photos.
- **Logo**: icon + two-tone wordmark (`Aero` ink, `Relief` brand blue; on dark `white` + `sky`).
