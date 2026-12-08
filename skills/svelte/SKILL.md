---
name: svelte
description: "Use for broad or mixed Svelte work that spans more than one concern: planning a Svelte feature across components, reactivity, rendering and tests; choosing between runes and legacy syntax; reviewing a Svelte feature end to end; or deciding which Svelte capability applies. Acts as the Svelte family entry point, discovers the Svelte major, syntax generation and SvelteKit-versus-Vite rendering model first, then selects the smallest useful set of children instead of loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: svelte
  category: web-frontend
  kind: framework
---

# Svelte

## Purpose and activation

Plan and review Svelte work at the level where component contracts, reactivity model, rendering boundary and verification meet. The family exists to prevent the common failure where each concern is fixed locally and the result mixes runes with legacy syntax, duplicates state across stores and component state, leaks request data through module scope, and has no test that proves the user-visible outcome.

The outcome is a scoped Svelte design or change with a named syntax generation, an ownership map, the minimum set of Svelte capabilities, one vertical slice including loading/empty/error/unauthorized paths, and verification that matches the project's real toolchain.

Activate when:

- a request names Svelte but not a specific concern ("build the settings area", "our Svelte app is hard to change");
- several concerns interact (component API, stores or runes, SSR, tests);
- you must choose between Svelte 5 runes and legacy syntax, or between SvelteKit and a plain Vite SPA;
- you are reviewing an existing Svelte feature before release;
- the same symptom could belong to reactivity, component contracts, rendering or testing.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a narrow bug.

## When not to use

- Reactivity semantics, stores, effects, cleanup or runes-versus-legacy ordering are the subject: use `svelte-reactivity`.
- Prop contracts, snippets versus slots, events, bindings, context or composition are the subject: use `svelte-components`.
- Component tests, store tests, SvelteKit unit tests, SSR/hydration smoke tests or flake control are the subject: use `svelte-testing`.
- Routing, `load`, form actions, adapters, prerender/SSR configuration or deployment belong to `sveltekit` and its children (planned).
- Generic layout, navigation, forms, feedback, design-system or i18n method belongs to `frontend` and `frontend-*`.
- Vendor-neutral store or server-state policy belongs to `state-management`.
- Test strategy, fixtures, coverage gates and CI belong to `testing`.
- Non-trivial TypeScript mechanics belong to `typescript`.

## Project discovery

Establish these before giving version-specific advice. Record the evidence, not a memory of "current Svelte".

| Area | Evidence to collect |
|---|---|
| Svelte version | Read `svelte` in `package.json` and the resolved version in the lockfile (`pnpm why svelte` or equivalent). Note prereleases, duplicates or a vendored copy. |
| Syntax generation | Runes versus legacy versus mixed. A component is in runes mode when it uses `$state`, `$derived`, `$effect`, `$props`, `$bindable` or `$inspect`; `export let`, `$:` and slots indicate legacy. Check `svelte.config.js` compiler options and a few real components. |
| Framework | `@sveltejs/kit` present? Read `svelte.config.js`, the adapter, `src/routes/`, and `vite.config.*`. Plain Vite uses `@sveltejs/vite-plugin-svelte` without Kit. |
| Rendering | SSR, prerender, client-only or hybrid. Look for `ssr`/`csr`/`prerender` exports in `+page.js`/`+layout.js`, `browser` guards and adapter constraints. |
| State | Module stores, context, runes, URL state or server-loaded data. Identify the existing source of truth for filters, session and pagination. |
| UI system | Component library, styling approach, tokens, icon and form primitives. Do not introduce a second library. |
| Toolchain | TypeScript, package manager, Vite, `svelte-check`, test runner, accessibility tooling, Node version and the exact commands CI enforces. |
| Conventions | File layout, naming, import aliases, generated types, lint rules and the two or three nearest existing features. |
| Acceptance | The observable outcome and the evidence that proves it: a recorded interaction, a passing test, a build artifact, a hydration smoke check. |

If the Svelte major or syntax generation cannot be established, stop before recommending APIs. Report the missing evidence instead of guessing.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user, and how it will be observed.
2. **Discover the stack.** Complete the table above. Capture a baseline check result on the unmodified tree.
3. **Classify the work.** Greenfield feature, change to an existing feature, review, runes migration, SSR issue or incident. Name the single outcome that defines done.
4. **Map ownership and boundaries.** For each value choose component state, derived value, store, context, URL or server-loaded data. Mark SSR and hydration boundaries.
5. **Select minimally.** Use the child table below. For each child record why it is needed; for each adjacent child record why it is not.
6. **Plan one vertical slice.** Include loading, empty, error, unauthorized and success paths; decide whether the route renders on the server.
7. **Decide under version constraints.** Prefer the project's existing syntax generation. When recommending runes or a new Svelte API, state the minimum version, interop with legacy components and the fallback.
8. **Implement or review, then verify.** Keep scope tight; do not convert the whole app to runes as a side effect. Run project-native checks plus one task-specific scenario. Report evidence, unverified assumptions and residual risk.

### Child selection

All three children are independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `svelte-components` | Props, bindable values, snippets or slots, events or callback props, context, composition, transitions or actions shape the task. | The question is why a value updates or when an effect runs. | `svelte-reactivity` |
| `svelte-reactivity` | Runes versus legacy syntax, stores, derived-versus-effect, cleanup, lifecycle or SSR reactivity are central. | The real subject is the component's public API or its markup contract. | `svelte-components` |
| `svelte-testing` | Component, store, SvelteKit data or SSR/hydration tests, async timing or test harness design are central. | Existing tests already prove the change and no new level is needed. | Run the project's existing tests |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `frontend` / `frontend-*` for layout, navigation, forms, feedback, accessibility method or design-system governance.
- `typescript` for non-trivial prop, store or event typing; do not repeat language mechanics.
- `state-management` when the question is vendor-neutral store or server-state choice; Svelte children own the Svelte integration.
- `testing` for strategy, fixtures, mocking policy or CI; `svelte-testing` owns the Svelte harness.
- `frontend-accessibility` for the accessibility standard behind a Svelte widget.
- `performance` when a budget or measurement method is involved.
- `sveltekit` or its children (planned) when routing, `load`, form actions, adapters or deployment dominate.

A narrow component task loads one child and at most one adjacent skill. Loading the whole frontend, state and testing catalogs produces contradictory advice and hides the decision.

## Correctness, security and operations

- **Discover before advising.** Svelte 5 (runes, snippets, callback props, event attributes) and Svelte 4 (stores, `$:`, slots, `on:`, `createEventDispatcher`) are substantially different. Confirm the major and syntax generation before naming an API.
- **One reactivity generation per component.** Do not blend `export let` with `$props()`, or `$:` with `$derived`, in the same component without a deliberate boundary. Mixed projects are fine; mixed components are usually a mistake.
- **Server is a trust boundary.** Client-side hiding is not authorization. Enforce authorization at the server data and mutation boundary, return a DTO that omits internal fields, and never put request data in module-level mutable state.
- **One source of truth per value.** Do not copy props into state, store derived values, or keep both URL and store copies of the same filter. Derive from the owner.
- **Effects synchronize, they do not compute.** Use an event handler for user actions, `$derived` (or `$:`) for derived values, and an effect only for an external system. Every effect needs symmetric cleanup.
- **Hydration is a correctness property.** The first client render must match the server output. Browser-only values, time, randomness and unstable ids need a deliberate strategy.
- **Accessibility survives Svelte.** Preserve native semantics, labels, names, focus order and keyboard behavior. Do not silence compiler a11y warnings instead of fixing them.
- **Respect SvelteKit's ownership.** Do not re-implement `load`, form actions or adapter conventions inside a component; link to `sveltekit*`.

Version-dependent advice: runes, snippets, `$bindable`, event attributes, callback props, `mount`/`hydrate`, the deprecation of `<svelte:component>` and `createEventDispatcher`, and SvelteKit data APIs all depend on the installed major. Confirm the version before relying on any of them.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Runes/legacy conflation | Check the component's syntax generation; convert the whole component or keep it fully legacy; state the boundary |
| Reactivity misunderstanding (`$:` misses a mutation, `$effect` used for derivation) | Trace the dependency, move to `$derived`/`$:`, add a test that changes the source and observes the UI |
| Store misuse (global store for request data, leaked subscription) | Scope to context/per-request, use auto-subscription or explicit unsubscribe, add a teardown test |
| SSR leakage (`window` or mutable module state at import time) | Guard browser-only code, move state into a request-scoped module or `load`, add an SSR smoke test |
| Component contract drift (mixed event paradigms, silent snippet/slot change) | Pick one paradigm, version the public API, add a migration note and consumer test |
| SvelteKit duplication | Move routing/data/deployment details to `sveltekit*` and keep the component concern here |
| Accessibility warnings ignored | Fix semantics and keyboard behavior, verify with a keyboard pass and an automated check |
| Component-library mixing | Decide on one UI system or isolate the new one behind an adapter |
| Over-composition | Return to the selection table and justify each loaded skill by a concrete concern |
| Blocked by unknown version, missing reproduction, absent authorization context or production-only data | Report `blocked`, state the missing evidence and the smallest decision needed; do not present a conditional guess as verified |

## Verification and completion criteria

Run the project's own commands, not substitutes. Record exact commands and distinguish **passed**, **failed** and **not run**.

Typical evidence, adjusted to the discovered toolchain:

```bash
pnpm exec svelte-check --tsconfig ./tsconfig.json   # type + template + a11y diagnostics
pnpm exec eslint .                                  # or the project's lint command
pnpm test                                           # unit/component runner
pnpm build                                          # production build
```

Add the task-specific check: a component test for the interaction, an SSR or hydration smoke test, an accessibility scan of the changed view, or a bundle check when size is in scope. For a review, state the severity and the evidence behind each finding.

Complete when:

- the Svelte version, syntax generation and rendering model are recorded with evidence;
- the ownership map and touched SSR/hydration boundaries are explicit;
- selected children and deliberately rejected children are justified;
- loading, empty, error, unauthorized and success paths are covered where they exist;
- accessibility and security implications are addressed, not deferred silently;
- the relevant checks ran and their results are reported;
- unverified assumptions and residual risk are listed with a next check.

## Related first-party skills

Load on demand; none is mandatory. `frontend` and its capabilities are ready in this repository; if a named skill is absent in the installed set, use this family's method and record the gap.

- `svelte-components`, `svelte-reactivity`, `svelte-testing` — the three children. Select with the table above.
- `frontend` and `frontend-*` — layout, navigation, forms, feedback, accessibility, design-system method and internationalization. The Svelte family owns Svelte adaptations, not shared UI method.
- `typescript` — prop, store and event typing mechanics.
- `state-management` — vendor-neutral store and server-state selection.
- `testing` — test pyramid, fixtures, mocking policy and CI strategy.
- `frontend-accessibility` — the accessibility standard behind a Svelte widget.
- `performance` — budgets, measurement method and web performance beyond Svelte reactivity.
- `sveltekit`, `sveltekit-frontend`, `sveltekit-backend`, `sveltekit-rendering`, `sveltekit-deployment` (planned) — routing, `load`, form actions, SSR/prerender, adapters and deployment.
- `software-engineering` — scoped-change, review and reporting discipline around the Svelte decision.

## External recommendations

None for the Svelte family. `catalog/external-skills.yaml` lists no Svelte-specific external skill, and none should be invented. Use official Svelte documentation and the project's conventions. Any future external recommendation must be optional, disabled by default, license-checked and never bundled. First-party fallback: this family, its children and svelte.dev.

## Sources

- Svelte documentation: runes, legacy syntax, stores, component fundamentals, testing. https://svelte.dev/docs/svelte/overview (accessed 2026-12-08).
- Svelte releases: https://github.com/sveltejs/svelte/releases (accessed 2026-12-08).
- SvelteKit documentation, for the routing/SSR boundary only: https://svelte.dev/docs/kit/introduction (accessed 2026-12-08).
- Exact versions and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Running stack discovery, building the runes/legacy matrix, choosing children or planning a migration slice |
| [Failure modes](references/failure-modes.md) | A reactivity, store, SSR, contract or accessibility failure needs a cause and recovery path |
| [Sources](references/sources.md) | Verifying which Svelte page, release note or version supports a claim, or recording dated evidence |
