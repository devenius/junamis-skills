# Motion sources and evidence rules

## When to load this reference

Load when a motion recommendation depends on a specification edition, browser support, a user-preference media query or an accessibility criterion, or when you need to record where a claim came from.

## Evidence rules

- Cite the specification or vendor documentation and the date you checked it.
- Separate the CSS feature from the JavaScript API. A supported CSS property does not imply a supported `document.startViewTransition`.
- Check the declared browser matrix, not the authoring machine.
- For a performance claim, record the device, throttling, browser version and the trace or measurement used.
- For a reduced-motion claim, record whether the check used the OS setting or only DevTools emulation.
- Do not invent frame rates, durations or support percentages. If a measurement was not taken, say so.

## Source map

| Topic | Primary source | Use |
|---|---|---|
| Transitions | W3C CSS Transitions Level 1; MDN | Interpolation, timing functions, reversal. |
| Keyframe animations | W3C CSS Animations Level 1; MDN | Keyframes, fill mode, play state, composition. |
| View transitions | W3C CSS View Transitions Module Level 1; MDN | `view-transition-name`, pseudo-elements, fallback. |
| User preferences | W3C Media Queries Level 5; MDN | `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast`. |
| Flashing and movement | W3C WCAG 2.2, SC 2.2.2 and 2.3.1 | Pause controls, flash threshold. |
| Interaction animation | W3C WCAG 2.2, SC 2.3.3 | Disabling motion from interaction (AAA). |
| Performance | MDN, *CSS performance optimization*; browser performance tools | Compositor-friendly properties, `will-change`, paint cost. |
| Scroll-driven animation | W3C Scroll-driven Animations; MDN | `animation-timeline`, `view()`, `scroll()`. |

## Version-dependent features

- View Transitions API (same-document and cross-document).
- `@starting-style`.
- `transition-behavior: allow-discrete`.
- `interpolate-size: allow-keywords`.
- Scroll-driven animations (`animation-timeline`).
- `animation-composition`.
- `prefers-reduced-transparency` and `prefers-reduced-data`.
- CSS `@media (prefers-contrast: more)`.

For each, record the oldest supported browser in the matrix and the fallback. A fallback that shows content instantly is acceptable; a fallback that hides content is not.

## Citation format

```text
- W3C, CSS Animations Level 1, Working Draft 2 March 2023, accessed 2026-12-07.
```

For a manual check:

```text
- Chromium 142 on Linux, CPU 4x throttle, reduced-motion enabled, checked 2026-12-07; Safari and Firefox not exercised.
```

## Sources

- MDN Web Docs, *CSS animations*, last modified 3 November 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_animations
- MDN Web Docs, *CSS transitions*, last modified 5 November 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_transitions
- MDN Web Docs, *prefers-reduced-motion*, last modified 10 June 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- MDN Web Docs, *View Transition API*, last modified 14 October 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
- MDN Web Docs, *CSS performance optimization*, last modified 24 September 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/Performance/CSS_performance
- W3C, *CSS Animations Level 1*, Working Draft 2 March 2023, accessed 2026-12-07: https://www.w3.org/TR/css-animations-1/
- W3C, *CSS Transitions Level 1*, Working Draft 11 October 2022, accessed 2026-12-07: https://www.w3.org/TR/css-transitions-1/
- W3C, *CSS View Transitions Module Level 1*, Working Draft 24 October 2024, accessed 2026-12-07: https://www.w3.org/TR/css-view-transitions-1/
- W3C, *Media Queries Level 5*, Working Draft 8 September 2025, accessed 2026-12-07: https://www.w3.org/TR/mediaqueries-5/
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, Recommendation 12 December 2024, accessed 2026-12-07: https://www.w3.org/TR/WCAG22/
