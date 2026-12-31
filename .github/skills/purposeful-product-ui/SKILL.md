---
name: purposeful-product-ui
description: Design, implement, or review production frontend UI that fits an existing product and avoids generic AI-template styling. Use for page redesigns, component polish, accessibility, responsive layouts, and visual QA.
---

# Purposeful product UI

1. Read the target page, neighboring pages, design tokens, shared components, and package scripts. Identify the audience, the primary task, the highest-cost misunderstanding, and the behaviors that must not change.
2. Before editing, propose a short plan connecting each design decision to that task. Preserve the product's language and visual identity. Prefer existing components, tokens, and dependencies. If a dependency is needed, explain its purpose, security implications, and license compatibility before installing it.
3. Establish one clear hierarchy in the default state. Give the primary action a distinct visual weight. Use type, spacing, and alignment before adding surfaces, icons, or effects. Use repeated containers only when they convey repeated content. Remove generic hero copy, decorative badges, gradients, gratuitous animation, and cards inside cards unless they solve a stated problem.
4. Design realistic states, not just the screenshot: narrow screens, long text, empty or unavailable content, validation errors, pending actions, and success. Keep status truthful (for example, queued is not delivered). Use visible labels, keyboard focus, adequate contrast and tap targets, and announcements for meaningful changes. Honor reduced motion and avoid clearing a user's draft on background updates.
5. Verify the actual task with realistic data. Where available, check the browser at a narrow and a wide viewport, exercise keyboard and error recovery, and confirm the primary action still works. Run the relevant repository checks. Report what was verified and what was not; do not claim the result is bug-free.

## AeroRelief conversation pages

- Prefer Base UI (`@base-ui/react`) for interactive primitives when native HTML is insufficient. Style them with existing Tailwind tokens rather than introducing a new visual theme.
- Run `npm run test:e2e` for local Chromium smoke tests. On a new machine, run `npx playwright install chromium` after installing project dependencies.

- Optimize for a stressed family member on a phone: identify the sender, read the latest messages, reply, and understand delivery in that order.
- Preserve the portal's navy, indigo, and sky-blue palette (tokens in `tailwind.config.ts`: `void`, `navy`, `indigo`, `azure`, `sky`, `paper`) and the solar-box logo in `public/brand`. Use `azure` only for large text or graphics; body text on light surfaces is `navy` or `subtle`. Fonts are Bricolage Grotesque (display), Instrument Sans (body), and JetBrains Mono (codes and labels).
- Use direct Indonesian language. Keep technical identifiers secondary and distinguish the conversation from delivery telemetry.
- Animate with `motion` through `LazyMotion` (`m` components). Gate preferences that change rendered text behind `useReducedMotionAfterMount` to avoid hydration mismatches, and give hidden-until-visible elements `data-motion` so the `<noscript>` fallback can reveal them. Smooth scroll uses `lenis` (`SmoothScroll`); it must stay off for reduced motion and for `/app/<kode>`, and scrolling containers inside overlays need `data-lenis-prevent`.
- The ESP32 captive portal (`06_MAC_Routing/node1-disaster-site/portal.h`) shares the palette but is offline: system fonts only, inline SVG, ES5 JavaScript, and no references to WhatsApp's visual language (green bars, double ticks, chat wallpaper).
- Never imply that a queued reply reached a device. Preserve access-code handling, radio packet limits, live refresh, and read-only legacy rooms.
- Use synthetic fixtures for previews. Do not include access codes or private messages in screenshots shared outside the workspace.
