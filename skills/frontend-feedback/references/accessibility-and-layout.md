# Accessibility and layout of feedback states

## When to load this reference

Use when wiring loading and error announcements, managing focus across async replacement, honoring motion preferences, or preventing skeletons and banners from shifting the layout.

## Mark the region that is changing

```html
<section aria-labelledby="orders-heading" aria-busy="true">
  <h2 id="orders-heading">Orders</h2>
  <p role="status">Loading orders…</p>
</section>
```

- Put `aria-busy="true"` on the smallest container being replaced, not on the whole application.
- Remove it when the terminal state is rendered. If it never clears, assistive technology may treat the region as permanently updating.
- Give the region an accessible name through a heading or `aria-label` so the announcement has context.
- Prefer text in the status node. An icon or spinner alone has no accessible meaning.

## Announce transitions, not ticks

Use a single persistent status node per region:

```html
<p role="status" aria-live="polite" aria-atomic="true"></p>
```

- `role="status"` implies a polite live region. Update its text when the state changes: "Loading", "12 orders loaded", "Refresh failed. Showing earlier results."
- Do not re-announce polling ticks, progress percentages every frame, or the same message on every render. Compare the message before writing it.
- Reserve `role="alert"` or `aria-live="assertive"` for failures that interrupt the user, such as a lost connection during checkout. Overuse makes every screen reader output urgent.
- Avoid rendering two live regions for the same event. Duplicate announcements are a common defect when both a toast and an inline error exist.
- After an action, announce the outcome in the region the user is already in. Do not move focus to a toast.

## Focus rules

| Event | Focus behavior |
|---|---|
| Refresh succeeds | Stay on the current control; do not move focus |
| Refresh fails | Stay put; the inline error is announced politely |
| Mutation succeeds | Stay near the action; announce the result |
| Mutation fails with field errors | Move to the first invalid field or an error summary |
| Dialog opens after an async load | Move into the dialog once, then trap focus per its pattern |
| Route-level error page | Move to the page heading or error summary |
| Content is removed while focused | Move to the nearest stable ancestor and announce why |

Never let a rerender destroy the focused element. Stable keys, stable DOM structure and rendering the spinner beside the control rather than replacing it all prevent most focus loss.

## Skeleton rules

A skeleton is a promise about geometry. If it does not match the final layout, it causes the shift it was meant to hide.

- Match line height, block height, image aspect ratio, column widths and gaps.
- Use `min-height` or `aspect-ratio` on the container when the final size is known; reserve space for banners and error rows too.
- Do not render a skeleton for a control that already has a stable label; disable or mark the control busy instead.
- Do not stack a skeleton, a spinner and a loading toast for the same region.
- Keep skeleton animation subtle. A sweeping gradient across a large surface can be distracting and costly.

## Motion and timing

```css
@media (prefers-reduced-motion: reduce) {
  .skeleton::after,
  .spinner {
    animation: none;
  }
}
```

- Respect `prefers-reduced-motion`; remove non-essential animation rather than shortening it.
- Avoid flashing an indicator for a request that settles immediately. If a delay is used, base the threshold on measurement or an approved product rule and apply it consistently.
- Do not use animation as the only signal that work is happening. Pair it with text that is available to assistive technology.
- WCAG 2.2 SC 2.2.2 and 2.3.3 apply to moving, blinking and animated content; check the project's obligations rather than assuming a decorative animation is exempt.

## Layout stability

Common sources of shift in feedback UI:

1. Skeleton height differs from loaded rows.
2. An error banner is inserted above content and pushes it down.
3. A spinner replaces text, changing the control's width.
4. An image has no dimensions and expands on load.
5. A toast overlays a control, then disappears and changes hit targets.
6. Fonts swap after the skeleton is measured.

Reserve space for the banner in the region's layout, give media explicit dimensions, and keep controls mounted. Measure with the browser's layout-shift entries or the project's existing performance harness:

```js
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (!entry.hadRecentInput) console.log(entry.value, entry.sources);
  }
}).observe({ type: "layout-shift", buffered: true });
```

Use this to locate shifts during development, not to assert a production score. Field and lab measurements answer different questions.

## Verification

- Inspect the accessibility tree for the region's name, `aria-busy` state and status text before, during and after loading.
- Tab through the region while it refreshes; focus must not move or disappear.
- Trigger an error and confirm it is both visible and announced once.
- Enable reduced motion and confirm non-essential animation stops.
- Throttle the network and compare element positions across the skeleton-to-content swap at a narrow and a wide viewport.
- Check that the loading state is understandable with CSS disabled and with images blocked.

## Sources

- W3C, WCAG 2.2, Recommendation dated 12 December 2024: SC 4.1.3, 2.2.2, 2.3.3, 1.4.13 — accessed 2026-12-07.
- MDN, `aria-live` (2025-09-23) and `aria-busy` (2025-06-23) — accessed 2026-12-07.
- web.dev, Cumulative Layout Shift (updated 2023-04-12) and Optimize INP (updated 2025-09-02) — accessed 2026-12-07.
