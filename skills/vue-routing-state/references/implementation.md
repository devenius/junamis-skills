# Vue routing and state implementation guide

## When to load this reference

Load when designing a route tree, moving a value between URL and store, structuring Pinia/Vuex, planning SSR hydration, or defining cache invalidation.

## Route-tree template

```text
/                         layout, public
  /login                  public, redirect if already authenticated
  /app                    requires session (UX guard)
    /dashboard            index
    /orders               list: q, status, sort, page in query
      /:id                detail: id in params
      /:id/edit           requires permission (server-enforced)
    /admin                requires role (UX) + API authorization
      /users
  /403                    authenticated but forbidden
  /404                    catch-all, real 404 status where SSR
```

For each record, write: name, path, params, query contract, meta (`requiresAuth`, roles, title, layout), lazy boundary, guards, error and loading behavior.

## State-owner matrix

| Value | URL | Store | Component | Server payload |
|---|---|---|---|---|
| Search/filter/sort/page that must be shared | Yes | Derived only | No | Initial value |
| Session, roles, tenant | No | Yes | Read-only | Hydrated |
| Selected row, modal, draft text | No | No | Yes | No |
| Entity list/detail | Maybe the id | Cache with key | Local UI | Yes |
| Theme, locale | Maybe | Yes plus persistence | No | Hydrated |
| Derived total/badge | No | Getter | No | No |

Rules:

- Exactly one writer per value. If the URL is the owner, the store derives. If the store is the owner, the URL mirrors only when shareability is required, and the mirror is one-way.
- Do not store what can be derived.
- Do not put sensitive values in the URL.
- Do not keep server data in two places without a cache policy.

## Guard decision table

| Need | Where | Notes |
|---|---|---|
| Session presence for a group of routes | Global `beforeEach` | Fast check; redirect to login with a validated return path |
| Role or feature check | Per-route `beforeEnter` or meta in the global guard | UX only; the API enforces |
| Fetch data before render | Per-route guard or in-component loader | Prefer component loading state for slow data |
| Unsaved changes | In-component `beforeRouteLeave` | Return a cancel or open a confirm dialog |
| Redirect after login | Login route or guard | Validate return URL against an allowlist |
| Title and analytics | Global `afterEach` | Side effects after successful navigation |

Guard style depends on the major:

```js
// Vue Router 4+ style: return false, a route location, or true.
beforeEach(async (to) => {
  if (!to.meta.requiresAuth) return true;
  if (await hasSession()) return true;
  return { name: 'login', query: { redirect: to.fullPath } };
});

// Vue Router 3 style: call next exactly once.
beforeEach((to, from, next) => {
  if (!to.meta.requiresAuth) return next();
  hasSession().then(ok => ok ? next() : next({ name: 'login' }));
});
```

Confirm which major is installed. Do not mix `next` and return values in one guard.

## Navigation failure handling

```js
const failure = await router.push(target);
if (isNavigationFailure(failure)) {
  if (isNavigationFailure(failure, NavigationFailureType.aborted)) { /* a guard returned false */ }
  else if (isNavigationFailure(failure, NavigationFailureType.cancelled)) { /* a newer navigation won */ }
  else if (isNavigationFailure(failure, NavigationFailureType.duplicated)) { /* already at the target */ }
}
// A guard that throws rejects the push promise with the error; catch it separately.
```

A lazy chunk that fails after a deployment should offer reload or a fallback. A cancelled navigation is normal and should not surface an error.

## Pinia store template

```ts
export const useOrders = defineStore('orders', () => {
  const items = ref<Order[]>([]);
  const status = ref<'idle' | 'loading' | 'success' | 'error'>('idle');
  const error = ref<Error | null>(null);
  const total = computed(() => items.value.reduce((n, o) => n + o.total, 0));

  async function load(signal?: AbortSignal) {
    status.value = 'loading';
    error.value = null;
    try {
      items.value = await api.orders(signal);
      status.value = 'success';
    } catch (e) {
      if (!signal?.aborted) {
        error.value = e as Error;
        status.value = 'error';
      }
    }
  }

  function reset() {
    items.value = [];
    status.value = 'idle';
    error.value = null;
  }

  return { items, status, error, total, load, reset };
});
```

- Actions own mutations and side effects; getters stay pure.
- Expose a `reset` for setup stores, since `$reset` may not apply.
- Use `storeToRefs` when destructuring a store in a component.
- Keep request cancellation and stale-result handling in the action.

## SSR isolation checklist

- [ ] App, router, store and any request context created inside the request handler.
- [ ] No module-level mutable store or router.
- [ ] Initial route resolved from the request URL on the server.
- [ ] Only serializable, non-secret state sent in the payload.
- [ ] Client restores state before the first render.
- [ ] Browser storage guarded by `import.meta.env.SSR` or an equivalent check.
- [ ] Two-request test with different users asserts no leakage.
- [ ] Error and 404 routes produce the correct status in SSR.

## Cache and invalidation rules

- Private data is keyed by user/tenant and cleared on logout.
- After a mutation, invalidate the affected entity and list by explicit key or tag.
- keep-alive keeps component instances: key routed views by entity id when they must remount.
- Define stale-while-revalidate behavior and show stale/loading state.
- Do not rely on a full page reload as the invalidation strategy.
- Bound caches and evict; an unbounded map is a leak.

## Migration notes

Vue Router 3 to 4/5:

- `mode: 'history'` becomes `createWebHistory()`; hash becomes `createWebHashHistory()`.
- `next()` remains supported in v4 but return values are the newer style. Convert guards carefully and keep tests.
- `router.match`/`addRoutes` and removed APIs need direct equivalents; check the installed major's migration guide.
- `$route`/`$router` access in templates remains, but Composition API uses `useRoute`/`useRouter`.

Vuex to Pinia:

- Mutations disappear; actions mutate.
- Modules become stores; map helpers become direct store access or `storeToRefs`.
- Preserve behavior with tests before deleting the old store.
- Decide persistence and SSR plugin behavior explicitly.

## Verification recipes

- Guard test: allowed, unauthenticated, forbidden, and direct-URL entry.
- Redirect test: login returns to a safe path and rejects an external URL.
- URL test: query round-trips, defaults normalize, back/forward restores.
- Store test: fresh store per test, action success/failure, reset on logout.
- SSR test: two requests, different users, no cross-contamination and matching markup.
- Chunk failure: simulate a rejected dynamic import and assert the fallback.
- Accessibility: title changes and focus moves after navigation.
