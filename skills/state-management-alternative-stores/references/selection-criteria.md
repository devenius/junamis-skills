# Selection criteria

## When to load this reference

Load when comparing Jotai, MobX, Valtio, framework signals or Pinia, deciding whether a global store is needed at all, or defending a model choice to a team. Read the installed versions and one real feature before scoring.

## 1. Start with the shape of the problem

| Problem shape | Better fit | Why |
|---|---|---|
| Many independent values and derived combinations | Jotai atoms | Bottom-up composition and fine-grained dependencies |
| Rich object model with methods, invariants and computed totals | MobX | The domain is an object graph, not a bag of fields |
| A mutable document or nested settings object | Valtio | Direct mutation with snapshot reads |
| The framework already re-renders through signals | Framework signals | No second reactive system |
| A Vue app with shared application state | Pinia | Framework integration, DevTools and SSR |
| A small set of unrelated fields | Zustand or local state | Less machinery |
| Server records and mutations | TanStack Query | The server owns the data |

If the problem is "we need to share a boolean", no alternative model is justified.

## 2. Scoring worksheet

Score each candidate 1–5 against the project, not the library's marketing:

| Criterion | Questions |
|---|---|
| Domain fit | Does the mental model match how the team describes the problem? |
| Team familiarity | Has the team shipped and debugged this model before? |
| Granularity | Can a component subscribe to only what it reads? |
| Derivation | Are computed values first-class and cached? |
| SSR | Is there a documented per-request pattern and a serialization story? |
| Persistence | Can a minimal subset be serialized and versioned without leaking internals? |
| Devtools | Can a developer see the graph/actions and reproduce a bug? |
| Testing | Can state be created and reset per test? |
| Migration | What is the cost from the current owner? |
| Bundle and longevity | What is the added cost, and is the major supported? |

Do not average away a hard constraint: a zero on SSR or team familiarity can outweigh a high score elsewhere.

## 3. Detailed comparison

### Jotai

- **Model:** atoms are definitions; a store holds values. Derived atoms read other atoms and recompute on dependency change.
- **Strength:** a component that reads one atom rerenders for that atom, not the whole store; atom families and async atoms compose well with Suspense.
- **Cost:** atom count grows quickly; naming and file organization matter; provider scoping is needed for SSR, tests and multiple roots.
- **SSR:** create a store per request and pass it through `Provider`; use the SSR utilities to hydrate initial values.
- **Persistence:** `atomWithStorage` per atom, or a serialize/deserialize atom; guard `window` on the server.
- **Choose when:** React-first, derived graph, fine-grained subscriptions, or the team likes composing small primitives.

### MobX

- **Model:** observable state, actions that mutate it, computed values derived from it; `observer` subscribes a component to what it reads during render.
- **Strength:** automatic tracking, cached computeds, natural fit for domain classes and complex invariants.
- **Cost:** strict action discipline; `observer` on every reader; proxies required in MobX 7; decorators need modern compiler settings.
- **SSR:** `enableStaticRendering(true)` on the server; per-request store instances; no module-level observable tree.
- **Persistence:** serialize a plain DTO from the model, not the class instance; rehydrate through an action.
- **Choose when:** the domain is an object model with behavior and computed values, and the team will follow the rules.

### Valtio

- **Model:** mutate a proxy; React reads `useSnapshot`, which tracks the fields accessed.
- **Strength:** very little ceremony, nested updates feel like plain JavaScript, works outside React.
- **Cost:** replacing a child proxy breaks subscribers; non-proxyable values need `ref`; snapshots are read-only in render.
- **SSR:** create the proxy per request; serialize a snapshot; do not share a module-level proxy.
- **Persistence:** subscribe and serialize a plain snapshot; validate on read.
- **Choose when:** small to medium mutable client state, straightforward mutations and snapshot reads.

### Signals

- **Model:** writable signals plus computed values; effects run for side effects.
- **Strength:** fine-grained updates, minimal boilerplate, first-class in several frameworks.
- **Cost:** APIs differ by framework; React integration is a library, not the language; the TC39 proposal is not a shipped standard.
- **SSR:** framework-specific; module-level signals are shared, so use the framework's per-request mechanism.
- **Persistence:** serialize signal values explicitly; effects that write storage need cleanup.
- **Choose when:** the framework already uses signals, or a Preact/Solid app wants native reactivity.

### Pinia

A Vue store with state, getters and actions, Vue DevTools and SSR support. It is Vue-specific: destructuring state/getters needs `storeToRefs`, setup stores must return all state, and SSR needs a fresh instance per request. Choose it when the project is Vue and needs a shared store; otherwise use the framework's composables.

## 4. Signals decision tree

1. Does the framework ship a signal primitive that components already use? Use it; do not add a second one.
2. Is the code React? Prefer React's own state/store mechanisms; use `@preact/signals-react` only with a clear reason and the build plugin/configuration the package documents.
3. Is the code Preact or Solid? Use the framework's signals directly.
4. Is the code Angular, Vue or Svelte? Use the framework's documented reactive primitive, not a generic signal package.
5. Are you designing a library that must work across frameworks? The TC39 proposal is Stage 1; do not depend on it as a stable runtime API.

## 5. When a global store is unnecessary

Run this checklist before adding any model:

- Can the value be computed from props or existing state? Derive it.
- Must a link reproduce it? Put it in the URL.
- Is the server authoritative? Use the cache.
- Does one component or a small subtree read it? Keep it local.
- Is it a low-frequency dependency shared widely? Use context.
- Is it a form field? Use the form component or library.
- Is it a draft that must survive navigation? Use a small persisted store, not a graph.

A global store is justified by sharing, lifetime, non-React producers or update rate — not by app size.

## 6. Anti-patterns

| Anti-pattern | Why it fails | Alternative |
|---|---|---|
| One atom per field with no naming scheme | Graph becomes unnavigable | Group by feature; document atom ownership |
| Observable class used as a global singleton | Tests and SSR leak between users | Per-request/per-test instances via context |
| Proxy replaced on every update | Subscribers hold the old reference | Mutate fields or replace at the root with a new subscription |
| Signal mirrored into React state | Two sources drift | Read the signal directly or bridge once |
| Pinia store destructured without `storeToRefs` | UI stops updating | Use `storeToRefs` for state/getters |
| Two models for one value | Divergence and double writes | One canonical owner; one-way bridge |
| Library chosen for bundle size alone | Team cannot debug it | Score domain fit and familiarity too |
| "We might need it globally" | Premature architecture | Local state until a second consumer exists |

## 7. Decision record template

```md
## Decision
- Problem shape: derived pricing graph across three panels.
- Chosen model: Jotai atoms; rejected MobX (no class domain) and Zustand (would rerender panels).
- Installed versions: jotai X.Y.Z, react A.B.C.
- Boundaries: pricing atoms in `features/pricing/atoms.ts`; server prices in the query cache.
- SSR: store per request via Provider; only price IDs serialized.
- Persistence: none; prices are server-owned.
- Migration: none; new feature.
- Evidence: unit tests for derived totals, component test for panel updates, SSR two-user check.
```

## Sources

- Jotai, *Comparison*, *Concepts* and *Performance* (Jotai 3.1.0), accessed 2026-12-07: https://jotai.org/docs
- MobX, *The gist of MobX*, *Defining data stores* and *React optimizations* (MobX 7.1.8), accessed 2026-12-07: https://mobx.js.org/
- Valtio, *How valtio works*, *Some gotchas* and *How to split and compose states* (Valtio 2.3.2), accessed 2026-12-07: https://valtio.dev/docs
- Preact, *Signals* guide, accessed 2026-12-07: https://preactjs.com/guide/v10/signals/
- TC39, *Signals proposal* (Stage 1), accessed 2026-12-07: https://github.com/tc39/proposal-signals
- Pinia, *Defining a Store* and *State* (Pinia 4.1.0), accessed 2026-12-07: https://pinia.vuejs.org/core-concepts/
- Zustand, *Comparison with other tools* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/
