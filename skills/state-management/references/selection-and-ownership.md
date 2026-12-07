# Selection and ownership

## When to load this reference

Load when you are filling the state portfolio, comparing candidate libraries, deciding that no global store is needed, or writing the boundary and migration plan before a child skill implements it. Read one real feature first; the store's directory layout is not the architecture.

## 1. Portfolio worksheet

For each runtime value, record:

| Field | Question | Example |
|---|---|---|
| Identity | What exactly changes? | `filters.status` |
| Readers | Which components or modules read it? | List page, count badge, export action |
| Writers | Which code may change it? | Filter form, URL sync |
| Lifetime | Component, route, session or longer? | Must survive reload and sharing |
| Authority | Is the server the source of truth? | No, it is a client preference |
| Shareability | Must a URL reproduce it? | Yes |
| Sensitivity | Would a log, URL or storage leak matter? | No personal data |
| Owner | Final class and module | URL search params |
| Proof | Test or observation that shows it works | Reload, Back, shared link |

A value with two owners is a design defect. Resolve it before choosing a library; adding a store to two copies makes the drift faster, not smaller.

## 2. Classification prompts

- **Server data:** the server can change it without this client. Do not make a client store the authority. A UI projection such as a sorted list may be client-owned, but name the projection and its refresh rule.
- **URL state:** a colleague should be able to paste the link and see the same view, or Back should restore it. Keep payloads out of the URL; put identifiers and filters there.
- **Form state:** it belongs to the form until submission, unless a draft must survive navigation or a second tab. Then it becomes a shared or persisted draft with an explicit lifecycle.
- **Local UI:** one component or a small subtree reads it. Lifting it "just in case" creates coupling with no benefit.
- **Shared client:** distant consumers need the same client fact, or non-React code must read or write it. This is the only class that justifies a store.
- **Derived:** it can be computed from existing inputs. Store inputs, derive outputs; memoize only after measurement.
- **Session/tenant:** server-provided and read-only on the client. Never derive an authorization decision from it.

## 3. Build-versus-buy ladder

Escalate only when the previous rung cannot satisfy a named constraint:

1. **No state:** derive from props, the URL or the cache.
2. **Local state:** nearest component.
3. **Lifted state:** closest common owner.
4. **Context or dependency injection:** low-frequency shared value, theme, current user view, store handle.
5. **Reducer:** one event changes several fields, transitions are guarded, or replayable tests matter.
6. **Server cache:** authoritative records, keys and invalidation.
7. **External client store:** sharing across roots, persistence, non-React producers or high-frequency updates.
8. **Domain event model:** audit trail, undo/redo, optimistic concurrency or complex orchestration.

## 4. Library comparison for architecture

| Option | Mental model | Strengths | Costs and traps | Fits when |
|---|---|---|---|---|
| Zustand | One hook-shaped store, selectors | Tiny API, no provider required, easy transient subscriptions | Store can become a dumping ground; selector stability is manual | Small to medium shared client state |
| Redux Toolkit | Single store, slices, actions, middleware | DevTools, time travel, normalization, RTK Query, conventions | Ceremony and bundle cost; easy to over-normalize | Large event-driven domain or many contributors |
| TanStack Query | Server cache keyed by query | Staleness, retries, mutations, invalidation, SSR helpers | Not a client-state store; key design is the hard part | Most server data |
| Jotai | Bottom-up atoms and derived atoms | Fine-grained updates, Suspense-friendly, composable | Atom sprawl; provider/store boundaries need discipline | Derived graphs and component-local sharing |
| MobX | Observable domain objects, actions, computeds | Natural OOP model, automatic tracking | `observer` discipline, proxy requirements, magic for newcomers | Rich domain models with computed values |
| Valtio | Mutable proxy plus immutable snapshot | Minimal ceremony, ergonomic mutations | Proxy pitfalls, replacement breaks subscriptions | Small mutable client state with React reads |
| Signals | Reactive cells and computed values | Fine-grained, framework-integrated | Not a cross-framework standard; framework semantics differ | The framework already uses signals |
| Framework-native | Router, loaders, `useState`, `ref` | No new dependency, best integration | Less portable across roots | The framework already covers the need |

Confirm the installed version, team familiarity, SSR story, devtools, test utilities and migration cost before choosing.

## 5. Boundary rules

- **One writer per value.** If a component and a store both write a filter, the URL or the store is not the owner.
- **One library per concern.** Two caches for the same resource will disagree. If a second library is unavoidable, make one read-only and name the synchronization point.
- **Server payloads stay in the cache.** A client store may hold an ID, a selection or a local edit, not a second copy of the record.
- **Stores expose intents, not setters for everything.** `setFilter` is a boundary; `setState` from every component is not.
- **Cross-store reads are explicit.** A selector may read two stores, but the composition belongs in a named hook so the dependency is visible.
- **Non-React consumers use the store's public API.** Do not reach into React internals or duplicate the value in a module variable.

## 6. No-store patterns

| Situation | Prefer | Why |
|---|---|---|
| Toggle, hover, draft input | Local state | No other consumer |
| Selected tab in one panel | Local state or URL | Global store adds lifetime nobody needs |
| Filter list from fetched rows | Derive during render | Storing a second list creates stale copies |
| Current user for display | Server-provided prop or context | It is not client-owned |
| Theme and density | Small persisted store or CSS preference | Low frequency, wide readership |
| Modal open state | Local state at the owner | Global modals create hidden coupling |
| Wizard step | URL or local route state | Reload and Back behavior is the real requirement |

## 7. Migration sequence

1. **Inventory and freeze.** Record current owners and stop adding writes to the old path.
2. **Introduce the canonical owner.** Add the store, cache or URL field without removing anything.
3. **Adapt consumers.** Provide one hook or selector per concept; do not let components import the raw store.
4. **Dual-read, single-write.** Read from the new owner, write only there, and keep the old path read-only if a rollback is needed.
5. **Verify behavior.** Run the reload, Back/Forward, persistence, SSR and mutation scenarios before deleting the old path.
6. **Delete and document.** Remove the duplicate, update the architecture record, and keep a rollback note for persisted or URL contracts.

A library swap is justified by a constraint the current library cannot meet, not by preference. Measure bundle size, rerenders or developer time before and after; do not invent a number.

## 8. Architecture record template

```md
## State portfolio
| Value | Class | Owner | Library | Lifetime | Persistence | Proof |
|---|---|---|---|---|---|---|
| order filters | URL | router search | router | route | URL only | reload + share |
| order list | server | query cache | TanStack Query | cache | none | invalidation |
| checkout draft | shared | checkout store | Zustand | session | sessionStorage v1 | reload + purge |

## Boundaries
- Only `checkoutStore` writes the draft; server records stay in the cache.
## SSR / persistence / devtools
- Store per request; draft key scoped by user, migrated from v0; devtools off in production.
## Migration and rollback
- Old provider read-only until the checkout slice ships; remove after two releases.
```

## Sources

- Zustand documentation, *Introduction*, *Comparison with other tools* and *Practice with no store actions* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/
- TanStack Query v5 documentation, *Overview* and *Does This Replace Client State?*, accessed 2026-12-07: https://tanstack.com/query/latest/docs
- Redux Toolkit documentation, *Why Redux Toolkit?* and *Usage Guide*, accessed 2026-12-07: https://redux-toolkit.js.org/
- Jotai documentation, *Concepts* and *Comparison* (Jotai 3.1.0), accessed 2026-12-07: https://jotai.org/docs
- MobX documentation, *The gist of MobX* and *Defining data stores* (MobX 7.1.8), accessed 2026-12-07: https://mobx.js.org/
- Valtio documentation, *How valtio works* and *Some gotchas* (Valtio 2.3.2), accessed 2026-12-07: https://valtio.dev/docs
