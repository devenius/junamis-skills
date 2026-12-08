# Failure modes

## When to load this reference

Load when a responsive design overflows, clips, hides content or behaves differently from the design at some width, and you need to diagnose it.

## Symptoms and causes

| Symptom | Likely cause | Recovery |
|---|---|---|
| Horizontal scroll on a phone | Fixed width, `min-width`, long unbroken string, image without `max-width` | Find the element, allow wrapping or shrink, test at 320px |
| Text clipped in a card | Fixed `height`, `overflow: hidden` | Use `min-height`, let content grow |
| Layout jumps between widths | Overlapping `min`/`max` media queries | Use range syntax, define mobile-first order |
| Component breaks in a sidebar | Viewport media queries used for a component | Use container queries |
| Type too small on phone / huge on desktop | Pure `vw` font size | Use `clamp()` with rem bounds |
| Touch controls mis-tap | Targets under the minimum or too close | Enlarge hit area, add spacing |
| Content lost in landscape | Sticky header plus short viewport | Reduce chrome, allow scroll |
| Zoom to 200% loses content | Fixed heights, absolute positioning, no wrap | Use relative units and reflow |
| Rotation locked | Orientation lock used to hide a bug | Fix the layout, remove the lock |
| RTL layout broken | Physical `left`/`right`, `margin-left` | Use logical properties |
| Hidden content still focusable | `visibility`/off-screen hide without managing focus | Use `hidden`/`inert` or remove from flow consistently |
| Design and code breakpoints disagree | Duplicated, untokenized values | Share breakpoint tokens |

## Common mistakes

- **Designing mobile as an afterthought.** Shrinking a desktop layout often removes the primary task. Start from content priority.
- **Too many breakpoints.** Each additional breakpoint multiplies test cases and drift. Prefer intrinsic layout.
- **Assuming a resized desktop window is a phone.** Pointer, hover, performance and font rendering differ; test on real devices where possible.
- **Using `vw` for everything.** It ignores user font settings and produces extremes.
- **Hiding instead of adapting.** `display: none` on essential content is a loss, not a response.
- **Disabling zoom to fix overflow.** This harms users and fails accessibility.
- **Trusting one browser.** Test the support matrix.

## Triage

1. Reproduce at the exact width, orientation, zoom and container.
2. Identify the offending element (inspect, outline, or binary-search the width).
3. Classify: intrinsic-layout fix, query change, content-priority decision, or accessibility bug.
4. Fix the smallest cause, then re-test that width and its neighbors.
5. Record the finding and whether it was verified.

## Reporting blocked work

Stop and report when the minimum supported width, the support matrix or the acceptance criteria are unknown, or when a third-party embed cannot reflow and no fallback exists. State what was tested, what failed, and what decision is needed.
