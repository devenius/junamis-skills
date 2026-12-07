# Motion failure modes

## When to load this reference

Load when an animation janks, shifts layout, ignores a user preference, replays unexpectedly or leaves content stuck. Start from the symptom, confirm the mechanism, then apply the smallest recovery.

## Diagnosis table

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Animation runs despite reduced motion | Only CSS was gated, the preference was read once, or the library owns the animation | Check `matchMedia` usage and the library config; toggle the OS setting | Gate both CSS and JavaScript; update on `change`; pass the preference to the library. |
| Content is blank until the animation finishes | Entrance animation starts from `opacity: 0` and visibility depends on it | Disable JavaScript or interrupt the animation | Render content visible; animate an enhancement; never make visibility depend on animation completion. |
| Jank while scrolling | Animating layout or paint properties, or too many composited layers | Record a performance trace; inspect the animated properties | Animate `transform`/`opacity`; reduce the animated area; remove unused `will-change`. |
| Layout shift when a panel opens | The element leaves flow or changes size | Record CLS; inspect geometry before and after | Reserve space or animate transform/opacity; use a grid-row technique for height. |
| Transition on `height: auto` does nothing | `auto` is not interpolable | Inspect the computed height during the transition | Use grid `0fr`/`1fr`, `interpolate-size` where supported, or measure in JS. |
| Animation replays on every state update | The node or class is recreated, or the animation is tied to a render | Observe the DOM and the class changes | Stabilize keys/classes; use a transition for state changes. |
| Exit animation is cut off | The node is removed immediately | Watch the DOM during close | Delay unmount until the animation ends, or accept an instant exit. |
| View transition aborts | Duplicate `view-transition-name`, or unsupported browser | Read the console; list transition names | Make names unique per element; provide a non-animated fallback. |
| Focus ring vanishes during motion | The animated surface clips or covers the focused element | Tab to the element and watch the ring | Raise the ring above the animation; avoid clipping the focused box. |
| Animation feels laggy or delayed | Long duration, a queued transition, or blocked input | Time the interaction; inspect the timeline | Shorten, make interruptible, and keep input responsive. |
| Users report dizziness | Parallax, zoom, large-area movement or rapid repetition | Ask about the effect and test with reduced motion | Remove or reduce the effect; provide a static alternative. |
| Flash or strobe | Rapid opacity or color changes | Count flashes per second | Keep below three per second; remove the effect. |

## Safe recovery order

1. **Reproduce with the preference set.** Test reduced motion, slow CPU and a low-end device, not only the default desktop.
2. **Name the mechanism.** Visibility dependence, non-interpolable property, layout animation, preference bypass, or lifecycle mismatch.
3. **Fix meaning before smoothness.** A static but understandable state beats a polished animation that hides content.
4. **Keep the smallest change.** Do not rewrite a design system to fix one transition.
5. **Verify both paths.** Normal and reduced motion, with interruption and with JavaScript disabled where the animation is CSS-only.
6. **Record what was not exercised.** Name any browser, device or assistive technology that was unavailable.

## Anti-patterns

- `* { animation: none !important; transition: none !important; }` as a reduced-motion strategy. It removes essential feedback and can break `transitionend` logic.
- Animating `width`, `height`, `top` or `left` for a large surface on every scroll frame.
- Leaving `will-change` on many elements permanently.
- Hiding content until an IntersectionObserver reveals it, with no fallback for no-JavaScript or reduced-motion users.
- Stacking a view transition on a router animation that already moves the same surface.
- Using motion to convey an error or state that is absent from the accessibility tree.
- Testing only in a fast development browser and claiming the animation is smooth.

## Blocked work

Report `blocked` when the required browser, device, preference setting or assistive technology is unavailable. State what was attempted, the exact check and error, the missing environment, the smallest decision needed, and what remains unverified. Do not replace a missing check with a claim from a different environment.

## Sources

- MDN Web Docs, *CSS animations*, last modified 3 November 2026.
- MDN Web Docs, *prefers-reduced-motion*, last modified 10 June 2026.
- MDN Web Docs, *View Transition API*, last modified 14 October 2026.
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, success criteria 2.2.2, 2.3.1 and 2.3.3, Recommendation 12 December 2024.
