# Invalidation and dependencies

## When to load this reference

Load when data is stale after a mutation, when a `load` runs more often than expected, or when designing how a page refreshes after a form action or client event.

## How dependency tracking works

SvelteKit records what each `load` reads and reruns it only when one of those dependencies changes:

| Dependency | Tracked when |
|---|---|
| `params.x` | The property is read and its value changes |
| `url.pathname`, `url.search`, etc. | The property is read and changes |
| `url.searchParams.get/has/getAll('x')` | The specific parameter changes |
| `fetch(url)` (universal load) | That URL is invalidated |
| `depends('id')` | That identifier is invalidated |
| `await parent()` | The parent load reruns |
| `refreshAll()` | Always |

Important limits:

- Server `load` does not automatically depend on a fetched URL, to avoid leaking secrets to the client.
- Tracking stops when `load` returns; reads inside nested promises are not tracked.
- Accessing `url.search` tracks all search params; accessing one param tracks only that one.
- `untrack(fn)` opts out deliberately.

## Manual invalidation

```ts
import { invalidate, refreshAll } from '$app/navigation';

await invalidate('app:user');            // rerun loads depending on this id
await invalidate('/api/items');          // rerun loads depending on this URL
await invalidate(url => url.pathname.startsWith('/items'));
await refreshAll();                     // rerun every load and active query
```

- `invalidate(url)` reruns all loads that depend on the URL or custom identifier.
- `refreshAll()` reruns every load; in Kit 3 it replaces deprecated `invalidateAll` and does not reset `page.state`.

## Declaring dependencies

```js
// +page.js
export async function load({ depends, fetch }) {
  depends('app:items');
  const items = await fetch('/api/items').then(r => r.json());
  return { items };
}
```

Use `depends` when a custom API client bypasses `fetch`, or when you want a stable semantic key (`app:items`) rather than a URL. Identifiers must be URI-shaped: a URL or `scheme:value` with a lowercase scheme.

## Rerun matrix

```text
navigate /items/1 -> /items/2     param changed -> page load reruns
?sort=name -> ?sort=date          searchParam read -> reruns
?x=1 -> ?x=1&y=2                 only x read -> does not rerun
action returns data              form/page updated; load may not rerun
invalidate('app:items')          loads depending on it rerun
refreshAll()                     all loads rerun
```

## After a mutation

Choose one:

1. **Return fresh data from the action** (simplest, no extra request).
2. **Invalidate the exact dependency** (`invalidate('app:items')`).
3. **Optimistic update** in the UI, reconciled with the action result.
4. **`refreshAll()`** only when many unrelated loads must refresh.

Prefer 1 or 2. Blanket refresh hides missing dependency design and increases latency.

## Avoiding over-reruns

- Read only the URL properties you need.
- Do not call `await parent()` unless the child needs the parent result.
- Split a large layout load into smaller ones so unrelated pages are not rerun.
- Use `untrack` for values that should not trigger a rerun, and comment why.
- Keep per-request data out of module scope.

## Authentication implications

Layout loads do not run on every client-side navigation between child routes. Do not rely on a `+layout.server.js` auth check alone. Use the `handle` hook for broad protection and a check in each protected server `load` or action.

## Verification

- Write a test: load a page, mutate data, trigger invalidation, assert the UI shows the new value.
- Log reruns in development and confirm the count matches the dependency design.
- Navigate between params and confirm only the intended load reruns.
- Confirm `refreshAll` does not wipe `page.state` (Kit 3) if shallow state matters.

## Cautions

- Invalidating a URL reruns every load depending on it; be precise.
- A server load that reads a database directly has no automatic dependency; add `depends`.
- Rerunning a load updates `data` in place; component state persists. Reset it in `afterNavigate` or with `{#key}` if needed.
