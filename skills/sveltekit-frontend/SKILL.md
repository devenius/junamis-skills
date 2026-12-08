---
name: sveltekit-frontend
description: "Use for the UI layer of a SvelteKit app: composing layouts and pages, consuming load data in components, enhancing forms with use:enhance, managing navigation and URL state, designing error boundaries, and diagnosing hydration mismatches. It covers how +page and +layout files nest, which data prop reaches which component, and how a progressive form behaves with and without JavaScript; it defers Svelte component syntax to svelte* and shared UI method to frontend*."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sveltekit
  category: full-stack
  kind: capability
---

# SvelteKit frontend

## Purpose and activation

Own the interface layer of a SvelteKit app: how layouts and pages compose, how `load` results reach components, how forms are progressively enhanced, how navigation and URL state stay coherent, where errors render, and why hydration mismatches happen.

The outcome is a UI change that respects the route hierarchy, uses one source of truth for each value, works without JavaScript where it claims to, renders errors in the right boundary, and hydrates without mismatch.

Activate when:

- a task adds or restructures `+layout.svelte` / `+page.svelte` files or nested layouts;
- `data`, `form` or `page` from `load`/actions must be consumed correctly in a component;
- a form uses or should use `use:enhance`, `applyAction`, `deserialize` or pending/optimistic UI;
- navigation, links, `goto`, `pushState`/`replaceState`, or URL-driven filters are involved;
- an error should be shown by `+error.svelte` or an error boundary;
- the browser console reports a hydration mismatch or the UI flickers after load.

## When not to use

- `ssr`/`csr`/`prerender`/`trailingSlash`, streaming or invalidation semantics: use `sveltekit-rendering`.
- Server `load`, `+server.js`, hooks, `locals`, cookies or actions logic: use `sveltekit-backend`.
- Adapter, environment or deployment concerns: use `sveltekit-deployment`.
- A broad feature spanning all layers: start at `sveltekit`.
- Component contracts, runes, stores or reactivity: use `svelte` and `svelte-*`.
- Generic form, feedback, accessibility or design-system method: use `frontend` and `frontend-*`.
- Browser test harness and strategy: use `testing` and `testing-*`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `@sveltejs/kit`, `svelte`, `vite` from `package.json` and lockfile. Kit 3 pairs with Svelte 5 and Vite 8. |
| Config | `vite.config.*` with `sveltekit()` on Kit 3 (or `svelte.config.js` on old 2.x). Read `compilerOptions` and `experimental` flags. |
| Layout tree | Root `+layout.svelte`, nested layouts, route groups `(group)` and which pages they wrap. |
| Data shape | Each `load` return, its type from `$types`, and whether it is universal or server. |
| Forms | Every `<form>`: method, `action`, named action, `use:enhance` or not, and how `form` is rendered. |
| Navigation | `<a>` vs `goto`, `data-sveltekit-*` link options, `$app/state` `page`, and any `pushState`/`replaceState` |
| Error handling | `+error.svelte` files, `src/error.html`, `handleError`, and whether errors are expected or exceptional. |
| State | URL state, component state, context, stores; identify the existing source of truth. |
| UI system | Component library, styling, tokens, icon and form primitives. Do not add a second library. |
| Toolchain | TypeScript, `svelte-check`, lint, unit/component tests, Playwright, and the exact CI commands. |
| Acceptance | The observable interaction and the evidence that proves it. |

If the Kit or Svelte major cannot be established, stop before naming APIs.

## Workflow

1. **State the outcome.** What the user sees and does, and how it will be observed.
2. **Discover.** Fill the table; capture a baseline check and screenshot or test.
3. **Map the hierarchy.** Draw layout → page → components, and mark where each `load` result is consumed.
4. **Choose ownership per value.** URL, `load` data, component state, context or server form result. One owner each.
5. **Plan the slice.** Include loading, empty, error, unauthorized and success states.
6. **Implement the smallest change.** Preserve existing conventions; do not restructure unrelated layouts.
7. **Verify.** Run project checks plus the interaction test; confirm SSR and hydration paths.
8. **Report.** Evidence, unverified assumptions, residual risk.

## Layout and page composition

- `+layout.svelte` receives `data` from `+layout.js`/`+layout.server.js` and renders children through `{@render children()}` in Svelte 5 (slots in legacy).
- Layout `load` wraps every child page. Data merges down: a page sees its own `data` plus the layout's, with page values taking precedence on key collisions.
- Keep layouts for genuine shell concerns (chrome, session, breadcrumbs). Do not push page-specific data into a root layout.
- A `+layout.server.js` that guards auth does not run on every client-side navigation between children; do not treat it as a per-request gate. Use `handle` or a check in each protected server load.
- `+error.svelte` catches errors from its nearest subtree; an error thrown in a layout renders in the parent's boundary.

## Consuming load data

```svelte
<script lang="ts">
  import type { PageProps } from './$types';
  let { data, form }: PageProps = $props();
</script>

<h1>{data.title}</h1>
{#if form?.errors?.email}<p>{form.errors.email}</p>{/if}
```

- Type props with generated `$types` (`PageProps`, `LayoutProps`).
- `data` updates in place when `load` reruns; the component is not recreated, so internal state persists. Reset it deliberately (a `{#key}` block or `afterNavigate`) when needed.
- `form` carries the action result (including `fail` data); `page` from `$app/state` carries `url`, `status`, `error` and `state`.
- Do not copy `data` into a store and keep both; derive from `data` or the URL.

## Progressive enhancement

- A plain `<form method="POST">` posts to the page's default action and works without JavaScript.
- `use:enhance` upgrades it: intercepts submit, applies the action result, updates `form`/`page`, and resets focus/scroll like native navigation.
- `use:enhance` with a callback (`({ result, update, formData }) => {...}`) allows optimistic UI, custom error display and pending states. Return `update()` to apply the default behavior.
- `applyAction(result)` applies an action result manually; `deserialize` parses serialized data.
- In Kit 3, an enhanced form whose `action` points at another page navigates there, matching native behavior.
- Always keep server-side validation and authorization; enhancement changes the transport, not trust.

## Navigation and state

- Use `<a href>` for navigation; Kit intercepts same-origin links. `data-sveltekit-preload-data`, `-preload-code`, `-reload` and `-noscroll` tune behavior.
- `goto(url, options)` for programmatic navigation. In Kit 3, shallow routing uses `goto(url, { shallow: true, state })`; `pushState`/`replaceState` are deprecated.
- URL is state for filters, pagination, tabs and search that should survive reload and back/forward. Read it from `page.url` and update with links or `goto`.
- `beforeNavigate`/`afterNavigate` for guards and cleanup; `onNavigate` for client-side transitions.
- Do not keep a store and the URL as two copies of the same filter.

## Error boundaries

- Expected failures (404, 403, validation) should be values or `error(status, message)` in `load`/actions, rendered by `+error.svelte` or form errors.
- Unexpected failures go through `handleError` for logging and return a safe message; never leak stack traces or secrets to the client.
- Design the error page: status, human message, a way back, and no broken layout.
- Distinguish a route error boundary from a component-level `{#await}`/`{#if error}` state.

## Hydration pitfalls

Hydration runs the component again in the browser and compares it with server HTML. Mismatches come from:

- `Date.now()`, `Math.random()`, locale-dependent formatting or generated ids computed during render;
- reading `window`, `document`, `localStorage` or media queries during initialization instead of in `onMount`/`$effect`;
- invalid HTML nesting (a `<div>` inside `<p>`, block inside `<a>` patterns the parser rewrites);
- data that changed between the SSR response and the client load;
- browser extensions mutating the DOM before hydration (test in a clean profile).

Fixes: derive stable ids from server data, format dates on the server or after mount, gate browser-only markup behind a mounted flag, and fix the markup rather than suppressing the warning.

## Correctness, security and operations

- **Server is the trust boundary.** Client-side hiding is not authorization; the load or action must enforce it.
- **DTO discipline.** Render only fields the user may see; do not pass internal objects into the page.
- **No-JS contract.** If a page claims progressive enhancement, test it with JavaScript disabled.
- **Accessibility survives Kit.** Preserve labels, names, focus order and keyboard behavior across navigation and enhanced forms. Managed focus on navigation is a feature, not an accident.
- **Avoid waterfalls.** Parallel loads and `await parent()` only when needed.
- **Version-dependent:** `$props`/`{@render children()}` (Svelte 5), `$app/state` vs removed `$app/stores`, `refreshAll` vs `invalidateAll`, `#lib` vs `$lib`, and `use:enhance` behavior in Kit 3.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Layout data duplicated in a store | Remove the copy; derive from `data` or the URL |
| Auth assumed from layout load on client navigation | Move the check to `handle` or each protected server load |
| Form stays on the old page or loses focus | Check `use:enhance` and the form `action`; Kit 3 navigates for cross-page actions |
| Action errors not shown | Return `fail(status, data)` and render `form` fields |
| Page flickers or warns after load | Find the non-deterministic render value; stabilize or move it after mount |
| `window is not defined` | Move browser access into `onMount`/`$effect` or guard with `browser` from `$app/env` |
| Nested layout data missing | Check key collisions and that the parent `load` runs before the child's `parent()` |
| Enhanced form bypasses validation | The action, not the UI, must validate and authorize |
| Error page renders inside broken layout | Move the boundary up or make the layout resilient |
| Blocked by unknown version or missing reproduction | Report `blocked` with the missing evidence |

## Verification and completion criteria

```bash
pnpm exec svelte-check --tsconfig ./tsconfig.json
pnpm exec vite build
pnpm test                 # or the project's component runner
pnpm exec playwright test # if present
```

Add: an interaction test for the changed UI, a no-JS form submission check, an SSR-vs-hydration console check on the route, and an accessibility scan of the changed view.

Complete when:

- Kit/Svelte versions and the layout tree are recorded;
- every changed value has one owner and the data path is explicit;
- loading, empty, error, unauthorized and success states are handled;
- the form works without JavaScript where claimed, and server validation is intact;
- no hydration warning remains in a clean browser;
- checks ran and results are reported;
- residual risk and unverified assumptions are listed.

## Related first-party skills

- `sveltekit` and `sveltekit-rendering`, `sveltekit-backend`, `sveltekit-deployment` for the family and adjacent concerns.
- `svelte` and `svelte-*` for component, rune, store and testing detail.
- `frontend` and `frontend-*` for forms, feedback, navigation, accessibility and design-system method.
- `testing` and `testing-*` for strategy and browser tests.
- `typescript` for prop and payload typing.

## External recommendations

None. `catalog/external-skills.yaml` has no SvelteKit-specific entry; do not invent one. Use official documentation and project conventions.

## Sources

- SvelteKit documentation: loading data, form actions, page options, link options, errors. https://svelte.dev/docs/kit/load (accessed 2026-12-08).
- Svelte documentation: components, props, snippets and lifecycle. https://svelte.dev/docs/svelte/overview (accessed 2026-12-08).
- SvelteKit 3 migration guide. https://svelte.dev/docs/kit/migrating-to-sveltekit-3 (accessed 2026-12-08).

Versions and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Layouts and pages](references/layouts-and-pages.md) | Composing nested layouts, consuming load data, structuring a route's UI |
| [Forms and enhancement](references/forms-and-enhancement.md) | Building or reviewing a form, `use:enhance`, pending/optimistic UI, validation display |
| [Navigation and state](references/navigation-and-state.md) | Links, `goto`, URL state, before/after navigate, avoiding duplicated state |
| [Hydration and errors](references/hydration-and-errors.md) | Diagnosing a mismatch, designing error boundaries, no-JS behavior |
| [Sources](references/sources.md) | Verifying a version, page or API claim with dated evidence |
