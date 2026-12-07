# Implementation patterns

## When to load this reference

Load when writing or reviewing the chosen model: atoms, observable domain objects, mutable proxies, signals or Pinia stores. Confirm installed versions before copying an API.

## 1. Jotai

### Primitive and derived atoms

```tsx
import { atom, useAtomValue, useSetAtom } from "jotai";

const priceAtom = atom(10);
const quantityAtom = atom(1);
const totalAtom = atom((get) => get(priceAtom) * get(quantityAtom));

function Total() {
  const total = useAtomValue(totalAtom);
  return <span>{total}</span>;
}

function Quantity() {
  const setQuantity = useSetAtom(quantityAtom);
  return <button onClick={() => setQuantity((q) => q + 1)}>+</button>;
}
```

- An atom config is immutable and does not hold a value; the store holds values.
- A derived atom tracks the atoms read by `get`; a writable derived atom receives `(get, set, ...args)` and may update several atoms.
- Keep atom configs at module scope or memoize them; creating one in render without a stable reference can loop or lose state. `useAtomValue` subscribes; `useSetAtom` does not.

### Store, provider and SSR

Create a store with `createStore()`, seed it with `store.set(atom, value)`, and pass it through `<Provider store={store}>`. Create a store per request on the server and per test; provider-less mode uses a default store, which is unsafe for SSR or isolated tests. Hydrate initial values with `useHydrateAtoms` or by setting the store before render.

### Async and storage

An async atom receives `(get, { signal })`; it suspends, so wrap the reader in `Suspense` and an error boundary. The `signal` aborts when the read is invalidated.

```ts
const storage = createJSONStorage(() =>
  typeof window !== "undefined" ? window.localStorage : undefined);
const themeAtom = atomWithStorage("theme", "light", storage);
```

`atomWithStorage` defaults to `localStorage` and JSON; `getOnInit` controls whether the stored value is read during initialization. Validate stored values with a custom storage or a schema; `JSON.parse` is not type-safe. `RESET` removes the stored item. On the server, a guarded storage getter returns `undefined`; markup that depends on the stored value should be client-only or accept the initial-value flicker.

## 2. MobX

### Observable model

```ts
import { makeAutoObservable, runInAction } from "mobx";

class Cart {
  items: Item[] = [];
  state: "idle" | "loading" | "error" = "idle";

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get total() {
    return this.items.reduce((sum, item) => sum + item.price, 0);
  }

  add(item: Item) {
    this.items.push(item);
  }

  async load() {
    this.state = "loading";
    try {
      const items = await api.items();
      runInAction(() => {
        this.items = items;
        this.state = "idle";
      });
    } catch {
      runInAction(() => { this.state = "error"; });
    }
  }
}
```

- `makeAutoObservable` infers observables, computeds, actions and flows. Use `makeObservable` with an explicit annotation map when inference is wrong or the class is subclassed.
- `computed` is cached while observed; a method that takes arguments is not a computed unless wrapped with a computed helper.
- Actions run in a transaction; updates after `await` need `runInAction`, an action-wrapped callback, or `flow`.
- `observable`/`makeAutoObservable` require Proxy support in MobX 7; there is no ES5 fallback.
- MobX 7 removed `Provider`/`inject` and namespaced APIs such as `observable.ref`; use React context and named exports such as `observableRef`.

### React integration

```tsx
import { observer } from "mobx-react-lite";

const CartView = observer(({ cart }: { cart: Cart }) => (
  <span>{cart.total}</span>
));
```

- Wrap every component that reads observables in `observer`. Reading in a parent and passing a primitive down breaks tracking.
- Pass observable objects down; read properties as late as possible inside the `observer`.
- Do not pass observables into a non-`observer` component; convert with `toJS` or pass plain values.
- Use `useLocalObservable` for local domain state; keep loading/selection UI in React state.
- Use React context for the store instance and keep the value stable; mutate the store instead of replacing it.
- For SSR, call `enableStaticRendering(true)` on the server so `observer` does not subscribe.

### Configuration

Start with `enforceActions: "observed"` (the default) and add lint options such as `computedRequiresReaction` and `observableRequiresReaction` until the team understands the warnings, then relax with a documented reason. `disableErrorBoundaries: true` is useful in tests but can leave the app broken; reset global MobX state after each test. MobX 7 supports Stage 3 decorators only; with legacy decorators, migrate the compiler or use explicit annotations.

## 3. Valtio

```tsx
import { proxy, useSnapshot } from "valtio";

const cart = proxy({
  items: [] as Item[],
  coupon: null as string | null,
});

function CartView() {
  const snap = useSnapshot(cart);
  return <span>{snap.items.length} items</span>;
}

function add(item: Item) {
  cart.items.push(item); // mutate the proxy, not the snapshot
}
```

- Read `snap` in render; mutate the proxy in callbacks and actions. The snapshot is read-only and represents a consistent view.
- `useSnapshot` tracks which fields the component reads, so a change to another field does not rerender it.
- Do not replace a child proxy that a component subscribes to; mutate its fields or read from the root snapshot.
- Use `ref` for values that must not be proxied (DOM nodes, class instances, large immutable data). Use `proxyMap`/`proxySet` for Map/Set.
- Use `subscribe(state, callback)` for side effects and `devtools(state, { name, enabled })` for the Redux DevTools integration. Vanilla usage imports from `valtio/vanilla`.

### Persistence

Seed the proxy from a validated, versioned read; subscribe and write `snapshot(state)` to storage. Validate again on read and keep non-serializable fields out or behind `ref` with an explicit serializer. Do not persist the proxy object itself.

## 4. Signals

```ts
const count = signal(0);
const double = computed(() => count.value * 2);
const dispose = effect(() => console.log(double.value));
batch(() => { count.value += 1; count.value += 1; });
dispose();
```

Signals update when the value differs under their equality check; computeds are lazy and cached; effects return a disposer. `batch` combines writes, while `untracked`/`peek` read without a dependency and should be used sparingly. In Preact, passing a signal into JSX can update the DOM without rerendering the component, while accessing `.value` during render subscribes it; React needs the `@preact/signals-react` adapter and its build configuration. In Vue, Angular and Svelte, use the framework's own primitive rather than adding a second signal package. The TC39 proposal is Stage 1, not a shipped browser standard.

## 5. Pinia

Define the store with `defineStore("cart", () => { ... })`, using `ref` for state and `computed` for getters, and return every state property. Setup stores must return all state for SSR, DevTools and plugins. Destructure state/getters with `storeToRefs`; actions can be destructured because they are bound. Create a fresh Pinia instance per request under SSR, serialize only state, and keep one store per file for code splitting and inference.

## 6. Teardown and tests

| Model | Reset/teardown |
|---|---|
| Jotai | New `createStore()` per test; `Provider store={store}`; no global default store |
| MobX | New model instance per test; dispose reactions; `_resetGlobalState()` after strict/error-boundary tests |
| Valtio | New proxy per test; unsubscribe listeners; no module singleton |
| Signals | Dispose effects; create signals per test or reset values; use the framework test harness |
| Pinia | `setActivePinia(createPinia())` per test; no shared store instance |

Test public transitions, not internal counts. For SSR, create two instances with different fixtures and assert they do not share data. For persistence, seed old, corrupt and future payloads and assert the documented recovery.

## Sources

- Jotai, `atom`, `useAtom`, `Store`, *Storage*, *Async* and *SSR* (Jotai 3.1.0), accessed 2026-12-07: https://jotai.org/docs
- MobX, *Observable state*, *Actions*, *Computeds*, *React integration*, *Configuration* and *Migrating to MobX 7* (MobX 7.1.8), accessed 2026-12-07: https://mobx.js.org/
- Valtio, *proxy*, *useSnapshot*, *ref*, *subscribe*, *devtools* and *Some gotchas* (Valtio 2.3.2), accessed 2026-12-07: https://valtio.dev/docs
- Preact, *Signals* guide and API, accessed 2026-12-07: https://preactjs.com/guide/v10/signals/
- TC39, *Signals proposal* (Stage 1), accessed 2026-12-07: https://github.com/tc39/proposal-signals
- Pinia, *Defining a Store*, *State* and SSR (Pinia 4.1.0), accessed 2026-12-07: https://pinia.vuejs.org/core-concepts/
