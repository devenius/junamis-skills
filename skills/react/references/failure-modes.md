# React family failure modes

## When to load this reference

Load when a React change crosses concerns and the symptom does not identify the cause: wrong paradigm, boundary leak, hydration mismatch, duplicated state, effect abuse, accessibility regression, premature optimization or over-composition.

## Wrong paradigm

| Symptom | Likely cause | Recovery |
|---|---|---|
| Advice assumes Server Actions, `use`, streaming or `browser()` in an SPA | The rendering model was assumed from current documentation | Re-read entry points, directives and framework config; restate the model before editing |
| A component fetches in an effect although the framework provides loaders | The framework's data mechanism was bypassed | Move the read to the framework loader or server cache; keep the effect only for a genuine external system |
| A "client component" imports server-only code | The server/client boundary was not mapped | Move the import to a server module, pass a serializable DTO, and add a build or test check |
| Memoization is added to an app whose compiler is already enabled | Compiler discovery was skipped | Check the compiler configuration; keep existing memoization only where identity is required |

## Boundary leaks

- **Non-serializable props.** Functions other than Server Functions, non-plain class instances, null-prototype objects and non-global symbols cannot cross a server/client boundary. React's RSC serialization accepts primitives, arrays, plain objects, `Date`, `Map`, `Set`, typed arrays and Promises where the installed framework enables it; verify the version rather than assuming. Pass the narrowest plain DTO, ids or serialized strings.
- **Internal fields in DTOs.** A server component that selects `*` and passes the row to the client leaks fields even if the UI hides them. Select the public shape at the server boundary.
- **Hidden UI as authorization.** A client component that hides a delete button does not prevent the mutation. Enforce authorization in the server action, route handler or data layer and test a forbidden request.
- **Browser-only module at import time.** Importing a module that touches `window` in a server-rendered path fails before any effect runs. Isolate it behind a client boundary or a dynamic import.
- **Secrets in client props.** Environment variables without the framework's public prefix, tokens and internal URLs must not be passed into client components or serialized into HTML.

## Hydration mismatch

| Symptom | Cause | Recovery |
|---|---|---|
| Text differs between server HTML and first client render | `Date`, `Math.random()`, locale/timezone or a browser API used during render | Generate on the server, pass a stable value, or render the browser-only value after hydration |
| Markup is invalid or changes structure | Invalid nesting, conditional wrappers, or reading `window` during render | Fix the structure; keep the first render deterministic |
| A component renders only on the client | Browser-only data is required for meaningful UI | Use the version-appropriate client-only boundary and a Suspense fallback; do not silently swap markup |
| Hydration warning is suppressed | The mismatch was treated as noise | Remove the suppression, find the divergent value, and add a smoke test |

React 19.3 `browser()` from `react-dom` can opt a component out of server rendering with `use(browser())`, suspending on the server but not on the client. It is not a general replacement for deterministic rendering and requires 19.3.

## Duplicated state

| Pattern | Why it fails | Recovery |
|---|---|---|
| Prop copied into `useState` | Later prop updates are ignored; the component diverges | Derive during render, or make the component explicitly uncontrolled |
| Derived value stored in state | Two sources of truth; effects synchronize them and add renders | Compute from the source during render |
| URL and store both own a filter | Back/forward, reload and deep links disagree | Choose one owner; URL for shareable navigation state, store for session state |
| Parent and child both own the selected row | Reset and stale-selection bugs | Lift to the nearest common owner |
| Server data copied into a client store | Cache invalidation and refetch diverge | Use the server cache or a server-state library as the owner |

## Effect abuse

- **Effect for derived data.** Compute in render. An effect adds a render and creates a second source of truth.
- **Effect for a user event.** Put the logic in the event handler. An effect cannot tell which interaction caused the change.
- **Missing cleanup.** Every subscription, timer, observer and request needs removal, clear or abort. Test unmount while work is active.
- **Suppressed dependency lint.** A suppression hides the ownership problem. Fix the dependency or move the value.
- **StrictMode suppression.** Development double-invocation is a correctness test. Make setup idempotent and cleanup symmetric instead of removing StrictMode.
- **Race condition.** An older response overwrites a newer one when requests are not keyed to their input. Abort or ignore stale results and test out-of-order resolution.

## Accessibility regressions

- Replacing a native control with a `div` loses role, keyboard behavior and form participation.
- Wrapping an input may drop its label association, `name`, `autoComplete` or error description.
- Icon-only buttons without an accessible name are unusable to screen-reader users.
- `aria-hidden="true"` on a focusable element creates a focus trap for assistive technology.
- Overlays that do not move focus in, contain it where required, restore it on close, or close on Escape break keyboard users.
- A route change that does not announce or move focus leaves screen-reader users on the previous page.
- Animation that ignores reduced-motion preferences causes discomfort and can hide content.

Use `frontend-accessibility` for the full method. This family only ensures React wiring does not defeat it.

## Premature optimization

- Adding `memo`, `useMemo` or `useCallback` before a profile exists can add complexity without improving the user experience.
- Virtualizing a small list adds accessibility and measurement cost. Measure list size and interaction cost first.
- The React Compiler performs automatic memoization, but it does not fix a network waterfall, an oversized bundle or state placed too high.
- A benchmark or profile must come from the project or a reproducible scenario. Never invent numbers or claim a pass that was not run.

## Over-composition

Loading all six React children plus the whole frontend, state and testing catalogs creates contradictory guidance and obscures the decision. Return to the family selection table, name the concern behind each loaded skill, and drop the rest. A narrow component or hook task should not carry rendering, performance and testing guidance it does not need.

## Stop conditions and reporting

Report `blocked` when:

- the React major or rendering model cannot be established;
- the reproduction requires production-only data, credentials or a shared environment that is unavailable;
- authorization context is missing for a security-sensitive change;
- a public API or dependency decision needs an owner approval;
- a third-party hook or component cannot be inspected and its behavior is the cause.

State what was tried, the exact missing evidence, the smallest decision needed, and what remains unverified. Do not present a conditional recommendation as a verified result.

## Sources

- React documentation, "React Reference", "Rules of React" and "Hydration" guidance, accessed 2026-12-07.
- React blog, "React 19 Upgrade Guide" (2024-04-25), "React 19.2" (2025-10-01) and "React 19.3" (2026-09-09), accessed 2026-12-07.
- Repository composition rules, including server/client and authorization boundaries, read 2026-12-07.
