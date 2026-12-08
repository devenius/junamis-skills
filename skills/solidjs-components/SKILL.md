---
name: solidjs-components
description: "Use when shaping SolidJS components and how the reactive graph meets the DOM: props and children contracts, the destructuring trap, Show/For/Switch control flow, context providers, Suspense/Loading and ErrorBoundary/Errored placement, portals, refs, event delegation, SSR/hydration boundaries and accessibility wiring. Covers Solid-specific component construction and composition; signal/store mechanics belong to solidjs-reactivity and design-system method to frontend-*."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: solidjs
  category: web-frontend
  kind: capability
---

# SolidJS components

## Purpose and activation

Build and review Solid components that stay reactive, keep a clear public contract, and put async and error boundaries where they belong. A Solid component is a function that runs once: it sets up state and returns JSX, and the JSX expressions inside keep running. Every rule about props, children and control flow follows from that.

The outcome is a component with a defined prop/children contract, deliberate control flow, correct boundary placement, SSR-safe markup and accessible behavior, plus tests that prove updates and states.

Activate when:

- designing a component such as a table, combobox, dialog or compound tabs widget;
- a component stops updating because props are destructured or read once;
- choosing between `Show`, `For`, `Index`/positional `For`, `Switch`/`Match`, `Dynamic` or a plain expression;
- placing or debugging context, `Suspense`/`Loading`, `ErrorBoundary`/`Errored` or portals;
- a resource-backed panel suspends too much of the page;
- reviewing a public component's props, children or compatibility.

Deactivate when the question is why a memo, effect or store does not update: use `solidjs-reactivity`.

## When not to use

- Signal, memo, effect, store, resource or ownership mechanics: use `solidjs-reactivity`.
- Route data loading, SSR entry points or adapters owned by SolidStart: use a SolidStart skill when available.
- Test harness setup, runners or fixtures: use `testing` and the project's tooling.
- Generic design-system, layout, form UX or feedback method: use `frontend-*`.
- The accessibility standard itself: use `frontend-accessibility`; this skill covers only Solid wiring.
- Pure TypeScript typing mechanics: use `typescript`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Core line | `solid-js` version and renderer package. 1.x: `solid-js/web`, JSX source `solid-js`. 2.x: `@solidjs/web`, JSX source `@solidjs/web`. |
| Framework | SolidStart or Vite SPA; router; SSR/CSR/hydration mode. |
| Control-flow API | Which components the installed line exports. 1.x has `For`, `Index`, `Show`, `Switch`/`Match`, `Dynamic`, `Portal`. 2.x has `For` (keyed by default), `For keyed={false}`, `Repeat`, `Show`, `Switch`/`Match`, `dynamic()`; confirm `Portal` in the renderer reference. |
| Boundaries | 1.x: `Suspense`, `ErrorBoundary`, `SuspenseList`. 2.x: `Loading`, `Errored`, `Reveal`. |
| Context style | 1.x `<Context.Provider value>`; 2.x `<Context value>` component form. |
| Props helpers | 1.x `mergeProps`, `splitProps`; 2.x `merge`, `omit`. |
| Styling | CSS modules, global CSS, tokens, class/classList forms for the installed line. |
| UI library | Existing component library and primitives. Do not introduce a second one. |
| Consumers | The nearest comparable component and every current consumer of the one being changed. |
| Acceptance | Observable behavior, keyboard interaction, states and the checks that prove them. |

If the Solid line is unknown, stop before recommending control-flow or boundary APIs.

## Workflow

1. **Classify.** New component, API change, prop-reactivity bug, control-flow change, boundary issue or review. If the component is public, treat props and children as a compatibility contract.
2. **Model the contract.** Define props (types, optionality, defaults, getters), children shape, callbacks and exposed refs before implementation. Decide what state the component owns and what the parent owns.
3. **Choose control flow.** Pick `Show` versus `Switch`, keyed versus positional list rendering, and `Dynamic` only when the element or component is genuinely dynamic.
4. **Place boundaries.** Put loading and error boundaries around the smallest region whose fallback should replace it; keep the shell and controls outside.
5. **Implement the slice.** Include a real consumer, loading/empty/error states, keyboard behavior and focus handling.
6. **Check reactivity and SSR.** Props are read reactively; no primitive is created inside a ref callback; no browser global runs during server render; ids and markup are hydration-stable.
7. **Verify.** Type check, component tests for props/control flow/context/boundaries, keyboard check, visual check at supported widths and, for a public API, a compatibility review.
8. **Report.** State the contract, compatibility impact, evidence, unverified states and migration notes.

## Correctness, security and operations

### Props are getters

A parent's `value={count()}` compiles to a getter on the child's props object. `props.value` read inside the child's JSX stays reactive even though neither component re-runs. Destructuring (`{ value }`) or `const value = props.value` in the body reads once and freezes.

- Keep `props` whole and read `props.x` at the use site.
- Use `mergeProps`/`splitProps` (1.x) or `merge`/`omit` (2.x) when you must default or forward props, and read the result reactively.
- Use `createMemo(() => props.x * 2)` when a derived prop value needs identity.
- Never write to props. Pass a callback for child-to-parent changes.

### Children and composition

- Type children with `ParentProps` or a specific render-callback type.
- `props.children` is lazy. The `children()` helper resolves it once and returns an accessor plus `toArray()` when you must inspect or iterate.
- Resolve children inside the component's owner so context still reaches them.
- Prefer render props/callbacks over a boolean flag for every consumer.

### Control flow

- `Show` is truthiness-based; `0` and `""` render the fallback. Use an explicit comparison when those values are valid.
- `For` keys by item identity in 2.x (and by default in 1.x) and reuses rows; the callback receives the item and a reactive index. Use the positional form (`Index` in 1.x, `For keyed={false}` in 2.x) only when position is the identity.
- `Switch`/`Match` for mutually exclusive conditions; `Dynamic`/`dynamic()` for a reactive tag or component source.
- Do not `.map()` a list into JSX when `For` is available; you lose row reuse and reactive indexes.

### Boundaries

- `Suspense` (1.x) or `Loading` (2.x) shows a fallback before the first value; after that, updates are held and the old content stays visible. Use `isPending` to acknowledge a held update and `latest` for the control the user just touched in 2.x.
- `ErrorBoundary` (1.x) or `Errored` (2.x) catches errors in its subtree, not in its own fallback. Log the error; do not swallow it.
- Place boundaries per region, not around the whole page. Keep navigation and controls outside.
- 2.x: `on={key()}` on `Loading` re-arms the fallback when the subject changes; the expression must call the signal.

### Lifecycle, refs and events

- `onMount` (1.x) runs after the first render; `onSettled` is its 2.x replacement. `onCleanup` (or cleanup returned from an effect) releases listeners, timers and subscriptions.
- A ref callback receives the element after creation but owns nothing. Do not create effects or `onCleanup` inside it; create them in a directive factory during setup.
- Solid delegates supported events through the render root. Use camelCase handlers (`onClick`); lowercase `onclick` is a plain attribute. Use a ref with `addEventListener` for capture/passive options.
- Portals render outside the parent DOM (`Portal` in 1.x from `solid-js/web`; confirm the export in the installed 2.x renderer). Event delegation and context follow the owner, not the DOM parent; verify focus order.

### Accessibility

- Prefer native elements; if you must use a `div`, add role, name, state and keyboard handling.
- Label every control, including icon-only buttons.
- For overlays: move focus in, trap it, restore it on close, close on Escape, and keep the trigger's `aria-expanded` accurate.
- Announce async status with a live region; respect reduced motion.
- Control-flow remounts can drop focus: check after list reorder and conditional swaps.

### Security and SSR

- Never pass untrusted HTML to `innerHTML`; sanitize at the trust boundary or render text.
- No browser globals during render; guard them in effects or client-only branches.
- Stable ids for SSR/hydration; do not render random or time-based markup on the server.
- Server data reaches the component as a DTO; authorization happens on the server.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Destructured props (stale child) | Keep `props` whole; read at the use site; add a test that changes the parent value |
| Re-run assumption (effects added to "refresh" the body) | Delete them; derive instead; the body runs once |
| Wrong control flow (`.map()`, `For` where position is identity, `Index` misuse) | Choose by identity semantics; stabilize item objects |
| Boundary overload (whole page suspends) | Move the boundary down to the failing region; keep the shell interactive |
| Boundary swallow (error hidden, no telemetry) | Log in the fallback/handler, expose retry, add a failing-path test |
| Context default trap (missing provider silently works) | Omit the default so `useContext` throws, or assert provider presence |
| Children read eagerly or resolved outside the owner | Use `children()` inside the component; keep context reachable |
| Ref timing (layout read before mount, listener leak) | Use the settled/effect phase and symmetric cleanup |
| SSR hazard (browser global, unstable id, client-only branch) | Guard, stabilize, or render after hydration |
| Accessibility loss (div controls, missing labels, escaping focus, unnamed icons) | Restore semantics and keyboard behavior; test with keyboard and an accessibility checker |
| Over-abstraction (boolean flag per consumer) | Split variants or accept explicit render props |

## Verification and completion criteria

Run the project's own commands and record **passed**, **failed** or **not run**:

```bash
pnpm exec tsc --noEmit
pnpm exec eslint .
pnpm test
pnpm build
```

Task-specific checks:

- a component test that changes a parent value and asserts the child updated (proves props are reactive);
- a list test that reorders items and asserts row state/focus is preserved;
- a context test with and without the provider;
- a boundary test for loading, error and retry;
- an SSR/hydration smoke render for the changed component;
- a keyboard-only pass for every interactive element.

Complete when the contract is documented, reactivity is proven by a test, boundaries are placed per region, states and accessibility are covered, compatibility impact is stated, and the checks above are reported honestly.

## Related first-party skills

- `solidjs` — family entry and stack discovery.
- `solidjs-reactivity` — signals, memos, effects, stores, async sources and ownership.
- `frontend-components`, `frontend-accessibility`, `frontend-feedback` — generic component, a11y and state UX method.
- `typescript` — JSX, prop and children typing.
- `testing` — component test strategy and harness selection.
- `performance` — when control-flow or component cost is measured.

## External recommendations

None. `catalog/external-skills.yaml` has no SolidJS recommendation; use the official Solid documentation and the project's design system. Never install, copy or bundle external skill content.

## Sources

- Solid documentation, "Components and JSX", https://docs.solidjs.com/concepts/components-and-jsx — accessed 2026-12-08.
- Solid documentation, "Boundaries" and "Async reactivity", https://docs.solidjs.com/concepts/boundaries and https://docs.solidjs.com/concepts/async-reactivity — accessed 2026-12-08.
- Solid documentation, "Stores", https://docs.solidjs.com/concepts/stores — accessed 2026-12-08.
- Solid documentation, "From Solid 1.x", https://docs.solidjs.com/migration/from-solid-1 (control flow, context, boundaries, props helpers) — accessed 2026-12-08.
- Solid 1.x documentation, https://v1.solidjs.com/ (1.x component and control-flow APIs) — accessed 2026-12-08.
- `solid-js` 2.0.5 and `@solidjs/web` 2.0.5 releases, https://github.com/solidjs/solid/releases (2026-12-06); npm registry https://registry.npmjs.org/solid-js/latest.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Defining a component contract, choosing control flow, placing boundaries or checking SSR safety |
| [Failure modes](references/failure-modes.md) | Diagnosing stale props, row rebuilds, boundary misuse, context or ref problems |
| [Sources](references/sources.md) | Verifying a component or boundary API against a specific Solid line, or recording dated evidence |
