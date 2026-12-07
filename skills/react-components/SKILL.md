---
name: react-components
description: "Use when designing or reviewing a React component API: props and defaults, children and slots, compound components, controlled versus uncontrolled inputs, keys and identity, refs, error/Suspense/portal boundaries, styling variants, or a public component-library change. Covers the React-specific expression of those concerns and the compatibility decisions that are expensive to reverse, without duplicating generic design-system, form or accessibility method."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react
  category: web-frontend
  kind: capability
---

# React components

## Purpose and activation

Design a component's public contract so callers can use it correctly without reading its internals, and so the implementation can change without breaking them. This capability owns the decisions that are expensive to reverse: what a component accepts, who owns each value, what it renders in every state, how it composes with siblings, and how refs and boundaries expose it.

The outcome is a prop contract and composition plan, implemented as a small vertical slice with a representative consumer, a compatibility statement for public components, and tests for behavior, keyboard use and controlled/uncontrolled modes.

Activate when:

- designing a reusable component (`DataTable`, `Combobox`, `Dialog`, `Field`) or changing its API;
- a component works uncontrolled but breaks when a parent passes `value`;
- splitting a large component into compound subcomponents without breaking consumers;
- diagnosing lost focus, reset state or wrong identity after a list or tree change;
- reviewing a public component-library change for compatibility and accessibility.

## When not to use

- The symptom is an effect running twice, never, with stale data, or after unmount: use `react-hooks`.
- The real question is where state lives across the application: use `react-state` or `state-management`.
- Suspense, hydration, transitions or RSC boundaries dominate: use `react-rendering`.
- The task is measured optimization or bundle size: use `react-performance`.
- Test harness or async test strategy is the subject: use `react-testing`.
- Generic layout, form validation policy, feedback states or accessibility method belongs to `frontend`, `frontend-forms`, `frontend-feedback` or `frontend-accessibility`.
- A design-system token, brand or multi-library governance decision is the subject: use `ui-ux-design` or `ui-ux-design-design-system` (both planned).
- The component is actually a route, loader or server mutation: use the framework skill.

## Project discovery

| Area | Evidence to collect |
|---|---|
| React major | Installed `react`, `react-dom` and `@types/react` versions. This decides ref, context and `defaultProps` conventions. |
| TypeScript | `strict`, JSX mode and whether props are exported. Read the nearest typed component before writing a new prop type. |
| Component conventions | File layout, naming, `forwardRef` usage, display names, variant helpers, class merging and test location. |
| Design system | Existing primitives, tokens, spacing, focus rings, icon set and dark/high-contrast support. Do not add a second library. |
| Forms | Form library, validation schema, field wrapper, error display and pending/submission pattern. Reuse it rather than reimplementing. |
| Styling | CSS modules, Tailwind, CSS-in-JS, vanilla-extract or another system; how variants and `className` overrides are merged. |
| Consumers | Every import of the component, public exports, documentation, stories and visual tests. For a public package, record the semver policy. |
| Boundaries | Server/client split, serializable props, existing error boundaries, Suspense seams and portals. |
| Acceptance | The behavior a consumer must observe: keyboard path, controlled value, loading/empty/error state, visual breakpoint, API compatibility. |

Read the two or three most similar components before inventing a pattern. If the React major is unknown where ref or `defaultProps` behavior matters, stop and establish it.

## Workflow

1. **Classify the change.** New component, API change, decomposition, controlled/uncontrolled bug, or review. Internal components get the smallest local API; public components get a compatibility contract.
2. **Inventory consumers.** Find imports, stories, docs and tests. For a public component, record current prop names, defaults and rendered DOM that consumers may depend on.
3. **Model ownership.** Decide which state the component owns, which the caller owns, and which is derived. Write the prop contract before implementation.
4. **Name every state.** Default, hover, focus, active, disabled, loading, empty, error, unauthorized and overflow. A data-driven component is not done until these are designed.
5. **Choose composition.** Prefer plain props and `children`. Introduce compound/context patterns only when they remove real duplication or coordinate subcomponents. Record the accessibility and typing cost.
6. **Implement a vertical slice.** Include a representative consumer and both controlled and uncontrolled usage if both are promised.
7. **Check identity and boundaries.** Confirm stable keys, no component types created during render, and no server-only or non-serializable value crossing a boundary.
8. **Verify and report.** Type check, behavior and keyboard tests, controlled/uncontrolled tests, visual check at supported breakpoints, public-API diff, build.

### Prop contract

- Make required props required and optional props genuinely optional. Avoid a single `data` or `config` bag that hides the contract.
- Use a discriminated union for mutually exclusive modes (`variant: 'link' | 'button'`, `mode: 'single' | 'multiple'`) instead of several booleans that can contradict each other.
- Use default parameter values for function components. React 19 ignores `propTypes` and removes `defaultProps` support for function components; class components still support `defaultProps`.
- Prefer explicit named props over boolean explosions (`isCompact`, `isLoading`, `isSelected`) when combinations are not independent.
- Type `children` as `ReactNode` when any renderable content is accepted. Use a render prop or named slot only when the child needs parent data or placement.
- Pass through the props consumers expect (`className`, `style`, `id`, `aria-*`, `data-*`) deliberately, and document which ones the component owns.
- Keep event handler names consistent with the platform (`onChange`, `onOpenChange`, `onSelect`) and state the argument shape.
- Do not expose internal state setters. Expose an intent (`onOpenChange`) or an action, not the implementation.

### Composition choices

| Pattern | Use when | Cost |
|---|---|---|
| Plain props | One component, a small number of variations | Grows into boolean flags if the variation space is not modelled |
| `children` | The caller controls content and layout | Parent cannot coordinate child state without another mechanism |
| Compound components with context | Subcomponents must coordinate (tabs, menu, field) and the caller wants explicit structure | Hidden required ordering, context that returns `undefined`, harder typing and testing |
| Component injection (`renderCell`, `as`) | The caller must replace a render slot | Prop identity can break memoization; document the contract |
| `asChild` / polymorphic `as` | One visual primitive must adopt another element's semantics | Easy to lose semantics, refs and TypeScript inference; do not require a library for it |

Prefer the least powerful pattern that removes the actual duplication. A compound API must either enforce required ordering (documented structure or runtime check) or work in any order. Context without a provider should fail with a clear error, not silently render `undefined`.

### Identity and keys

- Use a stable domain id for list keys. Array index is acceptable only for a static list that never reorders, inserts or removes items with state.
- A changed `key` remounts the subtree and resets its state; use that deliberately to reset a form when the record changes, not accidentally through a changing key.
- Do not define a component type inside another component's render. A new function identity remounts the subtree and loses focus and input state.
- Keep element position stable when possible. Conditional wrappers and changing parent types also reset identity.
- Distinguish component identity from element position: moving a stateful row to a different position preserves state only when its key moves with it.

### Controlled and uncontrolled inputs

| Mode | Contract | Source of truth |
|---|---|---|
| Controlled | `value` plus `onChange` (or the platform's equivalent) | Caller; component renders the supplied value and reports edits |
| Uncontrolled | `defaultValue` plus optional `onChange` | Component/DOM; caller reads on submit or through a ref |
| Both | Choose the mode once from whether `value` is defined, then keep it stable | Document precedence; never switch modes at runtime |

Rules:

- Do not copy a prop into `useState` and then ignore later prop changes. That creates a component that looks controlled but diverges.
- `undefined` means "not provided"; `null` is a value. Decide what an empty input means and keep it consistent with the form schema.
- A controlled input without an `onChange` is effectively read-only; make that explicit rather than shipping a warning.
- Derive display values during render (formatting, masking, derived validity) instead of storing a second copy.
- Support both modes only when consumers need it, and test mount, prop update, user edit, reset and form submission in both.
- For React 19 Actions, use `useActionState` for returned state and pending status, and `<form action>` for progressive enhancement where the framework supports it. Do not hand-roll pending state when these APIs fit.

### Forms and accessibility wiring

- Associate every label with its control. Generate ids with `useId` (React 18+) when the component may render more than once; do not hardcode duplicate ids.
- Preserve `name`, `autoComplete`, `inputMode`, `required`, `disabled` and native validation attributes. A wrapper must not swallow them.
- Connect help text and errors with `aria-describedby` and `aria-invalid`; announce async errors without moving focus unexpectedly.
- Use a real `<button>`, `<input>`, `<select>`, `<dialog>` or `<a>` where one exists. Add ARIA only to fill a genuine semantic gap.
- Give icon-only controls an accessible name. Do not put `aria-hidden="true"` on a focusable element.
- Manage focus on mount/unmount for overlays: move focus in, trap it only where the pattern requires it, restore it to the trigger on close, and close on Escape.
- Do not stop propagation of keyboard events a parent needs. If a wrapper handles a key, document it and test the nested control.
- Respect reduced motion and visible focus. A component API that accepts animation must still work when motion is reduced.

### Refs and boundaries

- React 19 accepts `ref` as a normal prop; use it for new function components. `forwardRef` still works in React 19 but is deprecated in documentation and will be removed in a future release; use it only for React 18 and earlier or for libraries that must support both.
- In React 19, a ref callback may return a cleanup function. Do not return any other value from a ref callback.
- Expose a DOM node only from low-level primitives. Prefer a constrained `useImperativeHandle` object (`focus`, `scrollIntoView`) over the whole node for higher-level components.
- If a prop can express the behavior (`isOpen`, `value`), do not invent an imperative ref API.
- Put an error boundary around a failure domain, not around every component. Put Suspense boundaries at seams where waiting is expected. Use portals for overlays that must escape overflow or stacking contexts.
- Server-to-client props must be serializable: functions other than Server Functions, non-plain class instances, null-prototype objects and non-global symbols are rejected. React's RSC serialization accepts primitives, arrays, plain objects, `Date`, `Map`, `Set`, typed arrays and Promises where the installed framework enables it; verify the version. Pass a plain DTO or move the interaction to the client.
- Importing a browser-only module during SSR must be avoided or isolated behind a client boundary.

### Styling, compatibility and security

- Merge `className` and `style` rather than replacing them silently. Use the project's class-merging helper and design tokens, not hardcoded colors.
- Model variants in one place (map or variants helper), not as scattered conditionals. Keep the variant names stable once public.
- For a public component, treat prop renames, default changes and rendered-DOM changes as compatibility events: deprecate, document, add a codemod or migration note, and keep a regression test.
- Prefer additive changes. Remove a prop only after consumers have migrated.
- Never pass untrusted HTML to `dangerouslySetInnerHTML`. Sanitize at the trust boundary with an allowlist, or render structured content. Sanitization is not a substitute for authorization.
- Do not rely on hidden or disabled UI for security. The server must enforce the action.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Prop copied into state | Remove the copy, derive during render, or make the component explicitly uncontrolled |
| Both `value` and `defaultValue` accepted ambiguously, or mode switches at runtime | Pick the mode from prop presence once, document it, and warn or reject mixed usage |
| Index keys on a reorderable or stateful list | Use a stable id; add a test that reorders and asserts row state follows the item |
| Component defined inside render, or key changes unintentionally | Move the type outside, stabilize the key, and test focus/input across parent updates |
| Compound context silently returns `undefined` | Throw a clear provider error, document required structure, or make ordering irrelevant |
| Effect or DOM mutation during render | Move it to an event or effect; see `react-hooks` |
| Server-only or non-serializable prop reaches a client component | Pass a plain DTO, move the fetch/interaction to the server, and remove the server-only import |
| Wrapper drops label, name or keyboard behavior | Restore the native control or forward the missing attributes; test by keyboard and with an accessibility checker |
| Raw user HTML rendered unsafely | Stop, sanitize with an allowlist at the boundary, and add an XSS regression test; do not approve the pattern |
| Public API broken without a path | Restore compatibility, deprecate the old prop, and add a migration test or codemod |
| Abstraction built for one consumer | Inline it until a second real consumer exists; do not add flags to justify it |

Report blocked work explicitly: unknown React major where ref conventions differ, unknown design-system contract, or a public API change without an owner-approved compatibility decision.

## Verification and completion criteria

Use the project's commands. Record exact commands and results, and distinguish passed, failed and not run.

```bash
pnpm exec tsc --noEmit
pnpm exec eslint .
pnpm test -- <component-test-pattern>
pnpm build
```

Add:

- behavior tests through the public API, not internal state;
- keyboard and focus tests for interactive components;
- controlled and uncontrolled tests (mount, update, edit, reset, submit);
- a list reorder/insert/remove test when keys or identity changed;
- an SSR render or hydration smoke test when the component is server-rendered;
- a visual check at supported breakpoints and with reduced motion;
- a public-API diff and semver statement for a component-library change;
- an accessibility scan or manual keyboard pass for the changed interaction.

Complete when:

- the prop contract, ownership and mode (controlled/uncontrolled) are explicit;
- loading, empty, error, disabled and overflow states are covered where they exist;
- keys and component identity are stable for reorderable or stateful content;
- refs are exposed only where imperative behavior is genuinely needed;
- accessibility wiring preserves semantics, names, focus and keyboard behavior;
- server/client boundaries carry only serializable data;
- the relevant tests and build ran, and the compatibility impact is stated.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent in the installed set, apply this capability and record the gap.

- `react` — parent entry point when the task expands into state, rendering or testing.
- `react-hooks` — effect, ref and custom-hook mechanics used inside the component.
- `react-state` — when the component's state should be lifted, shared or moved to a store.
- `react-rendering` — Suspense, transitions, hydration and server/client constraints that shape the boundary.
- `react-testing` — behavior, async and accessibility tests for the contract.
- `react-performance` — only when a measured render or bundle problem exists.
- `frontend-components`, `frontend-forms`, `frontend-feedback`, `frontend-accessibility` — generic component, form, state and accessibility method.
- `typescript` — discriminated unions, generics and ref typing for non-trivial props.
- `state-management` (planned) — only when the component API exposes or consumes shared application state.

## External recommendations

None for this capability. The React family records an optional `vercel-react` recommendation; do not load or bundle it for a component task unless the user explicitly opts in, its license is checked and its version matches the project. First-party fallback: this capability, `react.dev` and the project's existing component conventions.

## Sources

- React documentation, "Passing Props to a Component", "Keeping Components Pure", "Rendering Lists", "Sharing State Between Components" and "Manipulating the DOM with Refs". Accessed 2026-12-07.
- React reference, `useState`, `useId`, `forwardRef`, `useImperativeHandle` and `useActionState`. Accessed 2026-12-07.
- React blog, "React 19" (2024-12-05) and "React 19 Upgrade Guide" (2024-04-25): ref as a prop, ref cleanup, removed `propTypes`/function `defaultProps` and legacy context. Accessed 2026-12-07.
- React blog, "React 19.3" (2026-09-09): Fragment refs and RSC context rendering. Accessed 2026-12-07.
- React documentation, "React DOM Components" and form documentation. Accessed 2026-12-07.
- The installed React, `@types/react` and design-system versions are authoritative for the project.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Writing a prop contract, choosing a composition pattern, resolving controlled/uncontrolled ownership, keys/identity or ref conventions |
| [Failure modes](references/failure-modes.md) | A component loses state, diverges from its prop, leaks a boundary, breaks accessibility or needs a public-API recovery |
| [Sources](references/sources.md) | Checking which React page or release note supports a component, ref, form or key claim |
