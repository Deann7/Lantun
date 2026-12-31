# Motion and accessibility

## Motion stack

- **Entrance on first paint**: CSS keyframes only (`animate-rise`, `animate-fade-up`) so it works without JS and without waiting for hydration. Use for hero headline, eyebrow, lead, action panel (stagger via `animation-delay`, `90ms` per word, `500–650ms` for later blocks).
- **Scroll-triggered reveals**: `motion/react` with `LazyMotion` (`domAnimation`, `strict`) and `m` components. One `Reveal` wrapper.
- **Scroll smoothing**: `lenis` with `autoRaf: true, anchors: true, lerp: 0.1, wheelMultiplier: 0.9`. Disabled for reduced motion and for app/task routes with inner scroll containers. Scrollable overlays get `data-lenis-prevent`. Import `lenis/dist/lenis.css`.
- **Pointer feel**: `Magnetic` (springs `stiffness 220, damping 16, mass 0.4`, strength `0.3`, mouse only) on the 1 or 2 key CTAs only. `RollText` (text slides up and a duplicate slides in) on nav links and nav CTA.
- **Easing**: `cubic-bezier(0.16, 1, 0.3, 1)` for nearly everything; `cubic-bezier(0.76, 0, 0.24, 1)` for the clip-path menu. Durations: hover `0.2–0.3s`, reveal `0.75s`, headline `0.9s`, menu `0.7s`, counters `1.4s`.
- **Only animate** `transform`, `opacity`, `clip-path`. Never layout properties.
- **Libraries**: add `motion`, `lenis`, `@base-ui/react` only when the page needs them. State purpose, licence, and security impact before adding anything else.

## Reusable motion components

```tsx
// MotionProvider.tsx
"use client";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
```

```tsx
// Reveal.tsx
"use client";
import { m } from "motion/react";
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <m.div
      data-motion
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.75, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </m.div>
  );
}
```

```tsx
// useReducedMotionAfterMount.ts
"use client";
import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
// Server renders the motion version; the preference applies after hydration so HTML matches.
export function useReducedMotionAfterMount(): boolean {
  const prefersReduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted && Boolean(prefersReduced);
}
```

```tsx
// RollText.tsx (parent needs className "group/roll")
export function RollText({ children }: { children: string }) {
  const t = "transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]";
  return (
    <span className="relative inline-flex overflow-hidden align-bottom">
      <span
        className={`block ${t} group-hover/roll:-translate-y-full group-focus-visible/roll:-translate-y-full`}
      >
        {children}
      </span>
      <span
        aria-hidden="true"
        className={`absolute inset-0 block translate-y-full ${t} group-hover/roll:translate-y-0 group-focus-visible/roll:translate-y-0`}
      >
        {children}
      </span>
    </span>
  );
}
```

```tsx
// Magnetic.tsx
"use client";
import { m, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useRef, type PointerEvent, type ReactNode } from "react";
export function Magnetic({
  children,
  strength = 0.3,
  className,
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const x = useMotionValue(0),
    y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });
  function move(e: PointerEvent<HTMLDivElement>) {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  }
  return (
    <m.div
      ref={ref}
      style={{ x: sx, y: sy }}
      onPointerMove={move}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
      className={className}
    >
      {children}
    </m.div>
  );
}
```

```tsx
// SmoothScroll.tsx
"use client";
import "lenis/dist/lenis.css";
import Lenis from "lenis";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotionAfterMount } from "./useReducedMotionAfterMount";
export function SmoothScroll() {
  const pathname = usePathname();
  const reduce = useReducedMotionAfterMount();
  useEffect(() => {
    if (reduce || pathname.startsWith("/app/")) return; // adapt the excluded prefix per project
    const lenis = new Lenis({
      autoRaf: true,
      anchors: true,
      lerp: 0.1,
      wheelMultiplier: 0.9,
    });
    return () => lenis.destroy();
  }, [pathname, reduce]);
  return null;
}
```

## Reduced motion contract

- Global CSS clamps animation and transition durations (see recipes.md).
- `MotionConfig reducedMotion="user"` drops transform animations.
- Components that change rendered content (scroll-lit text, counters, simulations) branch with `useReducedMotionAfterMount` and show the final state or manual stepping.
- Continuous decoration (floating, rings, marquee) stops or is skipped.
- Same actions stay available.

## No-JS contract

Any element that starts hidden (`initial={{ opacity: 0 }}`) carries `data-motion`. The layout includes `<noscript><style>[data-motion]{opacity:1!important;transform:none!important}</style></noscript>`. Hero and nav must be readable without JS.

## Accessibility checklist

- Skip link first in `body`, targets `#main` (every page has `<main id="main">`).
- One `h1` per page. Animated headings keep a single `sr-only` plain-text version and `aria-hidden` on the animated copy.
- Decoration (`dots`, shapes, 3D object, arrows, marquee duplicate) is `aria-hidden`; SVGs get `focusable="false"`.
- Focus ring: `outline: 3px solid var(--focus); outline-offset: 3px`, colour from the nearest `data-surface`. Never `outline: none` without a replacement.
- Current page: `aria-current="page"` styled via `aria-[current=page]:` variants.
- Forms: visible label or `sr-only` label tied by `htmlFor`; help text linked with `aria-describedby`; invalid fields `aria-invalid`; errors `role="alert"`; return focus to the broken field; do not rely on colour alone.
- Live changes use `role="status" aria-live="polite"`.
- Touch targets 44px+. Inputs at least 16px font to avoid iOS zoom.
- Contrast: do not use `azure`/`sky` for small text on light; do not use inactive text below `white/70` on dark.
- Scroll regions with keyboard scrolling: `tabIndex={0}` plus an `aria-label`.
- Keyboard parity: every hover effect has a `focus-visible` equivalent.

## Truthful UI

- Status copy reflects real system state. "Antre" is not "Terkirim". Do not show success before confirmation.
- Demo and simulation content is labelled as such and uses synthetic data.
- Never include real access codes, personal data, or private messages in fixtures or screenshots.
- Do not copy another product's trademarked visual language (e.g. chat green bars, double ticks, wallpaper).

## Verification

1. Typecheck, lint, unit tests, e2e (`npm run test:e2e` with Playwright where available).
2. Browser at 375px and 1280px: no horizontal scroll, headline fits, nothing clipped, sticky nav does not cover anchors.
3. Keyboard-only pass through the primary task, including error recovery.
4. Reduced motion on: content final, actions unchanged.
5. JS disabled: content visible, navigation works.
6. Long names, long messages, empty states, slow or failed action.
7. Report what was and was not checked.
