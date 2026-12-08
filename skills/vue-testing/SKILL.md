---
name: vue-testing
description: "Use for Vue-specific verification: writing Vitest or Jest tests with Vue Test Utils, choosing between composable, component and feature-integration tests, mounting with router/Pinia/provide-inject context, asserting props/emits/slots and accessible DOM behavior, mocking at the network boundary, handling async updates and fake timers deterministically, and adding SSR/hydration smoke checks. Covers Vue 2 with VTU v1 and Vue 3 with VTU v2, and links overall test strategy to testing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vue
  category: web-frontend
  kind: capability
---

# Vue testing

## Purpose and activation

Own Vue-specific verification: mounting components with Vue Test Utils, providing realistic router/store/plugin context, asserting user-visible behavior instead of internals, making async deterministic, and smoke-testing SSR/hydration. The outcome is a suite that fails when the user-visible contract breaks and survives refactors.

Activate when:

- writing tests for a Vue component with validation, async submit and server errors;
- rewriting tests that assert `wrapper.vm` internals into behavior tests;
- a component needs provide/inject, slots, a router or Pinia in the test;
- adding an SSR/hydration smoke test for a route;
- tests are flaky because of timers, promises or shared state, or you must decide which test level can prove a Vue change.

## When not to use

- Overall test strategy, coverage gates, CI sharding or contract testing: use `testing`.
- The production bug is reactivity, routing or component design: use `vue-reactivity`, `vue-routing-state` or `vue-components`; a test may reproduce it, but the fix is elsewhere.
- WCAG audit or manual accessibility review: use `frontend-accessibility`.
- End-to-end purchase flow across services: use `testing` and the project's E2E tooling.
- Vue-agnostic JavaScript unit testing, or a whole-feature plan: use the general skill or start with `vue`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Runner | Vitest or Jest, version, config, projects/workspaces and the exact command. |
| DOM environment | `jsdom`, `happy-dom` or browser mode. Note what it cannot emulate: layout, real focus, real timers. |
| Vue and VTU | Vue major and `@vue/test-utils` major. VTU v1 is for Vue 2; v2 for Vue 3. APIs differ. |
| Setup files | Global plugins, mocks, matchers, MSW server, `flushPromises` helper and cleanup hooks. |
| Conventions | How nearby tests mount, query, mock and assert; whether snapshots are used. |
| Router/store helpers | Real router versus mock, `createTestingPinia`, test router factories. |
| SSR and CI | Whether the app renders on the server, and the commands or coverage threshold CI enforces. |
| Acceptance | The behavior under test, stated as an observable outcome. |

If the runner or VTU major is unknown, stop before writing version-specific tests.

## Workflow

1. **Discover.** Record the runner, DOM environment, VTU and Vue majors, setup files, router/store helpers and CI commands.
2. **Choose the level.** Prefer a composable or component test; use a feature-integration test when router, store or providers are part of the behavior; reserve E2E for cross-service flows.
3. **Define scenarios.** Happy path, loading, empty, error, unauthorized, keyboard-only and SSR where relevant. Add a regression case for the bug.
4. **Build realistic context.** Use the real router, Pinia and providers where practical; mock at the network or platform boundary; reset state per test.
5. **Write behavior-first tests.** Query as a user, interact through the DOM, assert rendered output, emitted events and accessible state. Avoid `wrapper.vm` unless testing an exposed public method.
6. **Make async deterministic.** Await the actual condition, advance fake timers exactly, and never sleep.
7. **Add accessibility and SSR checks.** Assert names, roles and focus; add an SSR smoke test for routes rendered on the server.
8. **Verify and report.** Run the narrow file, then the full test/type/lint commands. Report evidence, skipped or flaky cases, gaps and unverified environments.

## Test levels

| Level | Proves | Does not prove |
|---|---|---|
| Composable/function | Reactivity, cleanup, state machine | Rendering, template wiring |
| Component with VTU | Props/emits/slots, rendered DOM, keyboard handlers, error states | Route guards, real network, SSR |
| Feature integration | Router + store + component together, redirects, URL state | Cross-service behavior, real browser |
| SSR/hydration smoke | Server render, payload, no hydration warnings | Visual correctness |
| E2E | Real browser, real navigation, cross-service flow | Fine-grained unit behavior |

Choose the lowest level that proves the outcome. Do not use E2E to compensate for missing component tests.

## Mounting

```js
import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { createRouter, createMemoryHistory } from 'vue-router';

const router = createRouter({ history: createMemoryHistory(), routes });
const wrapper = mount(Component, {
  props: { modelValue: 'a' },
  global: { plugins: [router, createPinia()], provide: { [Key]: fakeApi }, stubs: { HeavyChart: true } },
  slots: { default: '<p>slot content</p>' },
});
```

- `shallowMount` stubs children. Use it only when the child is not the behavior under test; a stale stub hides bugs.
- Provide real plugins when routing or store behavior is asserted. A hand-made `$route` can have a shape the real router never produces.
- Create Pinia and the router per test; never share them. Stub unrelated heavy children, not the component under test.
- Use `attachTo` when focus or `document` listeners matter, and clean up.

## Querying

Prefer, in order: role plus accessible name, label or placeholder for fields, visible text, then `data-testid` only when no stable user-facing selector exists. With Vue Test Utils use `get()`/`find()` with role or label selectors; the `getByRole`/`getByLabelText` names belong to Testing Library if `@testing-library/vue` is installed.

Avoid CSS structure selectors (`wrapper.findAll('div')[2]`), component internals and whole-page snapshots. A test should break when the user contract breaks, not when a wrapper `div` moves. `findComponent` is appropriate only for deliberate parent/child interaction tests.

## Interaction

- `await wrapper.get('input').setValue('x')` updates `v-model` and fires input events.
- `await wrapper.get('form').trigger('submit.prevent')` for submission.
- Keyboard: `trigger('keydown', { key: 'Enter' })`; for keyboard models assert focus and state, not only that a handler ran.
- Assert emitted events with `wrapper.emitted('update:modelValue')` and inspect payloads; assert slot content through the rendered DOM.

## Async determinism

```js
await wrapper.vm.$nextTick();                   // Vue 2 and 3
await flushPromises();                         // VTU v2 helper; check availability
await vi.waitFor(() => expect(wrapper.get('[role="status"]').text()).toBe('ok'));  // Vitest
```

- No arbitrary sleeps. Use `flushPromises`, `findBy*` or a specific `waitFor`.
- For debounce, advance fake timers by exactly the delay, then flush promises; restore real timers after each test.
- Assert pending then settled state, not only the final value.
- Fail on unhandled rejections; an async test that swallows an error is not passing.

## Router, store and providers

- Prefer a real router with memory history and production route records. `await router.push('/path')` and assert the rendered route, guard redirect and params.
- Test direct URL entry, unauthorized and forbidden paths, and a hostile return URL after login. Mock the network, not the router, when guards are the subject.
- `setActivePinia(createPinia())` per test. `createTestingPinia` can stub actions and seed state, but it does not exercise real actions; use a real Pinia for action/getter behavior. Test action success and failure, getters, reset and per-user isolation. For SSR, create a store per simulated request and assert no leakage.
- Use the real Symbol key for injections and test the missing-provider path when a default or throw exists.
- Provide the plugins (`i18n`, UI library) the component really needs; do not mock them with shapes that never occur.

## Network mocking

Mock at the boundary with MSW or the project's equivalent:

- one handler per scenario: success, validation error, unauthorized, server error, network failure, slow response;
- fail on unhandled requests so a forgotten call is visible;
- assert the request payload where the contract matters;
- reset handlers between tests.

Do not mock an internal module you also want to refactor; it couples the test to the implementation.

## Accessibility and SSR

- Assert accessible name and role, focus after an action, `aria-expanded`, `aria-invalid`, `aria-describedby` and error association.
- Cover the keyboard path: tab order, Enter/Space, Escape, arrows as applicable.
- Axe is a supplement; it does not prove usability. jsdom cannot prove layout or real focus: mark those checks not run.
- For SSR, use the same per-request app/router/store factories as the server:

```js
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
const html = await renderToString(createSSRApp(App, props));
```

- Capture console warnings during hydration; a mismatch is a failure, not noise. Assert payload state and the first client render, and test client-only branches deliberately.

## Correctness, security and operations

- **No real credentials or customer data in fixtures.** Use synthetic data and ephemeral identities; never commit production tokens, cookies or exports. Rotate anything exposed.
- **No secrets in snapshots, logs or failure output.** Add a check if the suite can print request headers.
- **Version-valid APIs.** VTU v1 and v2 differ; `flushPromises`, `global.plugins`, `emitted()` shapes and `setValue` behavior are version-specific.
- **Test the contract, not the implementation.** Internals-coupled tests block refactors and miss user breakage.
- **Mark unverified environments.** A jsdom pass cannot prove browser layout, focus or hydration.

Version-dependent advice: `@vue/test-utils` v1 versus v2, `flushPromises`, `createTestingPinia`, Vitest versus Jest globals and Vue 2 versus Vue 3 async behavior all depend on installed versions. Verify first.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Implementation coupling (`wrapper.vm`, internal refs) | Rewrite around DOM behavior and emitted events; keep exposed-method tests only for public API |
| Stub overuse (the component under test is stubbed) | Stop stubbing it; stub only unrelated heavy children |
| Async flakiness (missing await, sleeps, mixed timers) | Await the condition, use fake timers exactly, restore timers |
| Router mock lies (shape the real router never produces) | Use a real memory router with production routes |
| Shared Pinia state | Fresh Pinia per test; reset in `beforeEach` |
| Provider mismatch (missing inject, test-only default) | Provide the real dependency or test the real default |
| Accessibility theater (axe only) | Add keyboard, focus and name assertions; mark browser-only checks |
| SSR blind spot | Add a server render plus hydration warning capture |
| Snapshot noise or unsafe fixtures | Replace with targeted assertions and synthetic data; rotate secrets |
| No runnable environment | Report blocked with the missing command or dependency |

## Verification and completion criteria

```bash
node -p "require('@vue/test-utils/package.json').version"
pnpm test -- <file>        # narrow first
pnpm test                 # full suite
pnpm exec vue-tsc --noEmit # when configured
pnpm lint
```

Complete when:

- each scenario maps to a level that can actually prove it;
- mounts use realistic router/store/providers and reset per test;
- assertions cover loading, empty, error, success and keyboard paths;
- async is deterministic with no sleeps;
- SSR/hydration is covered where the app renders on the server;
- fixtures are synthetic and no secret appears;
- results distinguish passed, failed, skipped and not run.

## Related first-party skills

- `vue` — family entry for cross-cutting work.
- `vue-components` — the contract being tested (props, emits, slots, attrs).
- `vue-reactivity` — composable and watcher behavior, fake timers and cleanup tests.
- `vue-routing-state` — router/store integration and SSR isolation.
- `testing` (ready) and its children — test strategy, fixtures, E2E, coverage and CI.
- `frontend-accessibility` (ready) — accessibility standard and manual review.
- `typescript` (ready) — typed test helpers and fixture factories.

## External recommendations

None. Use the official Vue Test Utils and Vitest documentation plus the project's conventions.

## Sources

- Vue documentation, "Testing": https://vuejs.org/guide/scaling-up/testing.html. Checked 2026-12-08.
- Vue Test Utils guide and API: https://test-utils.vuejs.org/guide/. npm latest `2.6.0`, v1 line `1.3.6`. Checked 2026-12-08.
- Vitest guide and `vi` API: https://vitest.dev/guide/ and https://vitest.dev/api/vi.html. npm latest `5.1.2`. Checked 2026-12-08.
- MSW documentation: https://mswjs.io/docs/. Checked 2026-12-08.
- Vue documentation, "Server-Side Rendering": https://vuejs.org/guide/scaling-up/ssr.html. Checked 2026-12-08.
- Pinia testing cookbook: https://pinia.vuejs.org/cookbook/testing.html. Checked 2026-12-08.
- axe-core: https://github.com/dequelabs/axe-core. Checked 2026-12-08.
- npm registry, `vue` latest `3.5.47`, last 2.x `2.7.16`. Checked 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Choosing a level, writing a mount/provider harness, making async deterministic or adding an SSR smoke test |
| [Failure modes](references/failure-modes.md) | A test is flaky, coupled to internals, blind to SSR, or hiding a contract change |
| [Sources](references/sources.md) | Verifying which VTU, Vitest or Vue page supports a testing claim |
