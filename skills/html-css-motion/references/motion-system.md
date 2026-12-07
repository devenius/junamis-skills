# Motion system

## When to load this reference

Load when designing a motion scale, choosing between a transition, a keyframe animation and a view transition, or building a reduced-motion strategy that keeps meaning. Load before adding a new duration, easing curve or `@keyframes` block.

## Start from meaning

Every animation should answer one of these questions:

- What changed? (a panel opened, a row was added, a step completed)
- Where did it come from or go? (directional movement, shared element)
- Is the system busy? (pending, loading, saving)
- Did the action succeed or fail? (confirmation, error)

If none applies, the motion is decoration. Decoration is allowed, but it must be optional and must not delay content or input.

## Duration and easing tokens

Define a small scale in custom properties and use it everywhere:

```css
:root {
  --motion-duration-fast: 120ms;
  --motion-duration-base: 200ms;
  --motion-duration-slow: 320ms;

  --motion-ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --motion-ease-enter: cubic-bezier(0, 0, 0.2, 1);
  --motion-ease-exit: cubic-bezier(0.4, 0, 1, 1);
}
```

Heuristics, not laws:

- Small feedback (hover, focus, toggle) is usually fastest.
- Medium surfaces (menus, drawers, cards) can take longer.
- Large surfaces (page changes, full-screen sheets) can take longest, but must not block input.
- Entrance often uses an ease-out curve; exit often uses ease-in.
- A spring can feel natural for direct manipulation, but it is harder to interrupt and to reduce. Use it deliberately.

Measure perceived responsiveness on the target device. Do not copy a duration table from a blog post without checking it in context.

## Transition versus keyframes versus view transition

| Use | Mechanism | Reversible? | Reduced-motion handling |
|---|---|---|---|
| Hover, focus, open/closed, color or transform change | `transition` | Yes, if the property is interpolable | Wrap the transition or zero its duration under `reduce`. |
| Multi-step entrance, attention pulse, looping decoration | `@keyframes` | No, unless you write a reverse animation | Provide a reduced variant; stop loops under `reduce`. |
| Route or shared-element change | View Transitions API | Managed by the browser | Skip `startViewTransition` under `reduce`; keep a static fallback. |
| Scroll-linked progress | `animation-timeline` | Tied to scroll | Disable or simplify under `reduce`; never hide content without it. |
| Gesture-driven movement | JavaScript or WAAPI | Depends on implementation | Check `matchMedia` in the animation code, not only in CSS. |

### A safe transition

```css
.panel {
  opacity: 0;
  transform: translateY(0.5rem);
  transition:
    opacity var(--motion-duration-fast) var(--motion-ease-enter),
    transform var(--motion-duration-fast) var(--motion-ease-enter);
}

.panel[data-open="true"] {
  opacity: 1;
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .panel {
    transition: none;
  }
}
```

The content is present in the DOM in both states. The animation is an enhancement, not a visibility requirement.

### A keyframe entrance

```css
@keyframes rise-in {
  from { opacity: 0; transform: translateY(0.75rem); }
  to { opacity: 1; transform: none; }
}

.toast {
  animation: rise-in var(--motion-duration-base) var(--motion-ease-enter) both;
}

@media (prefers-reduced-motion: reduce) {
  .toast {
    animation: none;
  }
}
```

`both` keeps the final state; confirm that the element's base styles agree with the final keyframe, otherwise the next render can jump.

## Reduced motion

`prefers-reduced-motion: reduce` means the user has asked the system to minimize non-essential motion. It does not mean "no feedback" and it does not mean "make it faster".

Strategy:

1. Remove translation, scale, rotation, parallax, zoom and large-area movement.
2. Keep short opacity or color transitions when they aid comprehension.
3. Replace an animated progress indicator with a static label or a subtle non-motion cue where possible.
4. Stop autoplaying loops and carousels, or provide a pause control regardless of preference (WCAG 2.2.2).
5. In JavaScript, read the preference and update on change:

```js
const query = window.matchMedia("(prefers-reduced-motion: reduce)");

function applyPreference() {
  document.documentElement.dataset.motion = query.matches ? "reduced" : "full";
}

query.addEventListener("change", applyPreference);
applyPreference();
```

Do not blanket-disable every animation with `* { animation: none !important; transition: none !important; }`. That also removes essential feedback and can break components that rely on `transitionend`.

Also consider:

- `prefers-reduced-transparency` for blurred or translucent surfaces.
- `prefers-contrast` for focus rings and boundaries.
- `prefers-reduced-data` for heavy animated media, where supported.

## Height and discrete transitions

`height: auto` is not interpolable in most targets. Options, in order of preference:

1. **Grid rows.** Animate `grid-template-rows` from `0fr` to `1fr` on a wrapper with `overflow: hidden` and a child with `min-height: 0`.
2. **`interpolate-size: allow-keywords`.** Newer; check support and keep a fallback.
3. **Measure in JavaScript.** Set an explicit height, animate to it, then clear it after `transitionend`. Handle interruption and content changes.

```css
.disclosure {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--motion-duration-base) var(--motion-ease-standard);
}

.disclosure[data-open="true"] {
  grid-template-rows: 1fr;
}

.disclosure > * {
  overflow: hidden;
  min-height: 0;
}
```

For `display: none` to `display: block`, `transition-behavior: allow-discrete` and `@starting-style` can help where supported. Always verify the unsupported path still shows and hides content.

## View transitions

```js
function navigate(update) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reduce) {
    update();
    return;
  }
  document.startViewTransition(update);
}
```

Rules:

- Give each shared element a unique `view-transition-name` for the duration of the transition.
- Do not stack a view transition on a router that already animates the same surface.
- Provide a non-animated fallback; the content must appear even if the API is missing.
- Keep the transition short; a route change that waits on a long animation feels slower than no animation.
- Verify focus and scroll restoration after the transition.

## Testing motion

- Toggle the OS reduced-motion setting and reload; do not rely only on DevTools emulation if the project supports real devices.
- Trigger the animation repeatedly and rapidly; check interruption and reversal.
- Navigate away mid-animation; check for errors and leaked timers.
- Measure frames or long tasks for any animation claimed to be smooth.
- Check that content is visible with JavaScript disabled when the animation is CSS-only.
- Confirm that the accessibility tree exposes the final state, not only the animated visual.

## Sources

- MDN Web Docs, *CSS animations*, last modified 3 November 2026.
- MDN Web Docs, *CSS transitions*, last modified 5 November 2026.
- MDN Web Docs, *prefers-reduced-motion*, last modified 10 June 2026.
- MDN Web Docs, *View Transition API*, last modified 14 October 2026.
- W3C, *CSS Animations Level 1*, Working Draft 2 March 2023.
- W3C, *CSS Transitions Level 1*, Working Draft 11 October 2022.
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, success criteria 2.2.2, 2.3.1 and 2.3.3, Recommendation 12 December 2024.
