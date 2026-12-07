# Server state and SSR

## When to load this reference

Load when deciding which values are server data, designing cache keys and invalidation ownership, planning optimistic updates, or making a client store survive server rendering and hydration without leaking between requests.

## 1. Separate the cache from client state

| Question | Server cache | Client store |
|---|---|---|
| Who is authoritative? | The server | The client |
| What is stored? | Records, collections, request status | Selection, preferences, drafts, UI mode |
| How does it refresh? | Refetch, revalidate, invalidate | User action or a local event |
| What is the key? | Resource + parameters + identity + locale | Store name and slice |
| What is the failure mode? | Stale data, duplicate requests, races | Lost edits, rerender storms, drift |

A component may read both, but the value still has one owner. "The store hydrates from the API on mount" usually means the cache is missing, not that the store needs a copy.

## 2. Cache key design

A key must include everything that changes the response:

- resource and operation;
- path or query parameters that affect the result;
- user, tenant or permission scope when the response differs;
- locale, timezone or units when the server varies output;
- pagination, sort and filter values exactly as sent.

Use a serializable, stable key (an object or tuple normalized by the data layer), not a string built from an object's property order. Test that two equivalent filters produce the same key and that a changed parameter produces a new one.

Invalidation ownership:

| Mutation | Invalidate | Do not |
|---|---|---|
| Create/update/delete one record | That record and affected lists | Clear the whole cache by reflex |
| Change a filter or sort | Only the affected query key | Reuse a stale generic key |
| Change user, tenant or locale | All identity-scoped keys | Let the previous user's data remain |
| Background refresh | Revalidate in place | Show a full-page spinner |

If several screens show the same resource, they share the key. If they need different projections, derive them from one cached record rather than creating parallel keys.

## 3. Mutations and optimistic updates

An optimistic update is a loan against the server. It needs:

1. an idempotent server operation;
2. a captured previous value;
3. a visible pending state;
4. reconciliation with the response;
5. rollback on rejection, including dependent derived values;
6. a test for the rejection path, not only the happy path.

Do not use optimistic updates for payment, destructive actions, authorization changes or anything where a wrong intermediate state is unsafe. For those, use a pessimistic pending state and an explicit confirmation.

After a mutation, prefer targeted invalidation over manually writing every affected cache entry. If you do write the cache, update the canonical record first and let selectors recompute lists.

## 4. Server rendering contract

Server rendering adds four constraints:

- **Per-request state.** Create caches and stores per request. A module-level mutable object is shared by concurrent users.
- **Serializable payload.** Send only data the client needs for the first render. Functions, class instances, `Map`/`Set` without a codec, and secrets do not serialize safely.
- **Deterministic first render.** The client must start from the same values as the server. Do not read `localStorage`, `window`, the current time or randomness during render.
- **Safe embedding.** Escape serialized JSON so `</script>` and HTML-significant characters cannot break out of the document.

A generic per-request factory:

```ts
// server and client both call this, but each gets its own instance
export function createRequestState(initial: { user: UserView; filters: Filters }) {
  const queryClient = createQueryClient();
  const uiStore = createUiStore({ filters: initial.filters });
  return { queryClient, uiStore, user: initial.user };
}
```

Pass the instance through framework context or a request-scoped provider. Do not export a singleton from the module.

## 5. Hydration sequence

1. Server resolves the data needed for the initial view.
2. Server renders with that data and serializes the minimal payload.
3. Client creates its store/cache from the payload, not from defaults.
4. Client hydrates the same tree; the first render matches.
5. Client may then revalidate, subscribe to live updates or read browser-only preferences.
6. Persisted state is rehydrated after mount if it would change the first render.

For a persisted client store under SSR, disable automatic hydration and call rehydration after mount; otherwise the first client render can differ from the server HTML. For query caches, dehydrate only settled, successful queries needed by the page; do not serialize pending promises or errors without a deliberate UI contract.

## 6. Framework notes

- **Next.js App Router / RSC:** keep server-only data on the server; pass a serializable DTO. Client providers must be marked as client components. A module-level store in a server module is a cross-request leak.
- **Next.js Pages Router:** hydrate per page with props; avoid a global store initialized at module import.
- **Remix/React Router loaders:** loader data is already a server cache; do not copy it into a client store unless a local edit needs to outlive navigation.
- **Astro, SvelteKit, Nuxt:** the same rules apply with framework-specific serialization. Use the framework's documented hydration boundary.

Consult `nextjs-frontend` and the framework's own skill for adapter APIs. This reference owns the state contract, not the framework syntax.

## 7. Leakage and privacy checks

- Create stores per request; verify with two concurrent requests using different users.
- Do not serialize tokens, password fields, full personal records or internal-only flags into the page.
- Scope cache keys and persisted drafts by user and tenant; purge on sign-out.
- Disable or redact devtools and server logs that would capture payloads.
- Treat server-rendered state as public to the browser: anything in the payload can be read.

## 8. Verification

| Scenario | Check |
|---|---|
| Initial load | Server HTML and first client render agree; no hydration warning |
| Two users, one process | Each response contains only its own user's data |
| Mutation | Cache updates or invalidates the intended keys; unrelated queries stay stable |
| Optimistic rejection | Previous value restored; dependent UI returns to a consistent state |
| Persisted store | First render uses server/default state; rehydration happens after mount |
| Serialization | Payload omits functions, secrets and non-serializable values; embedded JSON is escaped |
| Navigation | Back/Forward and reload do not resurrect another user's cached data |

Record the rendering mode and the commands used. A passing client build does not prove SSR correctness.

## Sources

- React documentation, `hydrateRoot`, *Server React DOM APIs* and *You Might Not Need an Effect* (React 19.3), accessed 2026-12-07: https://react.dev/reference/react-dom/client/hydrateRoot
- Zustand documentation, *SSR and hydration* and *persist* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/learn/guides/ssr-and-hydration.html
- TanStack Query v5 documentation, *SSR*, *Hydration* and *Query Keys*, accessed 2026-12-07: https://tanstack.com/query/latest/docs
- Redux Toolkit documentation, *RTK Query* and *Server Side Rendering*, accessed 2026-12-07: https://redux-toolkit.js.org/
- Next.js documentation, *Server and Client Components* and *Hydration*, accessed 2026-12-07: https://nextjs.org/docs
- MDN, `Window.localStorage` and `Window.sessionStorage`, accessed 2026-12-07: https://developer.mozilla.org/
