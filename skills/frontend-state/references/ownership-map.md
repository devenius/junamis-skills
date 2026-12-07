# State ownership map

## When to load this reference

Use when classifying a value, choosing between local and shared state, deciding whether a value should be derived, or planning a migration away from duplicated state.

## Five questions per value

1. **Origin:** Is it created by the user, the server, the URL, or computed from other values?
2. **Readers:** One component, a subtree, a route, or the whole application?
3. **Writers:** Which events or effects may change it?
4. **Lifetime:** Until the next render, until unmount, until navigation, until reload, or across sessions?
5. **Authority:** Can the client decide it, or must the server confirm it?

The answers usually select the owner without a library debate.

## Classification

| Class | Typical examples | Owner | Persistence |
|---|---|---|---|
| Local UI | Open/closed, hover, focus, transient input, optimistic selection | Nearest component | None |
| Shared client | Theme, density, sidebar preference, cross-route draft | Small store or context | Preferences may persist; drafts by policy |
| URL | Query, filters, sort, page, tab, selected ID | Router / history | Browser history and bookmarks |
| Server cache | Records, lists, counts, permissions | Data layer cache keyed by request | Per cache policy, not hand-rolled |
| Derived | Filtered list, total, validity, label | Computed from inputs | Never separately persisted |
| Session identity | Signed-in user, tenant, capabilities | Auth/session layer | Server session or approved storage |
| Ephemeral coordination | In-flight operation, pending mutation | Data layer or local owner | None |

## Local state

Keep state as close as possible to its readers. A modal's open flag does not belong in a global store because a distant component might eventually need it. Lift when:

- two siblings need the same value,
- the value must survive unmount of the current owner,
- the value is part of a route or a shared flow.

Lifting is a move, not a duplication. Delete the old owner in the same change.

## Shared client state

A shared store is justified when many distant components need the same client-owned fact, updates are infrequent, and prop drilling would obscure the structure. It is not a cache for server data.

Signs a store has become a dumping ground:

- keys are named after API endpoints,
- reducers copy response payloads,
- effects fetch on mount and write into the store,
- components read one field but subscribe to the whole object,
- form drafts and modal flags live beside session state,
- the store cannot be reset on sign-out without a second cleanup path.

Split it by lifetime and domain. A theme preference and a checkout draft should not share a persistence or reset policy.

## Server state

The server is authoritative for records, permissions, counts and timestamps. The client holds a cache. Treat it as a cache:

- identify entries by a key that includes every input that changes the response (tenant, locale, filters, page),
- define staleness and revalidation,
- invalidate after mutations,
- never edit the cache as if it were the database,
- never persist it as a substitute for refetching unless the product has an offline design.

If a component needs a transformed version, derive it at render time or in a selector. Copying a response into local state creates two sources that drift when the cache revalidates.

## Derived state

Store inputs, derive outputs.

```ts
// Prefer: one source, derived output
const visible = items.filter((item) => item.status === filter);

// Avoid: two sources that can disagree
const [visible, setVisible] = useState(items);
useEffect(() => setVisible(items.filter((item) => item.status === filter)), [items, filter]);
```

The second version renders stale data for at least one frame, can loop, and must be updated from every place that changes `items` or `filter`.

Derive:

- filtered and sorted collections,
- counts and totals,
- validity and enabled state,
- labels, class names and visibility,
- "is this the selected item" from an ID.

Store an output only when it must survive without its inputs, comes from an expensive external computation, or is a user decision. Memoize only when a profile shows the computation or rerender is material.

## State machines for complex flows

When several booleans describe one flow (loading, editing, confirming, submitting, succeeded, failed), model one union. The goal is to make impossible states impossible:

```ts
type Checkout =
  | { step: "cart"; items: Item[] }
  | { step: "address"; items: Item[]; address: Address }
  | { step: "payment"; items: Item[]; address: Address }
  | { step: "review"; items: Item[]; address: Address; payment: PaymentMethod }
  | { step: "submitting"; order: DraftOrder }
  | { step: "failed"; order: DraftOrder; message: string }
  | { step: "done"; orderId: string };
```

Each transition validates its inputs. Back is a transition, not a history hack. Do not keep a parallel `stepIndex` that can disagree with the union.

## SSR and hydration

- Compute initial state deterministically from serialized inputs. `Date.now()`, `Math.random()`, locale detection and viewport size produce different values on server and client.
- Serialize only what the first render needs. Do not hydrate secrets, per-request tokens or the whole cache into a global object.
- Defer client-only values (theme from storage, media queries) until after hydration, or render a stable placeholder that matches the server.
- Keep the server and client ownership boundary explicit; a store that initializes from `localStorage` during render will mismatch.
- Test the first client render against the server markup, not only the settled page.

## Migration sequence

1. Write the ownership map and mark the canonical owner for each duplicated value.
2. Make non-canonical copies read-only; route writes through the canonical owner.
3. Update one consumer group at a time; run the focused tests after each group.
4. Delete the duplicate and any synchronization effect.
5. Add regression tests for reload, Back/Forward, multi-tab, sign-out and hydration.
6. Record any value that remains duplicated, with the reason and an owner.

Do not perform a store rewrite and a feature change in the same increment. If the duplicate is load-bearing and cannot be removed safely, keep it behind one adapter and document the risk.

## Review checklist

- Every value has one writer and a stated lifetime.
- No effect exists solely to copy one state value into another.
- URL parameters are validated and defaulted; unknown parameters are preserved or deliberately dropped.
- The server cache is not mirrored into a general store.
- Sign-out clears identity-scoped state and persistence.
- The first client render matches the server in the project's rendering mode.

## Sources

- React documentation, Managing State, Sharing State Between Components and You Might Not Need an Effect, accessed 2026-12-07.
- MDN, `History.pushState()` (2025-06-23) and `URLSearchParams` (2026-10-26) — accessed 2026-12-07.
- TanStack Query v5 documentation, Does This Replace Client State?, accessed 2026-12-07.
