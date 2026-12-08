---
name: solidjs
description: "Use for broad or mixed SolidJS work that spans more than one concern: planning a feature across reactivity, components, async data, rendering and tests; reviewing a Solid feature end to end; defining an ownership and disposal model; or deciding which Solid capability applies. Acts as the SolidJS family entry point, discovers the installed solid-js line, renderer package, SolidStart versus Vite setup and rendering mode first, then selects the smallest useful set of children instead of loading both."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: solidjs
  category: web-frontend
  kind: framework
---

# SolidJS

## Purpose and activation

Plan and review Solid work at the level where the reactive graph, component contract, async boundaries, rendering mode and verification meet. Solid's model is not React's: a component function runs once, JSX expressions and computations track their own dependencies, and updates go straight to the DOM nodes that read them. The family exists to stop a feature from being patched with effects and copied state when the real problem is an untracked read, a wrong owner or a boundary in the wrong place.

The outcome is a scoped Solid design or change with a recorded version and rendering model, an ownership map, the minimum set of Solid capabilities, one vertical slice including loading/empty/error/unauthorized paths, and verification that matches the project's toolchain.

Activate when:

- the request names SolidJS but not a specific concern ("build the settings area", "our Solid app is hard to change");
- several concerns interact (signals, component API, async data, SSR, tests);
- you must decide between a SolidStart app and a Vite SPA, or between CSR, SSR, streaming and hydration;
- you are reviewing an existing Solid feature before release;
- the same symptom could belong to reactivity, component wiring, data loading or rendering.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a narrow bug.

## When not to use

- A signal, memo, effect, store, resource or ownership question is the subject: use `solidjs-reactivity`.
- Props, children, control flow, context, boundaries or component composition is the subject: use `solidjs-components`.
- Generic layout, navigation, forms, feedback or design-system method belongs to `frontend` and `frontend-*`.
- Vendor-neutral client or server state policy belongs to `state-management` and its children; the Solid family owns only the Solid integration.
- Test strategy, fixtures, mocking policy or CI belongs to `testing`; there is no Solid testing child yet, so use `testing` plus the project's own tooling.
- Plain TypeScript typing mechanics belong to `typescript`.
- Routing, data loading, SSR and adapters owned by SolidStart belong to a SolidStart skill when one is available; this family covers only the discovery boundary.
- A measured performance problem belongs to `performance` once a profile or budget exists.

## Project discovery

Establish these before giving version-specific advice. Record the evidence, not a memory of "current Solid".

| Area | Evidence to collect |
|---|---|
| Core version | `node -p "require('solid-js/package.json').version"` and the resolved entry in the lockfile. Distinguish the 1.x line from the 2.x line; they differ in packages, effects, stores, boundaries and async data. |
| Renderer package | 1.x imports DOM rendering from `solid-js/web`; 2.x uses `@solidjs/web` and `jsxImportSource: "@solidjs/web"`. Read `tsconfig` and the Vite plugin config. |
| Framework owner | Whether `@solidjs/start` (SolidStart) is installed and its version, or a plain Vite SPA. Note that SolidStart 2.x peers on `solid-js` 1.9.x, so a project can run the newest core line or the framework line, not necessarily both. |
| Router and data | `@solidjs/router`, TanStack Router, or SolidStart file routes; where `load`, server functions, queries and mutations live. |
| Rendering mode | CSR, SSR, streaming, hydration or static. Look for a server entry, `renderToStream`/`renderToString`, hydration calls and adapter configuration. |
| Reactivity shape | Signals versus `createStore`, where context providers live, whether resources or async memos are used, and whether any state is module-level. |
| UI system | Component library, styling approach, tokens, icon and form primitives. Do not introduce a second library. |
| Toolchain | TypeScript, package manager, Vite version, test runner, accessibility tooling and the exact CI commands. |
| Conventions | File layout, naming, import boundaries, generated route types, lint rules and two or three comparable features. |
| Acceptance | The observable outcome and the evidence that proves it: a recorded interaction, a passing test, a production build, an SSR/hydration smoke check. |

Version snapshot at authoring time (checked 2026-12-08): `solid-js` latest is 2.0.5, `@solidjs/start` latest is 2.2.4, Vite latest is 8.4.2 and Vitest latest is 5.1.2 according to the npm registry. Treat these as anchors only; the project's lockfile is authoritative. If the core line or rendering mode cannot be established, stop before recommending APIs and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user, and how it will be observed.
2. **Discover the stack.** Complete the table above. Capture a baseline check result on the unmodified tree.
3. **Classify the work.** Greenfield feature, change, review, reactivity bug, SSR issue or incident. Name the single outcome that defines done.
4. **Map reactivity and ownership.** For each value decide signal, memo, store, context, async source, URL state or server data. Identify the owner or root that disposes it.
5. **Select minimally.** Use the child table. Record why each selected child is needed and why each rejected one is not.
6. **Plan one vertical slice.** Include loading, empty, error and unauthorized states, disposal, and SSR/hydration behavior where relevant.
7. **Decide under version constraints.** Prefer existing project patterns. When recommending another version's primitive, state the minimum version, migration cost and fallback.
8. **Implement or review, then verify.** Keep the change scoped. Run type check, lint, tests, production build and one task-specific check. Report evidence, unverified assumptions and residual risk.

### Child selection

Both children are independently selectable. Never require both.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `solidjs-reactivity` | Signals, memos, effects, stores, async sources, batching, ownership or disposal shape the task. | The problem is JSX structure, props, context or boundaries. | `solidjs-components` |
| `solidjs-components` | Props, children, control flow, context, async boundaries, error boundaries or SSR component boundaries shape the task. | The problem is why a computation does or does not run. | `solidjs-reactivity` |

### Cross-domain composition

- `frontend` / `frontend-*` for layout, navigation, forms, feedback, accessibility method or design-system governance.
- `typescript` for non-trivial JSX, prop, store or resource typing.
- `state-management` when the question is vendor-neutral store or server-state policy; the Solid children own integration.
- `testing` for strategy, fixtures, mocking policy, harness selection or CI.
- `frontend-accessibility` for the accessibility standard; the Solid child owns only Solid wiring.
- `performance` only when a budget or measurement is involved.

A narrow task loads one child and at most one adjacent skill. Loading both children plus the whole frontend, state and testing catalogs produces contradictory advice and hides the decision.

## Correctness, security and operations

- **Version before advice.** The 1.x and 2.x lines differ in package layout, effect shape, store setters, boundaries and async data. Quote the installed version before naming an API.
- **Render model is a correctness property.** A component body runs once. Reactive reads must sit in JSX, a memo compute, or an effect compute (2.x) or effect callback (1.x); a read in the body is a snapshot.
- **Server is a trust boundary.** Client-side hiding is not authorization. Enforce authorization in server functions, route handlers or the data layer, and never put per-request user state in module scope.
- **Per-request isolation.** On the server, module-level signals and stores are shared by every request. Create state inside a component, context provider or request-owned root.
- **One source of truth.** Do not copy props into signals, store derived values, or keep both URL and store copies of the same filter. Derive by default.
- **Effects synchronize; they do not compute.** Use an event handler for user actions, a function or memo for derived values, and an effect only for an external system with symmetric cleanup.
- **Hydration must match.** Browser-only values, time, randomness and unstable ids need a deliberate strategy, not a suppressed warning.
- **Accessibility survives Solid.** Preserve native semantics, labels, names, focus order and keyboard behavior; control-flow rendering must not silently drop focus.
- **Measure before optimizing.** Fine-grained updates reduce render cost but do not remove network waterfalls, oversized stores or expensive memos.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| React assumptions (expecting a component to re-run, destructured props, dependency arrays) | Re-read the run-once model; keep `props` whole and move the read into JSX or a computation |
| Broken tracking (read outside a scope, value passed instead of getter, accidental `untrack`) | Trace which computation should own the read and move it there; remove the `untrack` unless the snapshot is intentional |
| Effect used for derivation | Replace it with a function or memo and delete the duplicate state |
| Ownership leak (effect or root created in an event handler or module scope, subscription never disposed) | Create it under a component or explicit root, return cleanup, and test disposal |
| Store mutation confusion (writing the proxy directly, rebuilding rows) | Write through the setter; 1.x uses path setters or `produce`, 2.x uses a draft |
| Control-flow misuse (`.map()` instead of `For`, wrong keying, lost focus) | Choose keyed versus positional deliberately and keep item identity stable |
| Async state ignored (no loading, error, empty, latest or refetch handling) | Model the states before coding; in 2.x use `Loading`/`Errored` and `isPending` |
| SSR leakage (module-level mutable state, browser globals during render, hydration mismatch) | Move state per request, guard browser code, and stabilize markup |
| Over-composition (both children plus whole catalogs) | Return to the selection table and justify each loaded skill by a concrete concern |
| Blocked by unknown version, rendering mode, SolidStart ownership or authorization context | Report `blocked`, state the missing evidence and the smallest decision needed; do not present a conditional guess as verified |

## Verification and completion criteria

Run the project's own commands, not substitutes. Record exact commands and distinguish **passed**, **failed** and **not run**.

```bash
pnpm exec tsc --noEmit        # or the project's type-check command
pnpm exec eslint .            # or the project's lint command
pnpm test                     # or the project's test runner
pnpm build                    # production build
```

Add the task-specific check: a component test for the interaction, a reactivity test that changes the source and asserts the result, a disposal test, an SSR/hydration smoke check, an accessibility scan, or a bundle check when size is in scope.

Complete when:

- the `solid-js` line, renderer package, framework owner and rendering model are recorded with evidence;
- the reactivity/ownership map and touched boundaries are explicit;
- selected and deliberately rejected children are justified;
- loading, empty, error, unauthorized and success paths are covered where they exist;
- accessibility and security implications are addressed, not deferred silently;
- the relevant checks ran and their results are reported;
- unverified assumptions and residual risk are listed with a next check.

## Related first-party skills

Load on demand; none is mandatory.

- `solidjs-reactivity`, `solidjs-components` — the children. Select with the table above.
- `frontend` and `frontend-*` (including `frontend-accessibility`, `frontend-components`, `frontend-feedback`) — shared UI method.
- `typescript` — JSX, prop, store and resource typing.
- `state-management` — vendor-neutral state ownership and server-state policy.
- `testing` — test strategy, fixtures, mocking and CI; pair with the project's Solid tooling.
- `performance` — budgets and measurement method when a Solid cost is measured.
- `software-engineering` — scoped-change, review and reporting discipline around the decision.

A SolidStart skill is not yet available; when the task is SolidStart routing, data, SSR or adapters, record the gap and keep the work at the discovery boundary.

## External recommendations

None. `catalog/external-skills.yaml` contains no SolidJS recommendation, so use the official Solid documentation and the project's conventions. Never install, copy or bundle external skill content.

## Sources

- Solid documentation, "Overview" (Solid 2.0), https://docs.solidjs.com/ — accessed 2026-12-08.
- Solid documentation, "Reactivity", "Components and JSX", "Stores", "Async reactivity" and "Boundaries" (Solid 2.0) — accessed 2026-12-08.
- Solid documentation, "From Solid 1.x" migration guide, https://docs.solidjs.com/migration/from-solid-1 — accessed 2026-12-08.
- Solid 1.x documentation, https://v1.solidjs.com/ — accessed 2026-12-08.
- `solidjs/solid` releases, solid-js@2.0.5 published 2026-12-06, https://github.com/solidjs/solid/releases.
- npm registry metadata, https://registry.npmjs.org/solid-js/latest (2.0.5), https://registry.npmjs.org/@solidjs%2Fstart/latest (2.2.4), https://registry.npmjs.org/vite/latest (8.4.2), https://registry.npmjs.org/vitest/latest (5.1.2) — checked 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Running stack discovery, building the ownership map, selecting children or planning a vertical slice |
| [Failure modes](references/failure-modes.md) | A tracking, ownership, store, control-flow, async or SSR failure needs a cause and recovery path |
| [Sources](references/sources.md) | Verifying which Solid page, migration note or version supports a claim, or recording dated evidence |
