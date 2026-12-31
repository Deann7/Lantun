# Anti-slop rulebook

"AI slop" is the default output you get when no decisions were made. Each row: the tell, and what to do here instead. If you catch yourself writing the left column, stop and use the right.

## Layout and structure

| Slop tell                                                                         | Do instead                                                                                                                                                                |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Centered hero with a pill badge ("New: v2.0 is here") above an H1 and two buttons | Left-aligned, oversized display headline (`clamp(3rem,7.6vw,7.25rem)`), a mono eyebrow, one real primary action embedded in a bordered panel                              |
| Three identical feature cards with an icon, bold title, grey sentence             | Ruled rows (`border-t-2` / `border-b-2`) with number, big title, body in a 12-col grid; invert to black on hover. Or tabs/stepper where each item has a different payload |
| Cards inside cards inside cards                                                   | One surface level. Separate with rules and spacing                                                                                                                        |
| Every section the same white background                                           | Alternate full-width colour bands (brand dark, paper, accent, black)                                                                                                      |
| Bento grid of random-size tiles with no meaning                                   | Only use a grid when sizes encode importance. Otherwise a list                                                                                                            |
| Sticky glass navbar spanning the full width with logo-left, 5 links, CTA-right    | Floating pill nav inset from the edges, hides on scroll down, returns on scroll up or focus, circle-reveal full-screen menu on mobile                                     |
| Footer with four columns of dead links                                            | One large call-to-action, 3 to 5 real links, and an oversized wordmark                                                                                                    |
| "Trusted by" logo wall with fake logos                                            | Omit. Or a marquee of the product's own claims                                                                                                                            |
| Testimonials with stock avatars and made-up quotes                                | Omit unless real. Use concrete numbers or a scenario instead                                                                                                              |
| Pricing table / FAQ accordion added because landing pages "have them"             | Only add sections the content requires                                                                                                                                    |

## Visual styling

| Slop tell                                                           | Do instead                                                                                                                             |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Purple/blue/pink gradient backgrounds, mesh blobs, aurora           | Flat brand colour fields. Texture via a masked dot grid (`radial-gradient` 1.2px dots, `26px` grid) at 60% opacity                     |
| Gradient headline text (`bg-clip-text`)                             | Two flat colours in one headline: white + accent (`text-sky`) on dark, ink + indigo on light                                           |
| Glassmorphism cards, `backdrop-blur` everywhere                     | Opaque surfaces with a 2px ink border. Blur only on the floating nav                                                                   |
| `shadow-xl`, soft coloured glows, `ring-1 ring-gray-200`            | Hard offset shadow: `shadow-[6px_6px_0_0_#000]`; accent variant `shadow-[6px_6px_0_0_#70CBFF]`                                         |
| Default Tailwind slate/gray/zinc palette                            | Brand tokens only. Neutrals are tinted toward the brand (paper `#F5F8FF`, mist `#E4ECFF`, line `#C9D5EF`, subtle `#4D5875`)            |
| Pure `#000` page text on pure `#FFF`                                | Body ink is the deep brand navy; pure black is reserved for borders, shadows, and one dark band                                        |
| Inter/Roboto/system everywhere, `font-bold` headings at `text-4xl`  | Characterful display grotesque at weight 800, tracking `-0.035em` to `-0.045em`, leading `0.94` to `1.0`                               |
| Emoji or Lucide icon on every bullet                                | Numbers in mono, arrows `→` as text, custom SVG shapes. Icons only where they carry meaning                                            |
| Stock photos of smiling people, 3D glossy blobs, generated hero art | Geometric SVG illustrations built from the brand palette (circles, arcs, triangles, stripes), or a CSS-3D object of the actual product |
| Rounded-lg everywhere with 1px grey borders                         | The radius vocabulary in tokens.md and 2px ink borders                                                                                 |
| Dark mode "because it looks cool" with neon accents                 | Surfaces alternate light and dark inside one page; accent on dark is one light brand tone (sky)                                        |

## Motion

| Slop tell                                                      | Do instead                                                                                                          |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Everything fades up on scroll, same delay, including body text | Reveal only section headers, list rows, and stat blocks. Stagger by `index * 0.06 to 0.08s`. `once: true`           |
| Floating, bobbing, pulsing decoration with no meaning          | Motion that signals state: a ring pulses when a packet is sent, a line fills when a step completes                  |
| Bounce / elastic easing, 1.5s durations                        | `cubic-bezier(0.16, 1, 0.3, 1)` (expo-out) at `0.3 to 0.9s`. Springs only for pointer-following (magnetic, 3D tilt) |
| Parallax and scroll-jacking by default                         | Native scroll. Optional Lenis smooth scroll, off for reduced motion and app screens                                 |
| Custom cursor                                                  | Never. Keep native cursor feedback                                                                                  |
| Loader screen before content                                   | Render content immediately. If an asset is heavy, show a static fallback                                            |
| Hover effects on touch-only elements                           | Gate pointer effects (magnetic, tilt) on `pointerType === "mouse"`                                                  |

## Copy and content

| Slop tell                                                                                                    | Do instead                                                                                                        |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| "Revolutionize", "seamless", "next-generation", "unlock", "elevate", "empower", "cutting-edge", "all-in-one" | Say what it does with a specific noun and a specific number: "Kode 6 digit ada di email notifikasi pertama"       |
| Three-word taglines with an em dash twist                                                                    | One short, true, rhythmic statement ("Jaringan boleh putus. Kabar tidak.") then a plain explanation               |
| Lorem ipsum, "Feature One", "John Doe", `example.com` left in                                                | Real or clearly marked fixtures. Synthetic data for previews                                                      |
| Fabricated stats and logos                                                                                   | Real constraints from the product (160-byte packet, 3 node layers, 6-digit code)                                  |
| English UI copy in a product for another language                                                            | Write in the audience's language and register. Direct, short, no marketing voice. Technical identifiers secondary |
| Buttons labelled "Submit", "Learn more", "Get started"                                                       | Verb plus object: "Buka pesan", "Kirim balasan", "Masukkan kode akses"                                            |
| Error text: "Something went wrong"                                                                           | Say what happened and the fix: "Kode terdiri dari 6 digit. Kamu baru mengisi 4."                                  |

## Implementation hygiene

| Slop tell                                                              | Do instead                                                                                                           |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Hard-coded hex and magic spacing in every component                    | Tokens in `tailwind.config`; layout wrappers `mx-auto max-w-7xl px-5 sm:px-8`; section padding `py-20 sm:py-32`      |
| `div` soup, click handlers on `div`                                    | Semantic elements: `section`, `nav`, `ol`/`li`, `dl`, `button`, `label` with `htmlFor`                               |
| Animation libraries imported for one fade                              | CSS keyframes for entrance (hero headline works with zero JS); Motion `LazyMotion` + `m` for scroll and gesture work |
| Decorative elements read aloud                                         | `aria-hidden="true"` on decoration, `sr-only` duplicate of animated headings                                         |
| Layout animations on `width`, `height`, `top`                          | `transform` and `opacity` (and `clip-path` for the menu reveal)                                                      |
| Hydration mismatch from reading `prefers-reduced-motion` during render | `useReducedMotionAfterMount`: render motion version on server, apply preference after mount                          |
| Page invisible without JS                                              | `data-motion` attribute plus `<noscript>` style forcing `opacity:1; transform:none`                                  |
| Done = "it compiles"                                                   | Done = checked at 375px and 1280px, keyboard, reduced motion, no-JS, with realistic and long data                    |

## Quick self-test before you hand over

1. Could this page be for any product if you swapped the logo? If yes, it is slop. Add domain-specific content, illustration, or interaction.
2. Is there more than one shadow style, radius style, or font? Normalise.
3. Did you add a section because pages usually have one? Remove it.
4. Can you point to the one primary action on every screen? If not, fix hierarchy.
5. Does every animation answer "what state change does this show"? If not, delete it.
