---
name: html-css-motion
description: "Design and review CSS motion: transitions, keyframe animation, view transitions, easing and duration tokens, reduced-motion alternatives and animation performance. Use when an interface animates, when motion must respect user preferences, when an animation janks or shifts layout, or when a transition needs to communicate a state change without harming vestibular or cognitive accessibility. Not for visual choreography, brand motion design, or JavaScript animation libraries unless they interact with these rules."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: html-css
  category: web-frontend
  kind: capability
---

# CSS motion

## Purpose and activation

Produce motion that explains a change, respects the user's stated preferences, and stays off the critical rendering path. This capability owns transitions, keyframes, view transitions, reduced-motion behavior and animation cost.

Activate when:

- A state change needs a transition, or an existing animation feels abrupt, slow or distracting.
- Motion must honor `prefers-reduced-motion`, `prefers-reduced-transparency` or `prefers-contrast`.
- An animation janks, causes layout shift, or competes with input and scrolling.
- A view transition or entry animation is being added to a navigation or dialog.
- An interface contains autoplaying, looping, parallax or large-area movement that may affect vestibular comfort.
- Duration and easing values are inconsistent across components and need a shared motion scale.

Deactivate when the question is layout, semantics, color or a non-visual interaction. Do not use this skill to choose a brand's motion identity.

## When not to use

| Situation | Use instead |
|---|---|
| Grid, Flexbox, container queries, reflow or responsive type | `html-css-layouts` |
| Semantics, forms, labels or native controls | `html-css-html` |
| Cascade, layers, specificity, tokens or themes | `html-css-css` |
| Page-level review spanning structure, style, layout and motion | `html-css` |
| Component prop APIs, variants or framework animation libraries | `frontend-components` and the detected framework skill |
| Brand motion language, choreography or interaction concept | `ui-ux-design` (planned) |
| Measured INP, long tasks or rendering budgets beyond the animation | `frontend-performance` (planned) |
| A dedicated vestibular or WCAG audit | `frontend-accessibility` |

This skill does not install an animation library, redesign a brand, or own JavaScript animation architecture beyond the rules that affect accessibility and rendering.

## Project discovery

Establish these before changing motion. Record observed facts and mark unknowns.

| Area | Evidence to collect |
|---|---|
| Browser matrix | `browserslist` and support policy. Confirm support for view transitions, `@starting-style`, scroll-driven timelines and `transition-behavior`. |
| Existing motion | Transition and animation values, duration/easing tokens, keyframe names, libraries (Framer Motion, GSAP, WAAPI) and where motion is triggered. |
| User preferences | Whether `prefers-reduced-motion`, `prefers-reduced-transparency` and `prefers-contrast` are honored in CSS and in JavaScript. |
| Rendering mode | Client-rendered, server-rendered, streaming or view-transition-enabled. Which layer owns route transitions? |
| Performance | Animation frame budget, known jank, long tasks, layout-shift history and affected devices. |
| Content | Autoplaying media, looping decoration, carousels, parallax, large background motion and flash risk. |
| Acceptance | The state change motion should explain, the reduced-motion alternative, and the evidence that proves both. |

Read-only checks, run only where the files exist:

```bash
node -p "JSON.stringify(require('./package.json').browserslist ?? null)"
rg -n '@keyframes|transition:|animation:|prefers-reduced-motion|view-transition|@starting-style|animation-timeline|will-change|matchMedia' src --glob '*.{css,scss,pcss,tsx,jsx,vue,svelte,js,ts}'
```

Do not infer support from the development browser. A CSS transition that works in Chrome may be ignored in an older target, and a JavaScript animation may bypass the CSS media query entirely.

## Workflow

1. **Name the change the motion explains.** A transition should clarify cause and effect: a panel opening, a row entering, a state becoming pending. Decorative motion is optional and lower priority.
2. **Capture a baseline.** Record the current duration, easing, keyframes, trigger, frame behavior and reduced-motion result. Note any layout shift or input latency.
3. **Choose the mechanism.** Use the decision table below. Prefer a CSS transition for a simple state change, a keyframe animation for a multi-step entrance, the View Transitions API for a route or shared-element change, and JavaScript only when CSS cannot express the behavior.
4. **Define the motion token.** Set duration and easing from the project's scale. Use short durations for small feedback and longer durations for large surfaces; do not invent per-component values.
5. **Animate compositor-friendly properties.** Prefer `transform` and `opacity`. Treat `width`, `height`, `top`, `left`, `margin` and `box-shadow` as layout- or paint-heavy.
6. **Design the reduced-motion alternative.** Remove or shorten non-essential motion, keep essential feedback (for example, a brief opacity change), and verify that no information depends on the animation.
7. **Handle interruption.** A transition must behave when the user reverses the action mid-flight. Test rapid toggles, route changes and hover/focus transitions.
8. **Verify.** Exercise the normal and reduced-motion paths, measure frames or long tasks where jank is claimed, and check that focus and content remain usable throughout.
9. **Report.** State the mechanism, tokens, reduced-motion behavior, evidence, residual risk and status.

### Mechanism selection

| Need | Mechanism | Notes |
|---|---|---|
| A hover, focus or open/closed state | CSS `transition` | Cheap and interruptible. Keep the property list narrow. |
| A multi-step entrance or looping decoration | `@keyframes` with `animation` | Set `animation-fill-mode` deliberately; provide a reduced-motion variant. |
| Content appearing on first render | `@starting-style` plus a transition | Version-dependent; provide a static fallback. |
| Shared-element or route change | View Transitions API | Version- and framework-dependent; keep a non-animated fallback. |
| Scroll-linked reveal | Scroll-driven animations (`animation-timeline`) | Version-dependent; never hide content permanently behind the effect. |
| Height `auto` expansion | Grid `0fr` to `1fr`, or a measured height in JS | `height: auto` is not interpolable in most targets. |
| A complex timeline or spring | JavaScript animation library | Justify the dependency; honor `prefers-reduced-motion` in the library's configuration. |

## Motion decision points

- **Explain versus decorate.** Motion that explains a state change is worth the cost. Ambient loops, parallax and decorative entrances are optional and must yield to user preference.
- **CSS versus JavaScript.** CSS covers most state transitions and is easier to reduce. Use JavaScript when the animation depends on measured layout, gestures or a timeline that CSS cannot express.
- **Transition versus animation.** A transition interpolates between two states and is reversible; an animation follows keyframes and is not automatically reversible. Choose the simpler model.
- **Enter versus exit.** Entrance often uses ease-out (fast start, gentle stop); exit often uses ease-in. Keep the pair consistent.
- **Duration.** Use short values for micro-feedback and longer values for large surfaces. Treat any range as a project token, not a universal law; measure perceived responsiveness.
- **Reduced motion.** Reduce or replace, do not merely speed up. A 1 ms animation is still motion and can still be disorienting.
- **Route transitions.** Let the framework own them when it does; do not stack a view transition on top of a router animation.

## Correctness, accessibility and performance

**Accessibility**

- Respect `prefers-reduced-motion: reduce`. Gate non-essential motion behind `no-preference`, or explicitly shorten and simplify it under `reduce`.
- Keep essential state feedback: a loading indicator may still pulse or spin, but it must not be the only signal. Pair it with text or a static state.
- Do not convey information through motion alone. A slide-in error must also be present in the accessibility tree.
- No more than three flashes per second (WCAG 2.3.1). Avoid strobing, rapid zoom and large-area flicker.
- Moving, blinking or scrolling content that lasts more than five seconds needs a pause, stop or hide control (WCAG 2.2.2).
- Motion triggered by interaction should be disableable unless it is essential (WCAG 2.3.3, AAA; treat as a quality target).
- Respect `prefers-reduced-transparency` when blur or translucency carries meaning, and `prefers-contrast` for focus and boundary visibility.
- Manage focus during transitions: do not move focus unexpectedly, and keep the focus ring visible while an element animates.

**Correctness**

- Animate a property that can interpolate. `display`, `content` and `height: auto` need a discrete technique or a measured value.
- Use `transition-behavior: allow-discrete` and `@starting-style` only where supported; provide a fallback that still shows and hides content.
- Keep `animation-fill-mode` intentional. `forwards` can leave an element in a state the next render does not expect.
- Cancel or reverse transitions on rapid input. A transition that queues behind the previous one feels broken.
- Do not animate an element that is also being removed from the DOM without a plan for the exit; the node may disappear before the animation ends.
- Keep `view-transition-name` unique per rendered element. Duplicate names abort the transition.

**Performance**

- Animate `transform` and `opacity` where possible; they can run on the compositor. Animating layout properties forces reflow and can drop frames.
- Use `will-change` sparingly and remove it after the animation. Leaving it on many elements wastes memory and can hurt performance.
- Avoid animating `filter: blur()` and large `box-shadow` on scrolling surfaces. They are paint-heavy.
- Measure with the browser's performance panel or a long-task trace. Do not claim smoothness from a fast development machine.
- Test on a low-end device or a throttled CPU when the animation covers a large area or runs during scroll.
- Respect `prefers-reduced-motion` in CSS and in JavaScript. A CSS media query does not stop a WAAPI or library animation.

**Security and privacy**

- Motion must not leak sensitive state (for example, a distinctive animation that reveals a hidden admin control).
- Do not load remote animation assets, fonts or scripts without the project's normal supply-chain review.
- Keep animation code free of secrets and untrusted HTML injection.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| Animation ignores reduced-motion | Only CSS was gated, or the preference is read once | Gate CSS and JavaScript; listen to `matchMedia` changes and update the animation. |
| Content is invisible until the animation runs | Entrance animation hides content by default | Render content visible and animate a transform/opacity enhancement; never make visibility depend on script. |
| Jank during scroll | Layout or paint properties animated, or too many composited layers | Switch to `transform`/`opacity`, reduce the animated area, remove `will-change` where unused, and re-measure. |
| Layout shift when an element enters | The element is removed from flow or its size changes | Reserve space or animate only transform/opacity; measure CLS. |
| Transition does not run on `height: auto` | `auto` is not interpolable | Use a grid `0fr`/`1fr` technique, `interpolate-size: allow-keywords` where supported, or measure the height. |
| Animation replays on every render | The animation is keyed to a changing node or class | Stabilize keys and classes; use a transition for state changes. |
| Exit animation never completes | The node is unmounted before the animation ends | Delay removal until the animation ends, or accept an instant exit. |
| View transition aborts | Duplicate `view-transition-name`, or unsupported browser | Ensure unique names per element; provide a non-animated fallback. |
| Focus ring disappears during motion | The animation clips or hides the focused element | Keep the focused element visible and the outline above the animated surface. |
| Users report dizziness | Large-area movement, parallax or zoom | Remove or drastically reduce it; provide a static alternative under `reduce`. |

If the required browser, device, assistive technology or user-preference setting is unavailable, report `blocked`, name the missing check and leave the recommendation conditional.

## Verification and completion criteria

Use the project's own checks, then targeted manual evidence:

- Normal and `prefers-reduced-motion: reduce` runs, in the browser and with the OS setting where possible.
- Keyboard walkthrough during and after the animation; focus visible and not trapped.
- Rapid toggle, interruption and route-change behavior.
- Performance trace or long-task measurement for any animation claimed to be smooth.
- Layout-shift check when content enters or leaves.
- Flash and looping-motion review for WCAG 2.3.1 and 2.2.2.
- `prefers-reduced-transparency` and `prefers-contrast` where the design uses translucency.
- Screen-reader check that state changes are announced independently of the animation.

The task is complete when the motion explains the intended change, the reduced-motion alternative preserves meaning, keyboard and focus behavior remain correct, measured performance is acceptable on the target device, and the report lists commands, observed results and untested browsers or preferences.

## Related first-party skills

Load only what the task needs; none is mandatory.

- `html-css` — family entry point when motion is mixed with layout, semantics or cascade work.
- `html-css-layouts` — the layout a transition moves between.
- `html-css-css` — custom properties, layers and tokens for duration and easing.
- `html-css-html` — native controls and state that motion accompanies.
- `frontend-feedback` — loading, pending and error states that motion may accompany.
- `frontend-accessibility` — a dedicated vestibular, flash or reduced-motion audit.
- `frontend-performance` — measured INP, long tasks and rendering budgets.
- `ui-ux-design` (planned) — brand motion language and choreography.

When a named skill is planned or unavailable, apply this skill's method and record the gap.

## External recommendations

None. Motion guidance comes from the CSS specifications, WCAG and the project's design system. No external skill is required, and none should be bundled. If a project already uses an approved external recommendation, treat it as optional and keep this first-party guidance as the fallback.

## Sources

- MDN Web Docs, *CSS animations*, last modified 3 November 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_animations
- MDN Web Docs, *CSS transitions*, last modified 5 November 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_transitions
- MDN Web Docs, *prefers-reduced-motion*, last modified 10 June 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- MDN Web Docs, *View Transition API*, last modified 14 October 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
- W3C, *CSS Animations Level 1*, Working Draft 2 March 2023, accessed 2026-12-07: https://www.w3.org/TR/css-animations-1/
- W3C, *CSS Transitions Level 1*, Working Draft 11 October 2022, accessed 2026-12-07: https://www.w3.org/TR/css-transitions-1/
- W3C, *CSS View Transitions Module Level 1*, Working Draft 24 October 2024, accessed 2026-12-07: https://www.w3.org/TR/css-view-transitions-1/
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, Recommendation 12 December 2024; success criteria 2.2.2, 2.3.1 and 2.3.3, accessed 2026-12-07: https://www.w3.org/TR/WCAG22/

## Reference map

| File | Load when |
|---|---|
| `references/motion-system.md` | Designing duration/easing tokens, choosing transition versus keyframes versus view transitions, or building a reduced-motion strategy. |
| `references/failure-modes.md` | Diagnosing jank, layout shift, ignored preferences, replayed or stuck animations, and choosing a safe recovery. |
| `references/sources.md` | Checking specification editions, browser support and the evidence rules for version-dependent motion. |
