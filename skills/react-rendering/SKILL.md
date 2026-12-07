---
name: react-rendering
description: "Use when a React rendering boundary is the problem: server HTML differs from the first client render, hydration warns, a slow panel blocks the page, fallbacks or streaming need design, typing freezes a large list, renders are impure, or Server Component and error boundaries need placement. Owns the rendering model and the user-visible behavior of waiting, hydrating and interrupting a render; measured optimization, effect lifecycle and framework caching belong elsewhere."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react
  category: web-frontend
  kind: capability
---

# React rendering

## Purpose and activation

Own React's rendering model: what renders on the server, what renders in the browser, when a render may pause or restart, which boundary catches the wait or the failure, and what the user sees in the meantime. This capability exists because hydration, Suspense, transitions and Server Components fail at seams that no single component owns.

The outcome is a named rendering mode, a boundary map (server/client, Suspense, error), a deterministic first render, deliberately designed waiting states, and evidence from the project's real production build.

Activate when:

- server-rendered HTML differs from the first client render, or the console reports a hydration mismatch;
- a slow data source or code split blocks a region, and the page should stream or reveal progressively;
- typing or filtering freezes the input because the result list is expensive;
- you must decide which components can be Server Components and where `"use client"` starts;
- a render produces different output on repeated calls, or only misbehaves under StrictMode;
- an error currently blanks a route or widget and needs a boundary and recovery path;
- a route's rendering strategy (client, server, static, streaming) is being chosen.

The task resolves to this capability when the question is **where a render happens, when it may be interrupted, or what the user sees while it waits**. It does not resolve here when the question is simply how often a component renders or how an effect behaves.

## When not to use

- Effect dependencies, cleanup, subscriptions, timers or custom hooks: use `react-hooks`.
- A measured re-render, bundle or waterfall problem: use `react-performance` after a baseline.
- Prop contracts, composition, controlled inputs or a public component's identity: use `react-components`.
- State ownership, reducers, context splitting or external-store design: use `react-state`; return here for concurrent-read consistency.
- Test harness, async assertions or mocking policy: use `react-testing`.
- Route caching, ISR, cache tags, route-level code splitting or deployment streaming conventions: use the detected framework skill (`nextjs`, `nextjs-rendering`, `nextjs-caching`; all planned).
- Generic focus, ARIA, form or loading-state method: use `frontend-accessibility`, `frontend-forms` or `frontend-feedback`.
- Authorization policy, CSP design or browser security review beyond the render boundary: use `security`.
- React Native rendering: out of scope for this family.

Do not load this skill for every React task. A plain client-only SPA with no hydration, boundary or urgency question needs one narrower capability.

## Project discovery

Record evidence, not a memory of "current React". The installed package and entry points decide which APIs are real.

| Area | Evidence to collect |
|---|---|
| React versions | `node -p "require('react/package.json').version"`, the same for `react-dom`, the lockfile and `pnpm why react react-dom`. Note canary, RC, vendor-pinned or duplicate copies. |
| Rendering mode | `createRoot` versus `hydrateRoot`; `renderToPipeableStream`, `renderToReadableStream`, `renderToString` or static export; `"use client"` / `"use server"` directives; a `react-server` condition. |
| Framework owner | Meta-framework and major version, and who owns routing, data loading, caching, streaming and hydration. Do not restate its conventions here. |
| Data and Suspense | Whether data is read with `use` from a cached Promise, a loader, a server cache or an effect; whether `lazy` is used; whether fallbacks actually activate. |
| Server/client boundary | The `"use client"` module graph, server-only imports, the DTO shape passed to client components and whether every prop is serializable. |
| Compiler and StrictMode | React Compiler configuration and target; whether the app and tests run under `<StrictMode>`. Never disable StrictMode to hide a rendering symptom. |
| Existing boundaries | Suspense boundaries, error boundaries, route error files and root error callbacks (`onCaughtError`, `onUncaughtError`, `onRecoverableError`). |
| Evidence and acceptance | The exact server HTML, first client render, console warning and interaction; the build, test and preview commands; whether production mode, slow network and no-JavaScript checks are possible. |

If the React major, rendering mode or framework owner is unknown where the fix differs, stop before naming APIs and report the missing evidence. React 17 has no `hydrateRoot`, no transitions and no streaming Suspense; React 18 introduced them; RSC requires a later major and framework support, and `use(browser())` requires React 19.3.

## Workflow

1. **Discover and classify.** Complete the table above. Name the rendering mode and the nearest boundary that owns the symptom. Confirm whether the problem reproduces in the production build, not only in development.
2. **Reproduce precisely.** Capture the server HTML, the first client render, the console error and the interaction or data shape that triggers it. Separate a correctness bug (wrong markup, wrong value) from a waiting bug (blank or blocked region) and a responsiveness bug (input jank). Each has a different fix.
3. **Locate the boundary.** Identify the nearest server/client, Suspense, error and route boundaries. Decide whether the fix belongs inside a component, at a boundary, in the data layer or in the framework. Do not patch a boundary symptom inside a leaf component.
4. **Fix purity and determinism first.** Remove browser-only reads, time, randomness, locale drift, mutation and invalid nesting before adding Suspense or transitions. Make the first client render reproduce the server output from the same inputs.
5. **Place boundaries deliberately.** Map each boundary to a meaningful waiting or failure domain. Design fallback dimensions and semantics to match the final content so the reveal does not shift layout or lose focus. Keep the shell minimal but complete; do not wrap the whole page or every row.
6. **Choose urgency.** Keep typing, scrolling, focus and navigation urgent. Mark expensive derived rendering as non-urgent with a transition or deferred value, and expose an honest pending state. Do not use a transition to hide latency that should be fixed.
7. **Respect the server/client boundary.** Put `"use client"` at interactive leaves, not at the root. Pass plain serializable data, keep server-only modules on the server, and enforce authorization at the data and mutation boundary.
8. **Verify and report.** Run the server render plus hydration path, assert no hydration warning, exercise slow, empty and error states, check the production build and the promised no-JavaScript behavior. Report the rendering model, the boundary change, evidence and remaining unsupported cases.

### Rendering decision table

| Symptom | First move | Avoid |
|---|---|---|
| Text or attributes differ after hydration | Compare server and client inputs: timezone, locale, `Date`, `Math.random`, `window` reads, auth or feature flags | Adding `suppressHydrationWarning` before finding the divergent value |
| A data-heavy region delays the whole page | Put a Suspense boundary around that region and stream the shell first | A root-level boundary that replaces the entire layout with a spinner |
| Typing lags while results render | Keep input state synchronous; defer the result list with `useDeferredValue` or separate urgent and transition state | Wrapping the controlled input's own state update in `startTransition` |
| A render error blanks the page | Put an error boundary around the failure domain and log the error | Catching render errors with `try`/`catch` inside the component |
| Output changes between two renders of the same props | Remove mutation, module state and external reads from render | Treating StrictMode's double render as the root cause |
| A client widget needs server data | Fetch on the server, pass a narrow DTO, keep the interactive leaf client-only | Importing a server-only module into the client graph |
| A transition leaves a spinner forever | Inspect the promise cache, the suspended subtree and the pending scope | Adding more boundaries until the symptom disappears |
| An external store looks inconsistent mid-transition | Read it through `useSyncExternalStore` with a stable snapshot | Suspending on a value derived from the store |

## Correctness, accessibility, performance and security

**Render purity.** A component must return the same output for the same props, state and context. Do not mutate props, state or context; do not read `window`, `document`, `localStorage`, `Date.now()`, `Math.random()` or the ambient timezone during render; do not write module-level state. StrictMode calls components twice in development to expose exactly these bugs. React may also interrupt and restart a render, so a side effect during render can run twice or never commit. The React Compiler does not make impure render safe.

**Identity and keys.** Use a stable domain id for list keys. A changed key remounts the subtree and resets its state; that is useful for an intentional reset and destructive when accidental. Index keys break reorder, insertion and removal for stateful rows. Do not define component types inside render. Distinguish a key-driven remount from a parent re-render before blaming rendering cost.

**Hydration.** The first client render must match the server output. `hydrateRoot` expects identical content and treats mismatches as bugs; React may recover from some of them, but event handlers can end up attached to the wrong elements. Check extra whitespace in the root, `typeof window` checks, browser-only APIs, invalid HTML nesting and different server/client data. `suppressHydrationWarning` is a one-level escape hatch for unavoidable values, not a fix. React 19.3's `use(browser())` can opt a component out of server rendering inside a Suspense boundary; it does not excuse nondeterministic rendering elsewhere.

**Suspense.** A boundary activates for `lazy`, a Promise read with `use`, streamed Server Component output, a blocking stylesheet, and a large streamed boundary. It does **not** see data fetched in an effect or event handler. Promises passed to `use` must be cached so the same instance survives re-renders. Group content that should appear together; nest boundaries where a later region may arrive separately. React batches server-rendered reveals for a short window (at most once every 300ms in current documentation), so do not treat reveal timing as a precise delay budget.

**Transitions and concurrent rendering.** `startTransition` marks updates as non-urgent and keeps the current UI interactive while the new tree renders. It cannot control a text input: the input's own state update must stay urgent, while the expensive result update can be deferred. State updates after an `await` inside `startTransition` need another `startTransition` to remain transitions. A transition waits only long enough to avoid hiding already revealed content; it does not wait for every nested boundary. `useDeferredValue` renders the old value first and then retries in an interruptible background render; it does not reduce total work, prevent network requests or make the deferred component faster.

**External stores and tearing.** Concurrent rendering can interleave a render with a store mutation. Read external mutable sources through `useSyncExternalStore`, return a cached immutable snapshot, and provide `getServerSnapshot` for SSR and hydration. Store mutations cannot be marked as transitions; React may restart a transition as a blocking update to keep the screen consistent. Do not suspend a render based on a store value.

**Error boundaries.** Error boundaries catch errors thrown during rendering, in lifecycle methods and in constructors of their children. They do not catch event-handler errors, asynchronous callbacks, server-side rendering errors, or errors thrown in the boundary itself; errors thrown inside a transition function are the documented exception. Place boundaries around route or widget failure domains, show a recoverable fallback, and log through `componentDidCatch` or the root error callbacks. A boundary that silently swallows an error is an observability gap.

**Accessibility.** A fallback must preserve the final layout's semantics, approximate dimensions and reading order. Mark decorative skeleton shapes `aria-hidden`; never put fake interactive controls in a fallback. Announce meaningful loading without stealing focus, and avoid moving focus into content that is about to be replaced. Preserve focus and scroll position across a reveal or transition. Route changes should move focus and announce the new view. Respect reduced-motion preferences; a Suspense reveal should not reorder content for assistive technology.

**Performance.** Boundary granularity is a user-experience decision: too few boundaries stream nothing, too many cause flicker and fragmented announcements. The shell should be minimal but complete; the buy button and primary navigation must not wait on a recommendations query. Reserve space in fallbacks to avoid layout shift. Streaming changes when HTML arrives, not the total server work. Transitions and deferred values change priority, not cost; send measured cost problems to `react-performance`.

**Security.** The server is the trust boundary. Hiding a delete button in a client component is not authorization; enforce the permission in the data layer or mutation and test a forbidden request. Return a DTO that omits internal fields. Server-to-client props must be serializable: functions other than Server Functions, class instances, null-prototype objects and non-global symbols are rejected; current RSC documentation accepts primitives, arrays, plain objects, `Date`, `Map`, `Set`, typed arrays, Promises and JSX. Never pass secrets, tokens or internal URLs into client props or serialized HTML. For an untrusted iframe URL, allowlist the scheme and origin, use the least-privilege `sandbox`, set `referrerpolicy` and a CSP `frame-src`, and keep cross-origin DOM access out of the design. Use `postMessage` with an exact target origin and validate `event.origin` and `event.source`; never disable the same-origin policy or grant `allow-same-origin` with `allow-scripts` to untrusted content.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Hydration mismatch | Find the divergent input (time, locale, randomness, browser API, auth, feature flag, invalid nesting); make the first render deterministic or render the browser-only value after hydration inside an explicit boundary; add a regression test. |
| Hydration warning suppressed | Remove the suppression, reproduce the mismatch and fix the source; keep `suppressHydrationWarning` only for a proven unavoidable value. |
| Boundary overload | A root boundary hides the shell and a per-row boundary flickers. Re-map boundaries to user-visible waiting domains and keep the shell complete. |
| Fallback layout shift | Match skeleton dimensions, typography and spacing to the final content; reserve media space; verify with a slow network and scroll position. |
| Transition-wrapped input | Keep the input's value update urgent; defer only the expensive result tree. A controlled input inside a transition will lag the cursor. |
| Transition as a latency mask | Profile the real cost, fix the data or render path, and use transitions only to keep urgent interaction responsive. |
| Impure render | Move mutation, subscriptions and external reads to events or effects; pass values as props; reproduce under StrictMode and a restarting render. |
| Unstable key | Use a domain id; reserve key changes for deliberate resets; test reorder, insert and remove with row-local state. |
| RSC boundary leak | Keep server-only imports on the server, expose a plain DTO, pass Server Functions rather than arbitrary functions, and check the build for client-bundle leakage. |
| Hidden UI treated as authorization | Move the check to the data and mutation boundary, narrow the DTO, and add negative tests for forbidden reads and writes. |
| Error-boundary gap | Add a boundary at the failure domain, provide retry or navigation recovery, log with context, and test the event-handler path separately. |
| External-store tearing | Adopt `useSyncExternalStore` with a cached snapshot and server snapshot; do not mark store mutations as transitions. |
| Server/client divergence | Compare environment variables, flags, auth state and data versions; align them or make the difference an explicit client-only boundary. |
| Framework duplication | Move route caching, streaming and deployment conventions to the framework skill; keep only the React primitive here. |
| Blocked or unverifiable | Report the missing rendering mode, production reproduction, framework ownership or data access; state the smallest decision needed instead of guessing. |

## Verification and completion criteria

Use the project's commands. Record exact commands and distinguish **passed**, **failed** and **not run**.

```bash
pnpm exec tsc --noEmit
pnpm exec eslint .
pnpm test -- <rendering-or-ssr-test-pattern>
pnpm build
pnpm start          # or the project's production preview command
```

Add task-specific evidence:

- a server-render plus hydration smoke test that asserts no hydration warning in the console;
- a fixed-clock, fixed-timezone or fixed-locale test for the value that diverged;
- slow-data, empty, error and retry paths around each new boundary;
- a fallback dimension or screenshot check at the supported breakpoints, including reduced motion;
- a transition check proving the input updates before the deferred result and that pending state clears;
- a no-JavaScript check where the product promises server-rendered content, and a slow-network check for streaming order;
- an error-boundary test that distinguishes a render error from an event-handler error;
- a keyboard and focus pass across the reveal, including scroll retention.

Complete when:

- the React versions, rendering mode, framework owner and production reproduction are recorded with evidence;
- the server/client, Suspense and error boundary map is explicit, with each boundary tied to a user-visible wait or failure domain;
- render purity, keys and the first client render are deterministic and tested;
- transitions or deferred values keep urgent input responsive and expose an honest pending state;
- fallbacks preserve layout, focus, reading order and accessible names;
- RSC props are serializable, narrow and free of secrets, and authorization is enforced on the server;
- the relevant checks ran, and unverified assumptions and residual framework work are reported.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent, apply this capability's method and record the gap.

- `react` — family entry point when the task spans state, effects, components and rendering.
- `react-components` — component prop contracts, composition, controlled behavior and public identity.
- `react-hooks` — effects, subscriptions and cleanup that interact with hydration and streaming.
- `react-state` — state ownership and external-store design behind a tearing symptom.
- `react-performance` — profiling, memoization and bundle or waterfall work after correctness.
- `react-testing` — SSR, hydration, async and interaction test harness.
- `nextjs`, `nextjs-rendering`, `nextjs-caching` (planned) — framework-owned routing, streaming and cache semantics.
- `frontend-feedback`, `frontend-accessibility` — loading/error UX and accessible fallback design.
- `performance` — user-centric metrics and measurement method beyond React rendering.

## External recommendations

None for this capability. The React family records an optional `vercel-react` recommendation; do not load or bundle it for a rendering task unless the user explicitly opts in, its license is checked and its version matches the project. First-party fallback: this capability, its references and the official React documentation.

## Sources

- React documentation, "Keeping Components Pure" and "Preserving and Resetting State". Accessed 2026-12-07.
- React documentation, "`hydrateRoot`" and "`renderToPipeableStream`". Accessed 2026-12-07.
- React documentation, "`<Suspense>`", "`use`", "`useTransition`" and "`useDeferredValue`". Accessed 2026-12-07.
- React documentation, "Server Components" and "`'use client'`". Accessed 2026-12-07.
- React documentation, "`Component`" (error boundaries) and "`useSyncExternalStore`". Accessed 2026-12-07.
- React blog, "React 19.2" (2025-10-01): Suspense reveal batching for SSR. Accessed 2026-12-07.
- React blog, "React 19.3" (2026-09-09): `browser()`, Trusted Types pass-through and RSC context rendering. Accessed 2026-12-07.
- The project's installed `react` and `react-dom` versions and its framework configuration are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Discovering the rendering mode, building a hydration checklist or boundary map, choosing transitions or deferred values, or defining RSC rules |
| [Failure modes](references/failure-modes.md) | A mismatch, boundary mistake, impure render, streaming/layout regression, RSC leak or iframe security question needs a cause and recovery path |
| [Sources](references/sources.md) | Checking which React page, release note or version gate supports a rendering claim, or recording dated evidence |
