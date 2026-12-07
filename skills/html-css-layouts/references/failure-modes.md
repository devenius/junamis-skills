# Layout failure modes

## When to load this reference

Load when a layout overflows, collapses, refuses to shrink, breaks under zoom or translation, or a container query or sticky element does not behave as expected. Start from the symptom, confirm the mechanism, then apply the smallest recovery.

## Diagnosis table

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| A grid or flex child overflows its track | Automatic minimum size from a long word, image or nested grid | Inspect the child's computed `min-width`; temporarily set `min-width: 0` | Set `min-width: 0` / `min-inline-size: 0` on the child, or use `minmax(0, 1fr)` on the track. |
| Page scrolls horizontally at 320 px | Fixed width, `white-space: nowrap`, negative margin, or a wide table | Find the widest element with the browser inspector; check `overflow-x` on ancestors | Replace fixed width with `max-width`/intrinsic sizing; allow wrapping; put genuinely wide content in a labelled scroll region. |
| Content clipped at 200% text or with text-spacing overrides | Fixed `height`, fixed `line-height`, `overflow: hidden` | Apply the WCAG 1.4.12 overrides and inspect the clipped box | Use unitless line-height and `min-height` instead of `height`; remove clipping from content boxes. |
| Cards leave a large empty column | `auto-fill` with too few items, or a track minimum larger than the space | Compare `auto-fit` and `auto-fill`; inspect the computed track list | Use `auto-fit` when stretching is intended, or lower the minimum and add a max width. |
| `@container` rule never matches | Container lacks `container-type`, or the queried element is the container itself | Check the ancestor's computed `container-type`; confirm the rule target is a descendant | Add `container-type: inline-size` to the intended ancestor; query a child. |
| Container height collapses unexpectedly | `container-type: size` (not `inline-size`) applies containment on the block axis as well; `inline-size` constrains only the inline axis | Inspect the computed `container-type` and the container's height with and without the query | Use `container-type: inline-size` when block size must follow content, and reserve `container-type: size` for a wrapper with controlled block size. |
| `position: sticky` does not stick | An ancestor has `overflow: hidden`, `auto`, `scroll` or `clip` | Walk ancestors and check computed `overflow` | Make the intended scroll container the nearest overflow ancestor, or move the sticky element. |
| Sticky element sticks under a fixed header | Offset does not account for the header height | Measure the header; check `top`/`inset-block-start` | Set the sticky offset to the header height, preferably from a shared custom property. |
| Full-height shell is too tall or too short on mobile | `100vh` ignores dynamic browser chrome | Compare `100vh`, `100dvh`, `100svh` in the target browser | Use `100dvh` with a `vh` fallback, and test with chrome shown and hidden. |
| Text overlaps after user line-height/spacing changes | Fixed container height or absolutely positioned text | Apply the text-spacing overrides; inspect the boxes | Remove fixed heights; let the container grow. |
| RTL layout mirrors incorrectly | Physical margins, padding, borders or directional icons | Switch `dir="rtl"` and inspect the affected box | Convert to logical properties; mirror icons deliberately with `transform` or a separate asset. |
| Visual order differs from focus order | `order`, `row-reverse`, `grid-column` placement or absolute positioning used for meaningful content | Tab through the region and compare with the visual order | Keep DOM order meaningful; restrict reordering to decoration. |
| Table forces the whole page to scroll | The table is wider than the viewport | Check the table's `min-width` and the page's `overflow-x` | Wrap the table in a focusable, labelled scroll region; keep the page from scrolling sideways. |
| Layout shift when images or fonts load | Missing dimensions or late font swap | Record CLS; inspect image attributes and font loading | Reserve space with `aspect-ratio` or `width`/`height`; choose a deliberate font strategy. |
| A grid track grows beyond its maximum | `fr` automatic minimum, or content with `min-width: auto` | Inspect the track's resolved size | Use `minmax(0, max)` and set `min-width: 0` on the content. |

## Safe recovery order

1. **Reproduce at the smallest failing condition.** Use 320 CSS pixels, 200% text, the longest translation, or the narrowest container. Do not debug at a comfortable desktop width.
2. **Name the mechanism.** Overflow, automatic minimum, containment, scroll ancestor, writing mode, or fixed sizing. If you cannot name it, you are not ready to fix it.
3. **Fix the sizing contract first.** Prefer intrinsic sizing and `min-width: 0` over clipping or a new breakpoint.
4. **Add a breakpoint only when the composition changes.** A breakpoint that hides the symptom usually leaves the mechanism in place.
5. **Verify at both ends.** Test the fixed case and the original failing case; a fix that breaks the wide layout is not complete.
6. **Record what was not exercised.** Name any browser, zoom level or writing mode that was unavailable.

## Anti-patterns

- Adding `overflow: hidden` to the page to hide horizontal overflow. It clips focus rings and can break sticky positioning.
- Adding `!important` to force a width. Fix the sizing contract or the cascade instead.
- Replacing text with an image or smaller font to make a layout fit. It fails zoom and translation.
- Chasing device names (`iPhone`, `iPad`) when breakpoints should follow content.
- Using `order` to make the visual design work while leaving the DOM order confusing for keyboard and screen-reader users.
- Testing only in responsive mode. Responsive mode does not simulate text zoom, reflow or RTL.

## Blocked work

Report `blocked` when the required browser, device, zoom setting, translation or assistive technology is unavailable. State what was attempted, the exact check and error, the missing environment, the smallest decision needed, and what remains unverified. Do not replace a missing check with a claim from a different environment.

## Sources

- MDN Web Docs, *CSS layout*, last modified 18 November 2026.
- MDN Web Docs, *CSS Grid Layout*, last modified 20 November 2026.
- MDN Web Docs, *CSS Flexible Box Layout*, last modified 12 November 2026.
- MDN Web Docs, *CSS container queries*, last modified 8 July 2026.
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, success criteria 1.4.4, 1.4.10 and 1.4.12, Recommendation 12 December 2024.
