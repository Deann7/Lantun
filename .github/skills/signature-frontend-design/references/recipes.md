# Recipes

Copy-ready patterns from the AeroRelief portal. Stack: Next.js App Router, Tailwind, `motion` (`m` + `LazyMotion`), `lenis`, `@base-ui/react` for dialog/tabs. Replace copy, keep structure. Text is Indonesian in the source; write in the target audience's language.

## 1. Global CSS (`globals.css`)

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --focus: #3533cd;
}
[data-surface="dark"] {
  --focus: #70cbff;
} /* ring colour follows the band behind it */
[data-surface="light"] {
  --focus: #3533cd;
}

html {
  scroll-behavior: smooth;
  -webkit-text-size-adjust: 100%;
}
body {
  text-rendering: optimizeLegibility;
}
::selection {
  background: #70cbff;
  color: #000;
}
:where(a, button, summary, [tabindex]):focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 3px;
}

/* Full-screen menu: circle opens from the top-right menu button */
.menu-popup {
  clip-path: circle(150% at calc(100% - 3.25rem) 2.75rem);
  transition: clip-path 0.7s cubic-bezier(0.76, 0, 0.24, 1);
}
.menu-popup[data-starting-style],
.menu-popup[data-ending-style] {
  clip-path: circle(0% at calc(100% - 3.25rem) 2.75rem);
}
.menu-link {
  animation: rise 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
  animation-delay: calc(var(--i, 0) * 70ms + 180ms);
}

.marquee-track:hover {
  animation-play-state: paused;
} /* readable on hover */

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Tailwind keyframes/animations to add under `theme.extend`:

```ts
keyframes: {
  rise:      { "0%": { transform: "translateY(105%)" }, "100%": { transform: "translateY(0)" } },
  fadeUp:    { "0%": { opacity: "0", transform: "translateY(16px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
  marquee:   { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
  caret:     { "0%,100%": { opacity: "1" }, "50%": { opacity: "0" } },
  pulseRing: { "0%": { transform: "scale(.8)", opacity: ".7" }, "100%": { transform: "scale(2.2)", opacity: "0" } },
},
animation: {
  rise: "rise .9s cubic-bezier(.16,1,.3,1) both",
  "fade-up": "fadeUp .6s cubic-bezier(.16,1,.3,1) both",
  marquee: "marquee 40s linear infinite",
  caret: "caret 1s steps(1) infinite",
  "pulse-ring": "pulseRing 1.6s ease-out infinite",
},
```

## 2. Root layout

```tsx
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});
const body = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});
const NO_JS_STYLE = "[data-motion]{opacity:1!important;transform:none!important}";

<html lang="id" className={`${display.variable} ${body.variable} ${mono.variable}`}>
  <head>
    <noscript>
      <style>{NO_JS_STYLE}</style>
    </noscript>
  </head>
  <body className="bg-paper text-navy font-sans antialiased">
    <a
      href="#main"
      className="focus:bg-void sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[80] focus:rounded-full focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-white"
    >
      Lewati ke konten
    </a>
    <MotionProvider>
      <SmoothScroll />
      <SiteNav />
      {children}
      <SiteFooter />
    </MotionProvider>
  </body>
</html>;
```

`viewport.themeColor` = the hero band colour.

## 3. Hero (dark accent band)

```tsx
<section data-surface="dark" className="bg-indigo relative overflow-hidden text-white">
  <div
    aria-hidden="true"
    className="absolute inset-0 [background-image:radial-gradient(rgba(255,255,255,0.22)_1.2px,transparent_1.2px)] [mask-image:linear-gradient(to_bottom,black,transparent_85%)] [background-size:26px_26px] opacity-60"
  />
  <div className="relative mx-auto max-w-7xl px-5 pt-28 pb-16 sm:px-8 sm:pt-36 sm:pb-24">
    <p className="animate-fade-up text-sky font-mono text-xs font-medium tracking-[0.22em] uppercase">
      Off-grid · LoRa Mesh dua arah
    </p>
    <h1 className="font-display mt-5 text-[clamp(3rem,7.6vw,7.25rem)] leading-[0.94] font-extrabold tracking-[-0.045em]">
      <span className="sr-only">Jaringan boleh putus. Kabar tidak.</span>
      <span aria-hidden="true" className="block">
        {/* HeadlineLine x2: first text-white, second text-sky */}
      </span>
    </h1>
    <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:items-start lg:gap-14">
      <div className="lg:col-span-6">{/* lead paragraph + primary action panel */}</div>
      <div className="lg:col-span-6">{/* the one bespoke object */}</div>
    </div>
  </div>
</section>
```

Headline word-mask rise, pure CSS (works without JS):

```tsx
function HeadlineLine({
  words,
  offset,
  className,
}: {
  words: string[];
  offset: number;
  className: string;
}) {
  return (
    <span className={`block ${className}`}>
      {words.map((word, i) => (
        <Fragment key={word}>
          <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <span
              className="animate-rise inline-block"
              style={{ animationDelay: `${(offset + i) * 90}ms` }}
            >
              {word}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </span>
  );
}
```

Action panel inside the hero (light panel on dark band, hard black shadow):

```tsx
<div
  data-surface="light"
  className="animate-fade-up border-void text-navy mt-8 max-w-xl rounded-[1.75rem] border-2 bg-white p-5 shadow-[6px_6px_0_0_#000] [animation-delay:650ms] sm:p-6"
>
  <h2 className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">
    Sudah menerima kode akses?
  </h2>
  <p id="help" className="text-subtle mt-1 mb-4 text-sm leading-relaxed">
    Kode 6 digit ada di email notifikasi pertama.
  </p>
  {/* form */}
  <Link
    href="/panduan"
    className="text-indigo mt-3 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
  >
    Tidak menemukan kodenya?
  </Link>
</div>
```

## 4. Floating pill nav

- `m.header` fixed `inset-x-0 top-3 sm:top-4 z-50`; animate `y: hidden && !open && !focusWithin ? "-140%" : "0%"`, `duration .45`, ease `[0.16,1,0.3,1]`. Hide when scrolling down past 140px; show when scrolling up, menu open, or focus is inside (`onFocusCapture` / `onBlurCapture`).
- Inner `nav`: `data-surface="light" mx-3 flex max-w-7xl items-center justify-between gap-3 rounded-full border-2 border-void bg-white/90 py-1.5 pl-2.5 pr-1.5 backdrop-blur-md sm:mx-6 xl:mx-auto`.
- Link pill: `group/roll inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-navy hover:bg-mist aria-[current=page]:bg-navy aria-[current=page]:text-white` with `<RollText>`.
- CTA: `rounded-full bg-indigo px-5 text-sm font-bold text-white hover:bg-navy` wrapped in `<Magnetic>`; trailing `→` as `aria-hidden` text.
- Mobile: `Dialog` (Base UI) with `Dialog.Popup` class `menu-popup fixed inset-0 z-[60] bg-navy text-white`, `data-lenis-prevent`, links as `font-display text-[clamp(2.5rem,13vw,4.75rem)] font-extrabold` with a mono `01 02 03` prefix in `text-sky`, staggered via `--i` CSS variable, `aria-current=page:text-sky`. Always include `Dialog.Title className="sr-only"`.

## 5. Section header

```tsx
<Reveal>
  <p className="text-indigo font-mono text-xs font-medium tracking-[0.22em] uppercase">
    04 — Kenapa AeroRelief
  </p>
  <h2 className="font-display mt-4 max-w-3xl text-[clamp(2.4rem,5.5vw,4.5rem)] leading-[0.96] font-extrabold tracking-[-0.035em]">
    Dibuat agar sederhana saat semuanya tidak.
  </h2>
</Reveal>
```

On dark bands the eyebrow is `text-sky`; on the sky band it is `text-navy`.

## 6. Ruled list (replaces feature cards)

```tsx
<ol className="border-void mt-12 border-t-2">
  {items.map((it, i) => (
    <li key={it.title}>
      <Reveal delay={i * 0.06}>
        <div className="group border-void hover:bg-void grid items-baseline gap-3 border-b-2 px-2 py-8 transition-colors duration-300 hover:text-white md:grid-cols-12 md:gap-8 md:px-6 md:py-10">
          <span className="text-indigo group-hover:text-sky font-mono text-sm font-medium md:col-span-1">
            0{i + 1}
          </span>
          <h3 className="font-display text-[clamp(1.9rem,4.2vw,3.5rem)] leading-none font-extrabold tracking-tight md:col-span-6">
            {it.title}
          </h3>
          <p className="text-subtle leading-relaxed group-hover:text-white/85 md:col-span-5">
            {it.body}
          </p>
        </div>
      </Reveal>
    </li>
  ))}
</ol>
```

## 7. Outlined cards on a dark band (use sparingly, max 3)

```tsx
<div className="hover:border-sky hover:bg-navy flex h-full flex-col justify-between gap-12 rounded-[1.75rem] border-2 border-white/30 p-6 transition-[transform,border-color,background-color] duration-300 hover:-translate-y-1.5 sm:p-8">
  <p className="font-display text-sky text-[clamp(1.9rem,3vw,2.75rem)] leading-none font-extrabold tracking-[-0.04em]">
    Rp285–455 rb
  </p>
  <p className="leading-relaxed text-white/85">Target biaya perangkat per node.</p>
</div>
```

Lead with the number, not an icon.

## 8. Stats row with counters

```tsx
<dl className="mt-16 grid grid-cols-2 gap-x-6 gap-y-10 lg:mt-24 lg:grid-cols-4">
  <Reveal className="border-void flex flex-col border-t-2 pt-4">
    <dt className="text-subtle order-2 text-sm leading-relaxed">label</dt>
    <dd className="font-display text-navy text-[clamp(3rem,7vw,5.5rem)] leading-none font-extrabold tracking-[-0.04em]">
      <Counter to={160} from={0} />
      <span className="text-indigo ml-2 block font-sans text-base font-semibold tracking-normal sm:inline">
        byte
      </span>
    </dd>
  </Reveal>
</dl>
```

Counter rules: `useInView({ once: true })`, `animate(from, to, { duration: 1.4, ease: [0.16,1,0.3,1] })`, `tabular-nums`, an `sr-only` span holding the final value and an `aria-hidden` span for the animating value, show the final value immediately when reduced motion.

Numbers must be real constraints of the product.

## 9. Marquee

```tsx
<section
  aria-label="Semboyan"
  className="border-void bg-void overflow-hidden border-y-2 py-5"
>
  <div className="marquee-track animate-marquee flex w-max">
    <Row />
    <Row hidden />
  </div>
</section>
```

Row: `ul` with `aria-hidden` on the duplicate; items `px-6 font-display text-[clamp(2.25rem,6.5vw,5.5rem)] font-extrabold uppercase leading-none tracking-tight`, alternating `text-sky` / `text-white`, separated by a `h-3 w-3 rounded-full bg-azure` dot. Use the product's own claims as content.

## 10. Scroll-lit statement

Split a 30 to 45 word statement into words; each word `m.span` with `opacity` from `useTransform(scrollYProgress, [start, end], [0.16, 1])`; `start = index / n`, `end = min(1, start + 2/n)`; `useScroll({ target, offset: ["start 0.85", "end 0.45"] })`. Key terms `text-indigo`. With reduced motion render plain text. Use once per page.

## 11. Interactive proof: stepper simulation

Left sticky column: eyebrow + H2 + a mock device panel (`rounded-[2rem] border-2 border-void bg-white shadow-[6px_6px_0_0_#70CBFF]`) + a `bg-sky` button that plays/advances. Right column: ordered list of steps; each step has a numbered circle (`h-10 w-10 rounded-full border-2`), connector line that fills with `scaleY` (`origin-top bg-sky`), pulse ring on the active step, whole step is a `button` with `aria-current="step"`. Add `role="status" aria-live="polite" className="sr-only"` announcing "Tahap n dari N: title". Provide manual stepping for reduced motion. Label the data as simulation ("Simulasi"); use synthetic content.

## 12. Tabs (Base UI) on a coloured band

`Tabs.Tab` as `rounded-2xl border-2 border-void bg-white p-3`, active `data-[active]:bg-void data-[active]:text-white data-[active]:translate-x-1`, hover `-translate-y-0.5`. Panel: `rounded-[2rem] border-2 border-void bg-navy p-6 text-white shadow-[8px_8px_0_0_#000]` with `dl` of mono-labelled fields (`border-t-2 border-sky pt-3`). Custom SVG art per tab.

## 13. Segmented code input

Hidden real `input` (`absolute inset-0 opacity-0`, `inputMode="numeric"`, `autoComplete="one-time-code"`, paste handler, `aria-invalid`, `aria-describedby`) over N visual cells (`h-14 sm:h-16 rounded-xl border-2 font-mono text-2xl font-bold`). Active cell gets the 4px sky ring and a blinking caret (`animate-caret`). Error: `role="alert"` text in `text-alert font-semibold` with a specific correction, focus returns to the input. Counter `3/6` in mono. Submit: `min-h-14 rounded-full bg-indigo text-white hover:bg-navy disabled:opacity-70`, pending label "Membuka pesan…".

## 14. Composer / textarea

Label as `font-display text-xl font-extrabold`; help text `text-sm text-subtle`; textarea per tokens.md; char count `font-mono tabular-nums` `n/160`; submit disabled when empty, too long, or pending; never clear the draft on background refresh.

## 15. Conversation / chat items

Container: `rounded-[1.75rem] border-2 border-void bg-white shadow-[6px_6px_0_0_#3533CD]` with a `bg-navy` header (mono eyebrow `text-sky`, display H1, mono sub-line), scroll log `bg-paper` (`max-h-[55vh] overflow-y-auto`, `tabIndex={0}`, labelled region), date dividers `before:h-px before:flex-1 before:bg-line after:...`, bubbles per tokens.md, sender label in mono uppercase, time in `font-mono tabular-nums text-subtle`, delivery status coloured text next to the time. Read-only state: `bg-mist` notice bar. Do not mimic another product's chat chrome.

## 16. Footer

Home: `bg-navy text-white` with a mono eyebrow, a `font-display` statement, one `Magnetic` CTA (`min-h-14 rounded-full bg-sky px-8 font-bold text-void hover:bg-white`), a short link list (`min-h-11 text-lg font-semibold hover:text-sky`), and the wordmark at `text-[19vw]` with letters as `inline-block hover:-translate-y-[6%]`, first letters white, rest `text-sky`. Inner pages: slim `border-t-2 border-void bg-paper` bar with logo, one line, one link.

## 17. Bespoke object

Build one illustration from the brand: CSS-3D cuboid assembled from six absolutely positioned faces with `[transform-style:preserve-3d]` and `[perspective:1200px]`, drag to rotate via pointer events and springs (`stiffness 120, damping 15`), click triggers a state change (ring burst, LED, counter), returns to rest on release, `aria-hidden` and purely decorative, pointer tilt only for `pointerType === "mouse"`, static pose for reduced motion. If a 3D object is out of scope, use a geometric SVG tile mosaic instead (see tokens.md).
