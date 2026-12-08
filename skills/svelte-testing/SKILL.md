---
name: svelte-testing
description: "Use when writing or repairing tests for Svelte code: component tests with @testing-library/svelte and Vitest, store and runes tests, context providers, async and fake-timer determinism, mocking at the network or SvelteKit boundary, SSR and hydration smoke tests, accessibility assertions, and flake control. Covers Svelte 5 runes/snippets and Svelte 3/4 legacy props/events without owning SvelteKit architecture or the repository test strategy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: svelte
  category: web-frontend
  kind: capability
---

# Svelte testing

## Purpose and activation

Own Svelte-specific verification: rendering components with Testing Library for Svelte, providing stores and context, asserting props/snippets/events, handling runes versus legacy timing, and smoke-testing SSR/hydration and SvelteKit load/action behavior as units. It covers the harness and the scenarios Svelte components need, not the repository's overall test strategy.

Activate when:

- writing component tests for a runes-mode form with async validation and a bindable value;
- replacing tests that reach into internals with user-behavior tests;
- providing context stores and framework mocks for a component;
- adding an SSR/hydration smoke test;
- diagnosing flaky Svelte tests caused by timing, stores or timers.

## When not to use

- Test pyramid, coverage gates, fixtures or CI belong to `testing` and `testing-*`.
- WCAG conformance and manual accessibility audit belong to `frontend-accessibility`.
- Reactivity design (why a value is stale) belongs to `svelte-reactivity`.
- SvelteKit routing, adapters or SSR architecture belong to the `sveltekit*` skills (planned); this skill tests their behavior.
- Full cross-page E2E flows belong to `testing` and the E2E tooling skill.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Svelte version | From `package.json` and lockfile; determines runes versus legacy helpers. |
| Syntax mode | Whether the component under test uses runes/snippets or legacy props/events. |
| Runner | Vitest (current default for Vite projects) or Jest; read the config, setup files and environment (`jsdom`/`happy-dom`). |
| Testing Library | `@testing-library/svelte` version and whether `@testing-library/jest-dom`/`user-event` are installed. |
| SvelteKit | Presence of `@sveltejs/kit`, route files, load functions and form actions to test as units. |
| Aliases and setup | `$lib`, path aliases, global providers, MSW or other network mock, cleanup configuration. |
| CI commands | The exact narrow and full commands CI runs. |

## Workflow

1. **Discover.** Record the Svelte major and syntax mode, SvelteKit presence, runner, Testing Library version, setup files, aliases and CI commands.
2. **Choose the level.** Prefer a store/function or component test; use integration when load/actions/router are part of the behavior; reserve E2E for cross-page flows.
3. **Define scenarios.** Happy path, loading, empty, error, unauthorized, keyboard-only, SSR/hydration where relevant; add a regression case for the bug.
4. **Build realistic context.** Provide real stores/context and mock at the network or framework boundary; reset per test.
5. **Write behavior-first tests.** Query as a user, interact through the DOM, assert visible output, callback props and accessible state.
6. **Make async deterministic.** Await `tick`/`findBy`/`waitFor` on the actual condition; use fake timers for debounce; remove sleeps.
7. **Add accessibility and SSR checks.** Assert names/roles/focus; add an SSR smoke test for server-rendered routes.
8. **Verify and report.** Run the narrow test file, then full test/`svelte-check`/build. Report evidence, skipped or flaky cases, coverage gaps and unverified environments.

### Test levels

| Level | Proves | Typical tool |
|---|---|---|
| Pure function/store | Logic and state transitions | Runner only |
| Component | Rendered behavior, props, snippets, events, a11y | `@testing-library/svelte` |
| Feature integration | Component plus load/action/store wiring | Testing Library plus framework mocks |
| SSR/hydration | Server render matches client, no hydration warnings | `svelte/server` render + hydrate harness |
| E2E | Cross-page user flows in a browser | Playwright and others |

### Rendering and queries

```js
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import Signup from './Signup.svelte';

const user = userEvent.setup();
render(Signup, { props: { email: 'a@example.com' } });
await user.type(screen.getByLabelText('Email'), 'b@example.com');
expect(await screen.findByRole('alert')).toHaveTextContent('already registered');
```

- Pass props with `props`. Provide context with a wrapper or by calling `setContext` in a test harness component.
- Query by role, label, text or placeholder first; `data-testid` is a last resort. Avoid CSS and component-internal selectors.
- Use `rerender` to change props, and the configured cleanup between tests.
- Snippet props can be passed as functions that render markup in tests; assert the rendered output, not the snippet object.

### Interaction and assertions

- Prefer `user-event` over `fireEvent` for realistic keyboard and focus behavior.
- Assert visible text, roles, accessible names, focus, and callback props (spy functions) instead of internal state.
- For bindable props, assert the parent receives the update after the child interaction.

### Stores and context

- Provide a fresh store per test; reset module-level stores in `beforeEach` or via a factory.
- Auto-subscription updates on the next tick: await `tick` or use `findBy*`.
- Unsubscribe or destroy the component between tests to avoid cross-test leakage.

### Async determinism

- `await tick()` after a state change before asserting the DOM.
- `findBy*`/`waitFor` wait for the actual condition; never use fixed sleeps.
- Use `vi.useFakeTimers()` for debounce and advance timers inside `act`-style flushing; restore in `afterEach`.
- Do not mix fake timers with real network or promises that need the real clock.
- Runes effects and legacy `$:` do not flush identically; assert after the framework's flush, not after a microtask guess.

### SvelteKit-aware tests without owning SvelteKit

- Test `load` as a function: construct a realistic `RequestEvent` (`params`, `url`, `fetch`, `cookies`, `locals`) and assert the returned data, redirect or error.
- Test a form action as a function: build a `FormData` and assert success, validation failure and redirect.
- Mock `fetch` at the network boundary (MSW or a project helper), not internal modules.
- Use a route-level component test only when the page behavior matters; leave routing and adapter behavior to the framework or E2E.

### Network mocking

- Mock at the HTTP boundary so the component's real data layer is exercised.
- Cover success, error, latency and empty responses.
- Avoid mocking internal modules unless the project already does so deliberately.

### Accessibility and SSR

- Assert names, roles, focus order, keyboard operation and live regions.
- Axe or similar is a supplement, not a substitute for a keyboard pass.
- SSR: render with the framework's server API, hydrate, and assert no hydration warnings and no browser-only crash.

### Flake control

- Isolate module-level stores, timers, transitions and global providers.
- Disable animations in tests.
- Seed random data.
- One behavior per test; no order dependence.

## Correctness, security and operations

- **Fixtures are untrusted.** Never use production tokens, cookies, endpoints or customer data. Use ephemeral test identities and mocked services.
- **Implementation coupling is a maintenance bug.** Tests that assert compiled markup or private state break on refactors and miss user breakage.
- **Determinism is a requirement.** A test that passes intermittently is a failure to diagnose, not a retry.
- **SSR is a distinct path.** Client-only tests do not prove a server-rendered route.
- **Version-dependent:** runes vs legacy helpers, snippet props, `flushSync` from `svelte` and Testing Library major behavior depend on installed versions. Check them.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Implementation coupling | Rewrite around roles, labels and user interaction; delete tests that only assert internals |
| Runes/legacy timing error | Await the framework flush (`tick`/`findBy`) before asserting; do not assume `$:` and `$effect` flush alike |
| Async flakiness | Replace sleeps with `findBy`/`waitFor`; fake timers for debounce; restore timers |
| Store leakage | Fresh store per test, reset module state, destroy components |
| Context mismatch | Provide the same context shape production uses, or render through a harness |
| SvelteKit mock drift | Build inputs from the real types; assert error/redirect branches |
| SSR blind spot | Add a server render plus hydrate smoke test |
| Accessibility theater | Add keyboard and focus assertions to axe checks |
| Snapshot noise | Keep snapshots small and reviewed; prefer explicit assertions |
| Unsafe fixtures | Replace with mocked services and ephemeral identities |
| Blocked by no runnable environment, non-deterministic network or browser-only behavior | Report `blocked` with the evidence and what is needed |

## Verification and completion criteria

```bash
pnpm exec vitest run src/lib/Component.test.ts   # narrow
pnpm test                                        # full suite
pnpm exec svelte-check --tsconfig ./tsconfig.json
pnpm build
```

Complete when the test level is justified, context is realistic, queries are behavior-based, async is deterministic, loading/error/accessibility paths are covered, SSR is covered where the route renders on the server, and unverified environments are stated.

## Related first-party skills

- `svelte` — parent entry point.
- `svelte-components` — the props/snippets/events contract under test.
- `svelte-reactivity` — stores, effects, timing and cleanup under test.
- `frontend-testing` and `testing` / `testing-*` — strategy, browser compatibility, E2E and CI.
- `frontend-accessibility` — the accessibility standard behind assertions.
- `typescript` — typed fixtures and test helpers.
- `sveltekit-frontend`, `sveltekit-backend`, `sveltekit-rendering` (planned) — the architecture whose behavior these tests verify.

## External recommendations

None. `catalog/external-skills.yaml` lists no Svelte-specific external skill. Use official Svelte testing guidance, Testing Library for Svelte and the project's test setup. First-party fallback: this capability, `svelte` and the project's runner docs.

## Sources

- Svelte testing documentation: https://svelte.dev/docs/svelte/testing (accessed 2026-12-08).
- Testing Library for Svelte: https://testing-library.com/docs/svelte-testing-library/intro/ (accessed 2026-12-08).
- Vitest guide: https://vitest.dev/guide/ (accessed 2026-12-08).
- Exact versions and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Choosing a test level, writing render/provider templates, the async recipe, or the SvelteKit unit harness |
| [Async and flake](references/async-and-flake.md) | A test is intermittent or timing-dependent |
| [Failure modes](references/failure-modes.md) | A test fails for the wrong reason or gives false confidence |
| [Sources](references/sources.md) | Verifying which Svelte or Testing Library page/version supports a claim |
