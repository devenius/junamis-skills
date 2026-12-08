# Navigation and state

## When to load this reference

Load when links, programmatic navigation, URL-driven UI, scroll/focus behavior or client state ownership are part of the task.

## Links

```svelte
<a href="/blog/{post.slug}">{post.title}</a>
```

SvelteKit intercepts same-origin links and performs client-side navigation: it runs the target's `load` functions and swaps the page without a full reload.

Link options (attributes on `<a>` or a container):

| Option | Effect |
|---|---|
| `data-sveltekit-preload-data` | Preload the target's data on hover/touch |
| `data-sveltekit-preload-code` | Preload code without data |
| `data-sveltekit-reload` | Force a full-page reload |
| `data-sveltekit-noscroll` | Keep scroll position |
| `data-sveltekit-keepfocus` | Keep focus instead of resetting it |

Set defaults in `app.html` (for example `data-sveltekit-preload-data="hover"`). Use `rel="external"` for links that should leave the app.

## Programmatic navigation

```ts
import { goto, invalidate, refreshAll } from '$app/navigation';

await goto('/dashboard', { replace: true });        // Kit 2: replaceState: true
await goto('/search?q=kitty', { reset: false });    // Kit 2: keepFocus + noScroll
await goto('/modal', { shallow: true, state: { from: 'list' } });
```

- `goto` resolves when navigation completes and rejects when it fails or the URL is not a route.
- Shallow routing updates the URL and `page.state` without running `load`. In Kit 3 use `goto(url, { shallow: true, state })`; `pushState`/`replaceState` are deprecated.
- `invalidate(url)` reruns loads that depend on a URL or custom identifier; `refreshAll()` reruns every load and active query (and, unlike deprecated `invalidateAll`, does not reset `page.state`).

## Reading page state

```svelte
<script lang="ts">
  import { page } from '$app/state';
  let { data } = $props();
</script>

<p>{page.url.pathname}</p>
```

In Kit 3, `page` comes from `$app/state`; `$app/stores` was removed. In older projects it comes from `$app/stores` as a store (`$page`). Check the version.

Useful fields: `url`, `params`, `route`, `status`, `error`, `data`, `form`, `state`.

## What belongs in the URL?

Put a value in the URL when the user would expect to reload, bookmark, share or use back/forward and see the same view:

- filters, sort, search, pagination, tabs, selected id, modal state.

Keep in component state when it is ephemeral and local:

- draft text, hover, open dropdown, unsaved wizard step.

Keep in server data when it is authoritative and per-request:

- session, permissions, records.

Rule: one source of truth. If a filter lives in the URL, derive the list from `page.url`, not from a parallel store.

## Navigation lifecycle

```ts
import { beforeNavigate, afterNavigate } from '$app/navigation';

beforeNavigate(({ to, cancel, type }) => {
  if (dirty && !confirm('Discard changes?')) cancel();
});

afterNavigate(({ from, to, type }) => {
  // reset scroll, close menus, refocus
});
```

- `beforeNavigate` runs before the new route loads; `cancel()` aborts.
- `afterNavigate` runs after the DOM update; use it to reset state that should not survive navigation.
- `onNavigate` handles view transitions.

## Scroll and focus

Kit resets scroll and focus on navigation by default. Override with link options or `goto` options. For accessibility, ensure the new heading receives focus or the page announces the change; do not defeat focus management without a replacement.

## Common mistakes

| Mistake | Consequence | Fix |
|---|---|---|
| Store copy of URL filter | Two sources drift | Derive from `page.url` |
| `window.location = url` for internal links | Full reload, lost state | Use `goto` or `<a>` |
| Reading `page` during SSR for browser-only values | Mismatch | Guard or move to mount |
| Using `pushState` without a server route | 404 on refresh | Use a real route or shallow routing with a base route |
| Forgetting `replaceState` for redirects | Back button loops | Replace history |
| Assuming layout load reruns on navigation | Stale auth/data | Check invalidation and `parent()` |
