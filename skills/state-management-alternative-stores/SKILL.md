---
name: state-management-alternative-stores
description: "Select and implement Jotai, MobX, Valtio, signals or Pinia when they fit better than a conventional store: atomic derivations, observable domain models, mutable proxies or framework-native reactivity. Covers selection criteria, store boundaries, SSR and persistence, migration and interop, and when a global store is unnecessary."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: state-management
  category: web-frontend
  kind: capability
---

# Alternative stores

## Purpose and activation

Choose and implement the smallest non-conventional state model that fits the problem: atoms and derived atoms (Jotai), observable domain objects (MobX), mutable proxies with snapshots (Valtio), framework signals, or Pinia in a Vue application. The deliverable is a justified model, its boundaries, SSR/persistence behavior, interop with existing state, and tests.

Activate when:

- Jotai, MobX, Valtio, Pinia or a signals library is installed and must be used correctly rather than replaced by reflex;
- a derived-state graph, a rich domain model or fine-grained updates are the real requirement;
- a Vue, Solid, Angular, Svelte or Preact app already has framework-native reactivity, or an existing store is being migrated.

Version anchors checked 2026-12-07: Jotai 3.1.0, MobX 7.1.8 with `mobx-react-lite` 5.1.4, Valtio 2.3.2, `@preact/signals-react` 3.12.0 and Pinia 4.1.0. These are documentation/registry facts, not claims about the project; confirm installed versions before using an API.

## When not to use

- **A conventional shared store fits.** Use `state-management-zustand`; do not add atoms or observables for a few fields.
- **Normalized entities, event logs, time travel or RTK Query.** Use `state-management-redux-toolkit`.
- **Server data and cache policy.** Use `state-management-tanstack-query`; atoms and observables are not a query cache.
- **React local/lifted/context/reducer ownership.** Use `react-state`; this skill starts after a model is chosen.
- **Framework-neutral classification or library selection.** Use `state-management`.
- **A single component's UI state, or authorization.** Keep it local; authorize on the server.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | Installed model library, React or Vue major, TypeScript, compiler/decorator settings. |
| Existing model | Atoms, observables, proxies, signals, stores, providers, computeds and how components subscribe. |
| Framework | React, Vue, Solid, Angular, Svelte or Preact; whether it already provides signals/reactive primitives. |
| Rendering mode | CSR, SSR, streaming, RSC or static; where per-request state is created; what is serialized. |
| Inventory | Values, owners, readers, writers, lifetime, server origin and persistence. |
| Boundaries | Which module owns each model; where non-React code reads it; where two models meet. |
| Persistence | Storage engine, keys, serialization, versioning, expiry, identity scope and purge. |
| Devtools and tests | Jotai DevTools, MobX spy/devtools, Valtio `devtools`, signals debug tools, reset strategy, team familiarity and acceptance checks. |

Inspect one complete feature. A dependency in `package.json` does not prove the model is used coherently.

## Workflow

1. **Restate the behavior.** Name the transitions and the data each needs. "Derived totals update as line items change" is a state problem; "use Jotai" is a solution.
2. **Run the no-store test.** Can local state, derivation, the URL, a cache or context solve it? If yes, stop and record why.
3. **Characterize the model.** Is the domain a graph of derived values, an object model with behavior, a mutable document, or a framework reactivity graph?
4. **Choose one model.** Prefer what is installed and understood. Do not run two models for one concern, or signals beside a React store owning the same value.
5. **Draw boundaries.** Name the owner module, the public read/write surface and which components subscribe. Keep server payloads in the cache.
6. **Define SSR and hydration.** Create per-request state, serialize data only, make the first client render deterministic and defer browser-only reads.
7. **Define persistence.** Persist a minimal, versioned, validated subset; scope by user and purge on sign-out.
8. **Plan interop or migration.** Bridge at one boundary, one direction, with the old owner read-only. Remove the bridge after verification.
9. **Test and report.** Unit-test atoms/actions/computeds, component-test subscriptions, verify SSR, persistence and teardown; state the model, rejected alternatives, boundaries, evidence and unverified areas.

### Model selection

| Model | Mental model | Strength | Cost | Fits when |
|---|---|---|---|---|
| Jotai | Bottom-up atoms; derived atoms compose | Fine-grained subscriptions, Suspense-friendly async atoms | Atom sprawl; provider/store scoping | Derived graphs, React-first apps |
| MobX | Observable objects with actions and computeds | Automatic tracking, cached derivations, natural OOP | `observer` discipline; proxies; action rules | Rich domain models and class-friendly teams |
| Valtio | Mutable proxy; React reads a snapshot | Minimal ceremony, ergonomic nested updates | Proxy pitfalls; child replacement breaks subscriptions | Small mutable client state |
| Signals | Reactive cells plus computeds | Fine-grained, framework-integrated | Semantics differ by framework; not a portable standard | The framework already uses signals |
| Pinia | Vue store with state/getters/actions | Vue DevTools, SSR, code splitting | Vue-specific; destructuring needs `storeToRefs` | A Vue app needing a shared store |

### Signals caveat

Framework signals are production features of Solid, Vue, Angular, Svelte and Preact, but they are not one portable API. The TC39 Signals proposal was at Stage 1 at the time of writing and explicitly is not a finished standard; its `Signal.State`/`Signal.Computed` API targets framework implementers. Do not present it as shipped in browsers, and do not assume a Preact signal works unchanged in Angular. Use the detected framework's documented primitive.

### When a global store is unnecessary

| Situation | Cheaper owner |
|---|---|
| Computed from props or existing state | Derive during render |
| Shareable filter, tab, page or selection | URL search params |
| Records from the server | Query cache or loader |
| One component or a small subtree reads it | Local state |
| Low-frequency dependency shared widely | Context or dependency injection |
| A draft that must survive navigation | Small persisted store, not a global graph |

## Implementation sketches

### Jotai

```tsx
import { atom, useAtomValue, useSetAtom } from "jotai";
const priceAtom = atom(10);
const quantityAtom = atom(1);
const totalAtom = atom((get) => get(priceAtom) * get(quantityAtom));
function Total() { return <span>{useAtomValue(totalAtom)}</span>; }
function Quantity() {
  const setQuantity = useSetAtom(quantityAtom);
  return <button onClick={() => setQuantity((q) => q + 1)}>+</button>;
}
```

Atoms are definitions; values live in a store. Keep atom configs at module scope or memoize them, use `Provider`/`createStore` for request- or test-scoped state, and `atomWithStorage` for a persisted atom with a guarded storage getter.

### MobX

```tsx
import { makeAutoObservable } from "mobx";
import { observer } from "mobx-react-lite";
class Cart {
  items: Item[] = [];
  constructor() { makeAutoObservable(this); }
  get total() { return this.items.reduce((sum, i) => sum + i.price, 0); }
  add(item: Item) { this.items.push(item); }
}
const CartView = observer(({ cart }: { cart: Cart }) => <span>{cart.total}</span>);
```

Wrap every reader in `observer`; read observables inside that component. Mutations belong in actions; updates after `await` need `runInAction` or `flow`. Use React context for the store instance; MobX 7 removed `Provider`/`inject`.

### Valtio

```ts
const cart = proxy({ items: [] as Item[], coupon: null as string | null });
function CartView() { const snap = useSnapshot(cart); return <span>{snap.items.length}</span>; }
function add(item: Item) { cart.items.push(item); }
```

Read snapshots in render, mutate the proxy in callbacks/actions. Do not replace a child proxy a component subscribes to; use `ref` for non-proxyable values and `proxyMap`/`proxySet` for collections.

### Signals and Pinia

Use the framework's primitive (`signal`/`computed`/`effect` in Preact and Solid, `ref`/`computed` in Vue, `signal` in Angular, runes in Svelte). In Vue, prefer Pinia for shared application state and `storeToRefs` when destructuring; actions can be destructured directly. Consult the framework skill for adapters; this skill owns the model choice and boundaries.

## SSR, persistence and hydration

- **Jotai:** create a store per request and pass it through `Provider`; hydrate with the documented SSR utilities; guard `atomWithStorage` so storage is `undefined` on the server.
- **MobX:** call `enableStaticRendering(true)` on the server; create stores per request; never share a module-level observable tree.
- **Valtio:** create the proxy per request, serialize a snapshot, and hydrate from the same snapshot.
- **Signals and Pinia:** follow the framework SSR contract; module-level signals/stores are shared. Use fresh instances per request and serialize state only.

Persistence is not automatic in most of these models. Persist an explicit subset, version it, validate on read and scope it by user. Do not serialize a MobX class instance or a Valtio proxy without a codec.

## Interop and migration

| From → to | Safe bridge | Watch |
|---|---|---|
| Zustand → Jotai | One adapter hook; one direction only | Two writers during the transition |
| Redux → Jotai/MobX | Selector adapter over the old store; move one slice | Split devtools timelines |
| MobX → Valtio | Snapshot to a plain DTO; seed the proxy | Deep observables not serializable |
| Context → any store | Keep the provider API stable; swap internals | Changed rerender behavior |

1. Add the new model beside the old; do not rewrite the app in one change.
2. Give consumers one stable hook/selector; they import neither both models nor the raw store.
3. Make the old owner read-only, verify one feature, then remove the bridge and old dependency after the compatibility window.

If two models coexist longer, document the canonical owner for each value and test that they cannot diverge. Persisted migrations serialize a plain DTO, keep the old key for rollback and reconstruct the model through an action or constructor.

## Correctness, security and performance

- **Correctness.** One writer per value. Jotai derived atoms stay pure; MobX computeds do not mutate; Valtio writes go through the proxy; signals are written at event boundaries.
- **Identity.** Stable atom configs, observable references, proxy children and signal instances. Recreating any in render resets subscriptions or loops.
- **Security.** Validate persisted and URL-derived input; never store tokens or full records; client state never authorizes; devtools/spy output can expose payloads.
- **Performance.** Measure first. Fine-grained reactivity still rerenders a component that reads a changing value; avoid reading whole objects in hot paths.
- **Accessibility.** Announce async status and preserve focus when a store change replaces content; optimistic state must not hide an error.
- **Teardown.** Dispose MobX reactions, unsubscribe Valtio listeners, stop signal effects, reset Jotai/Pinia stores between tests.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Global store for one screen | Architecture and tests for a local toggle | Remove it; use local state or derivation |
| Atom created in render | Loop or lost value | `useMemo`/`useRef` or module scope |
| MobX component not observed | UI does not update | Wrap every reader in `observer` |
| MobX mutation outside action | Warning, inconsistent transactions | Move to action/`runInAction`/`flow` |
| Valtio child replaced | Subscribed component stops updating | Mutate fields or subscribe at root |
| Signal mirrored into React state | Two sources drift | Read the signal or bridge once |
| SSR shared module state | One user sees another's data | Per-request store/proxy; test two users |
| Persisted class/proxy | Corrupt/empty object after reload | Serialize a plain DTO and rebuild |
| Two models, one value | Divergence after a mutation | One canonical owner; one-way bridge |

## Verification and completion criteria

- **Model justification:** the model matches the domain; rejected alternatives and the no-store option are recorded.
- **Boundary:** one writer per value; no server payload duplicated; interop direction documented.
- **Unit tests:** derived atoms/computeds, actions, teardown and stable identity across renders.
- **Component test:** a representative flow through the public UI, including pending and error states.
- **SSR:** two concurrent users get distinct state; the first client render matches the server.
- **Persistence and performance:** old, corrupt, future and other-user payloads recover; measure the hot path and report observations, not invented numbers.
- **Evidence:** commands, versions, browser and unverified areas.

Complete when the model is the smallest that fits, boundaries are explicit, migration/interop is reversible, and tests cover the transitions that matter.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `state-management` | Classification, library selection or SSR policy is open | Architecture |
| `state-management-zustand` | A conventional hook store fits better | Zustand implementation |
| `state-management-redux-toolkit` | Normalized domain, event log or time travel is required | Redux Toolkit |
| `state-management-tanstack-query` | The data is server-owned | Query cache |
| `react-state` | React ownership/subscription mechanics is the question | React state |
| `frontend-state` | Framework-neutral ownership/persistence theory is needed | Ownership method |
| Framework skill (`react`, `nextjs-frontend`, Vue/Solid/Angular/Svelte when available) | Adapter APIs dominate | Framework adaptation |
| `performance`, `security` | A measured budget or trust boundary is at stake | Measurement/controls |

## External recommendations

None. No external skill is required or bundled. Jotai, MobX, Valtio, signals and Pinia are project dependencies; use their official documentation and installed versions. First-party fallback: this skill, its references and `state-management`.

## Sources

- Jotai, *atom*, *Store*, *Storage* and *Migrating to v3* (Jotai 3.1.0), accessed 2026-12-07: https://jotai.org/docs
- MobX, *Observable state*, *Actions*, *Configuration*, *React integration* and *Migrating to MobX 7* (MobX 7.1.8), accessed 2026-12-07: https://mobx.js.org/
- Valtio, *proxy*, *useSnapshot*, *How to persist states*, *devtools* and *Some gotchas* (Valtio 2.3.2), accessed 2026-12-07: https://valtio.dev/docs
- Preact, *Signals* guide, accessed 2026-12-07: https://preactjs.com/guide/v10/signals/
- TC39, *Signals proposal*, Stage 1 at time of access, accessed 2026-12-07: https://github.com/tc39/proposal-signals
- Pinia, *Defining a Store* and SSR guide (Pinia 4.1.0), accessed 2026-12-07: https://pinia.vuejs.org/core-concepts/
- npm registry, latest versions for `jotai`, `mobx`, `mobx-react-lite`, `valtio`, `@preact/signals-react` and `pinia`, checked 2026-12-07: https://registry.npmjs.org/

## Reference map

| File | Load when |
|---|---|
| [Selection criteria](references/selection-criteria.md) | Comparing models or deciding that no global store is needed |
| [Implementation patterns](references/implementation-patterns.md) | Writing atoms, observables, proxies, signals or Pinia with correct identity and teardown |
| [Migration and interop](references/migration-and-interop.md) | Bridging two models, moving a slice or preserving SSR/persistence |
| [Failure modes](references/failure-modes.md) | Missing updates, loops, proxy replacement, SSR leakage or a stalled migration |
