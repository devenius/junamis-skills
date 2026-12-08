# Vue testing implementation guide

## When to load this reference

Load when choosing a test level, building a mount/provider harness, making async tests deterministic, testing router/store integration, or adding an SSR/hydration smoke test.

## Test-level decision table

| Behavior to prove | Level | Harness |
|---|---|---|
| A composable returns refs, cleans up, aborts requests | Composable/unit | Direct call in an effect scope or host component |
| Props/emits/slots/attrs of one component | Component | `mount` with props, slots and a minimal plugin set |
| Form validation, async submit, server error, keyboard | Component plus network mock | VTU, MSW, fake timers |
| Route guard, redirect, URL state, store action together | Feature integration | Real memory router, fresh Pinia, network mock |
| Server-rendered markup and hydration | SSR smoke | `createSSRApp` + `renderToString`, then client hydration |
| Cross-service purchase flow | E2E | The project's E2E tool, outside this skill |

If two levels could prove it, choose the lower one. Add an integration test only when the integration is the risk.

## Mount harness template

```ts
import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { createRouter, createMemoryHistory } from 'vue-router';
import { routes } from '@/router/routes';

function mountFeature(component, options = {}) {
  const router = createRouter({ history: createMemoryHistory(), routes });
  const pinia = createPinia();
  return mount(component, {
    global: {
      plugins: [router, pinia],
      provide: { [ApiKey]: fakeApi },
      stubs: { HeavyChart: true },
    },
    ...options,
  });
}
```

Rules:

- Fresh router and Pinia per test, never module singletons.
- Use production route records when guard behavior is under test.
- Provide the real dependency shape, not a convenient fake that the app never uses.
- Stub only children unrelated to the behavior.
- Attach to the document when focus or `document` listeners matter, and clean up after.

## Query priority

With Testing Library (`@testing-library/vue`) if installed:

1. `getByRole` with an accessible name.
2. `getByLabelText` for form controls.
3. Visible text for content.
4. `data-testid` only when no stable user-facing selector exists.

With Vue Test Utils, use `get()`/`find()` with the same priority: role or label selector, visible text, then `[data-testid]`.

Never query by CSS structure or component internals when a user-visible query is possible.

## Interaction recipes

```ts
// v-model input
await wrapper.get('input[name="email"]').setValue('a@example.com');

// Form submit
await wrapper.get('form').trigger('submit.prevent');

// Keyboard
await wrapper.get('[role="combobox"]').trigger('keydown', { key: 'ArrowDown' });
await wrapper.get('[role="combobox"]').trigger('keydown', { key: 'Enter' });

// Emitted event
expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['a@example.com']);

// Slot rendering
const wrapper = mount(Card, { slots: { header: '<h2>Title</h2>' } });
expect(wrapper.get('h2').text()).toBe('Title');
```

Assert the user-visible result, not that a handler was called.

## Async recipe

```ts
// 1. Trigger
await wrapper.get('form').trigger('submit.prevent');

// 2. Assert the pending state while the request is in flight
expect(wrapper.get('button').attributes('disabled')).toBeDefined();

// 3. Settle
await flushPromises();               // VTU v2 helper; check availability in your version

// 4. Assert the settled state
expect(wrapper.get('[role="alert"]').text()).toContain('Saved');
```

With fake timers:

```ts
vi.useFakeTimers();
// trigger a debounced search
await vi.advanceTimersByTimeAsync(300);
expect(fetcher).toHaveBeenCalledTimes(1);
vi.useRealTimers();
```

- No `setTimeout` sleeps.
- Advance exactly the debounce window.
- Flush promises after advancing timers.
- Restore timers in `afterEach`.
- Catch unhandled rejections; a swallowed error is not a pass.

## Router harness

```ts
const router = createRouter({ history: createMemoryHistory(), routes });
await router.push('/orders/42');
await router.isReady();
const wrapper = mount(App, { global: { plugins: [router] } });

// guard redirect
await router.push('/admin');
expect(router.currentRoute.value.name).toBe('login');
expect(router.currentRoute.value.query.redirect).toBe('/admin');
```

Test direct entry, refresh semantics via a new router, unauthorized and forbidden, and a hostile `redirect` query.

## Pinia harness

```ts
// Real store behavior
beforeEach(() => setActivePinia(createPinia()));

// Component test with controlled state
const pinia = createTestingPinia({
  initialState: { cart: { items: [] } },
  stubActions: true,
});
```

`createTestingPinia` stubs actions and sets initial state; it does not prove the action works. Use a real Pinia for actions and getters, and reset state between tests.

## Provide/inject

- Use the production Symbol key.
- Provide a realistic value or the real provider component.
- Test the missing-provider path if the component defines a fallback or throws.
- Remember that destructuring the injected object breaks reactivity; assert the reactive path.

## Network mocking with MSW

```ts
const server = setupServer(
  http.post('/api/register', () => HttpResponse.json({ ok: true })),
);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

Add a handler per scenario: success, 422 validation, 401, 500, network error, delayed response. Fail on unhandled requests. Assert request bodies where the contract matters.

## Accessibility assertions

```ts
const input = wrapper.get('input[name="email"]');
expect(input.attributes('aria-invalid')).toBe('true');
expect(input.attributes('aria-describedby')).toBe('email-error');
expect(wrapper.get('#email-error').text()).toContain('required');
expect(document.activeElement).toBe(input.element);
```

Also check: accessible name, role, focus after submit error, Escape behavior, `aria-expanded`, and a keyboard-only completion path. Run axe as a supplement, and mark layout or real-focus checks that jsdom cannot prove as not run.

## SSR smoke test

```ts
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';

const app = createSSRApp(ProductPage, { id: '42' });
const router = createAppRouter();
const pinia = createPinia();
app.use(router).use(pinia);
await router.push('/products/42');
await router.isReady();

const html = await renderToString(app);
expect(html).toContain('Product');
expect(html).not.toContain('undefined');
```

- Use the same per-request factories as the server.
- Assert payload state and no secrets.
- Capture console warnings during client hydration; a mismatch is a failure.
- Test client-only branches deliberately.
- A two-request test with different users catches leakage.

## Snapshot discipline

- Snapshot a small, stable fragment, not an entire page.
- Explain why the snapshot exists; review every change.
- Prefer explicit assertions for behavior-critical markup.
- Never snapshot secrets, timestamps or generated ids without normalization.

## Flake checklist

- [ ] Fresh router/store/Pinia per test.
- [ ] Timers, mocks and handlers restored.
- [ ] No order dependence; the test passes alone.
- [ ] No unhandled rejections.
- [ ] No real network, clock or randomness.
- [ ] Async assertions await a condition.
- [ ] Skipped tests have a tracked reason.

## Reporting

State the level chosen, the scenarios covered, the command run, and the result. Distinguish passed, failed, skipped and not run. Name what the environment cannot prove (layout, real focus, browser hydration, screen reader) and the next check for each.
