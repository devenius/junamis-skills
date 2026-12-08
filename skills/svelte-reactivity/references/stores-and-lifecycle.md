# Stores, context and lifecycle

## When to load this reference

Load when deciding where shared state lives, how it is cleaned up, or how to keep it request-scoped under SSR.

## Ownership table

| Scope | Owner | Example |
|---|---|---|
| One component | `$state` / `let` | Form input draft |
| Parent and children | Props / bindable props | Selected tab |
| Subtree coordination | Context | Field registration in a form |
| App-wide client state | Module store | Theme, feature flags |
| Per-request data | `load`, context or a request-scoped factory | Current user, tenant |
| URL state | Router/search params | Filters, pagination |
| Server cache | Framework data layer | Fetched product list |

Rule: the narrowest owner that satisfies the requirement. A store is not a default.

## Store contracts

```js
import { writable, derived, get } from 'svelte/store';

const count = writable(0);            // set, update, subscribe
const double = derived(count, $c => $c * 2);

const unsubscribe = count.subscribe(v => console.log(v));
unsubscribe();                       // mandatory outside a component
```

- `subscribe` must return an unsubscribe function; that is the whole store contract.
- `$store` auto-subscription is component-only and cleans up on destroy.
- Derived stores compose; avoid duplicating the same derivation in components.
- Custom stores wrap an async source and expose `loading`, `error` and `data` deliberately.

## Context

```js
// parent
import { setContext } from 'svelte';
const key = Symbol('tabs');
setContext(key, { register, active });

// child
import { getContext } from 'svelte';
const tabs = getContext(key);
```

- Context is scoped to the component tree and to each SSR request.
- Use a symbol key to avoid collisions.
- Context is not automatically reactive: pass a store or getter, or read at use time.
- Destructuring `getContext()` once freezes the values you took.

## Lifecycle

| Hook | Runs | Use for |
|---|---|---|
| `onMount` | Browser, after mount | DOM setup, subscriptions that need the DOM |
| `onDestroy` | Before destroy | Unsubscribe, clear timers, cancel requests |
| `tick` | After pending updates | Awaiting DOM after state change |
| `$effect` | After DOM update, re-runs | External sync with cleanup |
| `$effect.pre` | Before DOM update | Pre-paint measurement |
| `beforeUpdate`/`afterUpdate` | Legacy | Prefer effects in Svelte 5 |

## Async state recipe

```js
let query = $state('');
let result = $state({ status: 'idle', data: null, error: null });

$effect(() => {
  const controller = new AbortController();
  const q = query;
  result = { status: 'loading', data: null, error: null };
  fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
    .then(r => r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))
    .then(data => { result = { status: 'success', data, error: null }; })
    .catch(error => {
      if (error.name !== 'AbortError') result = { status: 'error', data: null, error };
    });
  return () => controller.abort();
});
```

The cleanup cancels stale requests. Always model loading, empty, error and success.

## SSR isolation checklist

- No user or request data in module scope.
- Browser globals only inside `onMount` or guarded branches.
- Stores created per request, or context-scoped, when they hold request data.
- Serialization uses `$state.snapshot` where needed.
- Initial values are hydration-safe (no time, random or client-only values on first render).
- A test renders two requests with different data and asserts no bleed.

## Cleanup checklist

- Every `subscribe` has an unsubscribe.
- Every `setInterval`/`setTimeout` is cleared.
- Every `addEventListener` is removed.
- Every fetch has an abort path.
- Effects return cleanup when they create resources.
- Tests use fake timers and assert teardown.
