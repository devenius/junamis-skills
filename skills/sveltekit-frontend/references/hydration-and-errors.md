# Hydration and errors

## When to load this reference

Load when the browser console reports a hydration mismatch, the UI flickers or changes after load, an error renders in the wrong place, or a page must work without JavaScript.

## What hydration is

SvelteKit renders the route on the server to HTML. The browser then runs the same components to attach event handlers and take over. For hydration to succeed, the browser's first render must match the server's markup. If it does not, Svelte warns and may re-render, throwing away state or causing a flash.

## Diagnosing a mismatch

1. Reproduce in a clean browser profile (extensions can mutate the DOM).
2. Read the warning: it names the element or text that differs.
3. Compare the SSR HTML (`curl` the URL) with the client render.
4. Classify the cause:

| Cause | Example | Fix |
|---|---|---|
| Non-deterministic value | `Date.now()`, `Math.random()`, `crypto.randomUUID()` in render | Compute on the server, derive from data, or render after mount |
| Locale/time formatting | `toLocaleString()` differing between server and browser | Format on the server or after mount with a fixed locale |
| Browser-only read | `window.innerWidth`, `localStorage`, `matchMedia` during init | Move to `onMount`/`$effect`; guard with `browser` from `$app/env` |
| Invalid HTML | `<div>` inside `<p>`, nested `<a>`, table rows outside a table | Fix the markup; the parser rewrites it |
| Data changed between SSR and client | Time-sensitive fetch or mutated cache | Make the data stable or re-fetch deliberately |
| Extension injection | Password manager, translation | Test clean; do not "fix" for the extension |

Do not silence the warning. A mismatch often hides a real correctness bug.

## Browser-only code

```svelte
<script>
  import { onMount } from 'svelte';
  import { browser } from '$app/env';

  let width = $state(0);
  onMount(() => { width = window.innerWidth; });
</script>

{#if browser && width > 768}<aside>...</aside>{/if}
```

`$app/environment` is the older module name; Kit 3 renamed it `$app/env`. Guard at import time too: a module that touches `document` at top level breaks SSR even if the component is guarded.

## Error boundaries

```text
src/routes/
  +error.svelte            fallback for the root
  (app)/
    +error.svelte          catches errors in (app) subtree
    dashboard/
      +page.server.js      load/actions may throw error(404, 'Not found')
```

```js
// +page.server.js
import { error } from '@sveltejs/kit';

export function load({ params }) {
  const item = find(params.id);
  if (!item) error(404, 'Item not found');
  return { item };
}
```

```svelte
<!-- +error.svelte -->
<script lang="ts">
  import { page } from '$app/state';
</script>

<h1>{page.status}</h1>
<p>{page.error?.message}</p>
<a href="/">Go home</a>
```

- `error(status, message)` throws an expected HTTP error handled by the nearest boundary.
- An error in a `+layout` is caught by the parent boundary, not its own `+error.svelte`.
- `handleError` (in `hooks.server.js`/`hooks.client.js`) logs unexpected errors and returns a safe message. In Kit 3 it receives all errors and can influence the status code. Never return stack traces, secrets or internal ids.
- `src/error.html` is the last-resort page when the app itself fails to render.
- Distinguish expected states (404, 403, validation) from exceptional ones (a thrown error). Model expected ones as values or `error()` with a clear message.

## No-JavaScript behavior

Test with JavaScript disabled when the page claims progressive enhancement:

- forms still submit and show server-rendered errors;
- links do full-page navigation;
- `csr = false` ships no JavaScript at all: scripts are removed, forms cannot be enhanced, and links are browser-native. `{#if browser}` blocks never become interactive.

## Review checklist

- [ ] No hydration warning in a clean profile on each changed route.
- [ ] Browser-only access is guarded in both components and modules.
- [ ] Error boundary is at the right level and shows a usable message and exit.
- [ ] Unexpected errors are logged server-side and sanitized client-side.
- [ ] No-JS path works where claimed.
- [ ] `page.status` and `page.error` are used, not a hand-rolled duplicate.
