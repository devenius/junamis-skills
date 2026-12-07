# Testing and devtools

## When to load this reference

Load when writing Zustand store tests, resetting stores between test files, testing a component that reads a store, reproducing an SSR request, or configuring Redux DevTools without leaking data. Confirm the installed test runner and Zustand version first.

## 1. Test layers

| Layer | What to assert | Tools |
|---|---|---|
| Store unit | Actions, reducers, selectors, reset, migration | Test runner, vanilla store API |
| Component | User flow through the public UI, accessible roles | React Testing Library + user-event |
| Integration | Store + query cache + router boundary | Project harness, MSW for network |
| SSR | Two users, serialization, hydration | Framework test or server render |
| Persistence | Old/corrupt/future payloads, purge | Storage stub and migration seeds |

Do not test implementation details such as the number of `set` calls unless the call count is the contract. Test the state transition and the user-visible result.

## 2. Reset stores between tests

A module-level store persists across tests in the same file and can bleed across files. Reset every store in `afterEach`:

```ts
import { useCartStore } from "@/stores/cart";
import { useSettingsStore } from "@/stores/settings";

const stores = [useCartStore, useSettingsStore];

afterEach(() => {
  for (const store of stores) {
    store.setState(store.getInitialState(), true);
  }
});
```

`getInitialState()` returns the state captured when the store was created, including actions. `setState(state, true)` replaces it completely, which is what a reset needs. If a store's initial state is dynamic (created from props), create a fresh store per test instead of resetting a singleton.

For component tests, wrap the reset in `act` if a component is mounted:

```ts
import { act } from "@testing-library/react";

afterEach(() => {
  act(() => {
    useCartStore.setState(useCartStore.getInitialState(), true);
  });
});
```

The Zustand testing guide also documents runner-level mocks for Jest and Vitest that register every created store and reset it automatically. Use that approach when the number of stores is large; keep the registry close to the test setup so new stores are not forgotten.

## 3. Unit-testing actions and selectors

```ts
import { useCartStore } from "@/stores/cart";

beforeEach(() => {
  useCartStore.setState(useCartStore.getInitialState(), true);
});

test("adding the same item twice increments quantity", () => {
  useCartStore.getState().add("sku-1");
  useCartStore.getState().add("sku-1", 2);
  expect(useCartStore.getState().items["sku-1"].quantity).toBe(3);
});

test("removing the selected item clears selection", () => {
  useCartStore.getState().add("sku-1");
  useCartStore.getState().select("sku-1");
  useCartStore.getState().remove("sku-1");
  expect(useCartStore.getState().selectedId).toBeNull();
});
```

For selector stability, call the selector twice against the same state and assert `Object.is` equality. For `useShallow`, test a change to an unrelated field does not change the selected value. For async actions, await the action and assert both the success and rejection paths.

## 4. Component tests

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CartButton } from "./CartButton";
import { useCartStore } from "@/stores/cart";

test("shows the item count and updates after add", async () => {
  const user = userEvent.setup();
  render(<CartButton />);
  expect(screen.getByRole("button", { name: /cart, 0 items/i })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /add/i }));
  expect(screen.getByRole("button", { name: /cart, 1 item/i })).toBeInTheDocument();
  expect(useCartStore.getState().items["sku-1"]).toBeDefined();
});
```

- Query by role and accessible name; the store is an implementation detail.
- Assert the visible result first, then the store only when the transition itself is the contract.
- For a provider-scoped store, render a fresh store and pass it through the provider wrapper; do not reuse a singleton.
- Use MSW for network calls rather than mocking the store's fetch action, so the action and error paths stay real.
- Test the pending, empty and error states, not only the happy path.

## 5. SSR tests

Where the framework allows a server render:

1. Render the app twice with different user fixtures.
2. Assert each HTML payload contains only its own user's data.
3. Hydrate each payload and assert no hydration error is logged.
4. Assert the first client render matches the server markup for the same fixture.

If a full SSR harness is unavailable, unit-test the store factory: two calls must return distinct stores, and mutating one must not affect the other. Record the missing harness as an unverified area rather than claiming SSR coverage.

## 6. Devtools

```ts
import { devtools } from "zustand/middleware";

export const useCartStore = create<CartState & CartActions>()(
  devtools(
    (set) => ({
      // ...
      add: (id) => set((s) => ({ /* ... */ }), undefined, "cart/add"),
    }),
    {
      name: "Cart",
      enabled: import.meta.env.DEV,
      anonymousActionType: "cart/anonymous",
    },
  ),
);
```

- Name the store and the actions; unnamed actions show as `anonymous` and make a trace useless.
- `enabled` defaults to true in development and false in production per the current reference; still verify the production build and pass it explicitly if policy requires.
- `actionsDenylist` filters actions from the DevTools **display**. The current reference states that matching actions are still sent to DevTools, so it is not a confidentiality control. Never put secrets in state or action names.
- `cleanup()` on `store.devtools` is available for dynamically created stores; call it when the store is discarded.
- The current devtools reference notes the `@redux-devtools/extension` package for the browser integration/type support. Follow the installed version's setup rather than assuming an older tutorial.

## 7. Instrumentation policy

| Environment | Devtools | Logging |
|---|---|---|
| Local development | Enabled, named actions | Console allowed; no real user data |
| Shared staging | Enabled only with synthetic data | Redacted structured logs |
| Production | Disabled unless an approved debug flag | No store payloads; metrics only |

Do not add analytics inside a store action that also handles personal data; instrument at the event boundary with an allow-listed payload.

## 8. Flakiness checklist

- Reset all stores, timers and mocks between tests.
- Do not rely on test order or a previous test's store value.
- Await user-event and async actions; avoid arbitrary sleeps.
- Use fake timers only for code that uses timers, and restore them.
- Avoid snapshotting an entire store; snapshots hide intent and break on every field.
- Test a rejected request and a rollback, not only the optimistic success.
- For persistence, clear storage before each test and seed exactly the payload under test.

## 9. Verification commands

Use the project's own commands and record the result:

```bash
pnpm exec tsc --noEmit
pnpm test -- --run
pnpm build
```

Complete when store units, one component flow, the persistence matrix and the SSR/reset checks pass — or the report names each unrun check and why.

## Sources

- Zustand, *Testing stores and components* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/learn/guides/testing.html
- Zustand, `devtools` reference (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/middlewares/devtools.html
- Zustand, `create` reference, `getInitialState` and `setState` (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/apis/create.html
- React Testing Library, *Guiding Principles* and *Setup*, accessed 2026-12-07: https://testing-library.com/docs/react-testing-library/intro
- Mock Service Worker, *Getting started*, accessed 2026-12-07: https://mswjs.io/docs/
- React, `act` and `hydrateRoot`, accessed 2026-12-07: https://react.dev/reference/react/act
