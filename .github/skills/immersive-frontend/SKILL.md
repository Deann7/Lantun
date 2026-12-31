---
name: immersive-frontend
description: Design and build premium landing pages, interactive portfolios, cinematic storytelling, and specialized immersive components with intentional art direction, motion, accessibility, and measured performance.
---

# Immersive frontend

Use this skill when the brief explicitly calls for an immersive or award-style experience. For task-first interfaces such as AeroRelief's access-code entry, emergency conversation, and reply composer, follow [Purposeful Product UI](../purposeful-product-ui/SKILL.md) instead. Do not let effects delay or obscure critical information.

## Art direction

Before coding, state the intended emotion, primary action, and one cohesive visual direction:

- **Editorial brutalism:** high-contrast typography, sharp edges, and a deliberate grid.
- **Organic fluidity:** rounded forms, restrained gradients or translucent layers, and spring motion.
- **Cyber / technical:** dark surfaces, monospaced detail, controlled luminous accents, and precise reveals.
- **Cinematic pacing:** full-bleed imagery, negative space, and slow transitions that support the narrative.

Preserve the existing brand. Plan a clear opening, progression, and call to action rather than stacking interchangeable effects.

## Structure and interaction

- **Entry:** Render meaningful content immediately. If critical imagery or 3D assets need initialization, show a lightweight nonblocking fallback. Transition out when ready, and recover gracefully if an asset fails. Do not require a decorative loader before users can read or navigate.
- **Hero:** Use a full-bleed or viewport-height composition when the content warrants it. Build hierarchy with fluid `clamp()` typography and readable body text. For staggered word or character reveals, preserve a single coherent accessible heading. Layer imagery or clipping only when it adds depth without hurting readability.
- **Navigation:** Consider a direction-aware sticky header and contextual previews. Keep navigation discoverable, visible on keyboard focus, and fully usable without hover. Do not hide the focused header or require a custom cursor.
- **Scroll narrative:** Choose pinning, horizontal galleries, or subtle parallax only when they clarify progression. Keep native scrolling and content order as the baseline; provide a normal-flow alternative for small screens and reduced motion.
- **Micro-interactions:** Use subtle dimensional hover, magnetic movement, or cursor-following elements only where they reinforce feedback. Gate pointer effects on `(hover: hover) and (pointer: fine)`. Keep hit targets stationary and never replace essential native cursor feedback.
- **Texture:** Consider subtle grain, lighting, or glass in service of the art direction. Keep grain decorative, limit blur to small areas, and verify text contrast on every background.

## Motion and performance

- Prefer `transform` and `opacity` for animation. Avoid animating layout properties such as `width`, `height`, `top`, and `margin`. Use `will-change` sparingly and remove it after the animation.
- Put continuous effects and elaborate entrances behind `prefers-reduced-motion: no-preference`. With reduced motion, show content in its final state and preserve the same actions.
- Start with CSS and native browser APIs. For React or Next.js, consider Motion for layout and springs, Lenis for justified scroll smoothing, and React Three Fiber only for requested 3D. For HTML or Astro, consider GSAP/ScrollTrigger for complex timelines and SplitType for typography effects. Reuse existing dependencies where possible. Before adding one, explain its purpose, security implications, and license compatibility.
- Keep the critical rendering path small. Lazy-load optional media and animation modules, reserve space for assets, and prefer static fallbacks to a large mobile payload.

## Before delivery

Check the main action, keyboard navigation, touch, reduced motion, and the first meaningful render on narrow and wide screens. Check for layout shifts or dropped frames on representative hardware where possible. Use Playwright for interaction regressions when available. Report measured results and limitations rather than promising flawless performance.
