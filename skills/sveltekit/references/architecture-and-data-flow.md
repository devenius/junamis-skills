# Architecture and data flow

## When to load this reference

Load when mapping a SvelteKit feature across routes, `load` boundaries, actions and rendering modes, or when reviewing whether a design places each responsibility in the right file.

## Route anatomy

| File | Owns | Runs where |
|---|---|---|
| `+page.svelte` | Markup and the `data`/`form` props for one URL | Browser (and server for SSR) |
| `+page.js` | Universal `load`, page options | Server during SSR; browser during hydration and navigation |
| `+page.server.js` | Server `load`, `actions`, page options | Server only |
| `+layout.svelte` | Shared shell and nested slot content | Both |
| `+layout.js` / `+layout.server.js` | Shared `load` and inherited options | Universal / server only |
| `+server.js` | HTTP endpoint (`GET`, `POST`, ...) | Server only |
| `+error.svelte` | Nearest error boundary UI | Both |
| `hooks.server.js` | `handle`, `handleError`, request-wide concerns, `locals` | Server only |
| `hooks.client.js` | Client-side `handleError` and initialization | Browser only |

Route groups `(app)` organize files without changing the URL. Dynamic `[id]`, optional `[[id]]` and rest `[...rest]` segments feed `params`. Matchers validate params and are declared in configuration.

## Data-flow rules

1. **Server before universal for private data.** Database, secrets and per-user authorization belong in `+page.server.js` or `+layout.server.js`. Universal `load` is for data that may safely reach the browser.
2. **`await parent()` is a dependency, not a default.** Layout and page loads run concurrently. Call `parent()` only when the child needs the parent result; it also makes the child rerun when the parent does.
3. **Serialize DTOs.** A server `load` result is serialized to the client. Return plain data, omit internal fields and never return class instances, functions or secrets.
4. **Actions own mutations.** Validate, authorize and mutate inside the action; return `fail(status, data)` for field errors and redirect after success. A form works without JavaScript; `use:enhance` upgrades it.
5. **Dependencies are tracked, not guessed.** `load` reruns when it reads `params` or `url` properties that changed, when `await parent()` reruns, or when `fetch`/`depends` targets are invalidated. Server loads do not automatically depend on fetched URLs.
6. **Endpoints are a public surface.** `+server.js` handlers need the same authorization and validation as actions, and should set explicit status codes and content types.

## Rendering decision

For each route record:

- Is the content identical for every user at build time? If yes, `prerender` is a candidate.
- Does it need per-request data, cookies or authorization? If yes, it must not be prerendered.
- Does it need server HTML for SEO or first paint? If yes, keep `ssr`.
- Does it need client JavaScript at all? If not, consider `csr = false` (no JS shipped).
- What does the adapter support? Static adapters forbid dynamic routes; platform adapters constrain streaming and long-running work.

## Boundary map

Trace one request end to end:

```text
URL -> hooks.server handle -> route match -> layout load (server/universal)
    -> page load (server/universal) -> authorization checks -> render (SSR/prerender/CSR)
    -> hydrate -> client navigation -> invalidate/refreshAll -> form action -> redirect/response
```

Mark only the boundaries the task changes. For each, name the file that owns it and the child skill that details it: `sveltekit-frontend` for UI composition, `sveltekit-backend` for server data and actions, `sveltekit-rendering` for render modes and invalidation, `sveltekit-deployment` for adapter and environment.
