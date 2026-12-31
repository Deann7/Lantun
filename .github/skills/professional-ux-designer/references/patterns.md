# Nous UI patterns

These live in `app/globals.css`, `components/ui/`, and `components/learning/`. Reuse them instead of re-inventing.

## CSS utilities (globals.css)

| Class / attribute   | Use                                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| `.animate-rise`     | Entrance animation. Stagger with `style={{ "--i": index }}`.                                         |
| `.card`             | Surface card: border, `rounded-2xl`, surface background.                                             |
| `.card-interactive` | Adds hover lift, shadow, and press feedback for clickable cards.                                     |
| `.brand-fill`       | Brand gradient fill for progress bars.                                                               |
| `.eyebrow`          | Small uppercase mono label.                                                                          |
| `[data-reveal]`     | Reveal on scroll. JS sets `data-reveal="pending"`, then `"shown"`. Nothing is hidden by default CSS. |
| `.reading`          | The reading surface typography.                                                                      |

## Components

- `components/ui/Progress.tsx`: `ProgressBar` (animated, `role="progressbar"`) and `ProgressRing` (SVG ring with centre label).
- `components/learning/ReadingProgressBar.tsx`: fixed thin scroll progress bar under the header.
- `components/learning/ScrollReveal.tsx`: marks `.reading > *` blocks below the fold for a one-time reveal.
- `components/learning/BackToTop.tsx`: appears after scrolling, smooth scrolls up.

## Smooth scroll rules in code

```css
@media (prefers-reduced-motion: no-preference) {
  html {
    scroll-behavior: smooth;
  }
}
```

```ts
// restoring a saved position: never animate
element.scrollIntoView({ block: "start", behavior: "instant" });
window.scrollTo({ top, behavior: "instant" });

// user asked to jump: animate
element.scrollIntoView({ block: "start", behavior: "smooth" });
```

## Expanding `<details>` without JS

```css
details {
  interpolate-size: allow-keywords;
}
details::details-content {
  block-size: 0;
  overflow: clip;
  transition:
    block-size 250ms ease-out,
    content-visibility 250ms allow-discrete;
}
details[open]::details-content {
  block-size: auto;
}
```

Progressive enhancement: browsers without support open and close instantly.
