---
name: nuxt-frontend
description: "Use for the Vue-facing half of a Nuxt app: pages and file-based routes, layouts and route middleware, components and auto-imports, useState and composables, NuxtLink navigation, error.vue and NuxtErrorBoundary, and hydration mismatches. It handles Nuxt conventions and their interaction with Vue semantics, while deferring pure Vue reactivity, shared UI method and server-side data or Nitro work to the matching skill."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nuxt
  category: full-stack
  kind: capability
---

# Nuxt frontend

## Purpose and activation

Build or debug the Vue-facing layer of a Nuxt application: what renders, what navigates, what state is shared, and what survives hydration. The outcome is a scoped change with a known Nuxt major and directory layout, an explicit owner for each piece of state, and a hydration-safe render verified in the project's own toolchain.

Activate when:

- pages, dynamic routes, nested routes or catch-all routes behave unexpectedly;
- layouts or route middleware are involved;
- a component is not auto-imported, is imported twice, or has the wrong name;
- `useState` or a custom composable is shared, leaked or reset at the wrong time;
- `NuxtLink`, `navigateTo` or `setPageLayout` navigation misbehaves;
- an error page, `createError`, `clearError` or `NuxtErrorBoundary` is in scope;
- a hydration mismatch warning or a client/server render difference needs a cause.

## When not to use

- Pure Vue reactivity, component contracts, slots, `v-model` or Vue Router internals: use `vue` and `vue-*`.
- Server routes, request validation, sessions or server middleware: use `nuxt-backend`.
- `useFetch`/`useAsyncData` keys, caching, payload, route rules or rendering modes: use `nuxt-data-rendering`.
- Presets, `.output`, assets or hosting: use `nuxt-deployment`.
- Generic layout, navigation, form, feedback or accessibility method: use `frontend` and `frontend-*`.
- A non-Nuxt Vue app: do not apply Nuxt conventions.

## Project discovery

| Area | Evidence |
|---|---|
| Nuxt major and layout | `nuxt` version; whether app files are under `app/` (Nuxt 4 default) or the root (Nuxt 3). |
| Vue version | `vue` in the lockfile; Nuxt 4.7.1 requires `^3.5.46`. |
| Pages | `app/pages/` presence, `pages: true`, `router.options.ts`, route manifest in `.nuxt`. |
| Layouts | `app/layouts/`, `NuxtLayout` in `app.vue`, `definePageMeta({ layout })`, route rule `appLayout`. |
| Middleware | `app/middleware/*.global.ts`, named middleware, inline `definePageMeta` middleware, plugin-added middleware. |
| Components | `app/components/` nesting and prefixes, `components.dirs`/`global`, `.client`/`.server` suffixes. |
| Auto-imports | `imports.dirs`, `imports.scan`, `imports.autoImport`, module-provided imports, generated `.nuxt/imports.d.ts`. |
| State | `useState` keys, Pinia stores, module-level singletons, cookie-backed state. |
| Errors | `app/error.vue`, `createError` call sites, `NuxtErrorBoundary`, `useError`. |
| Rendering | `ssr`, route rules, `experimental.ssrStreaming`, `ClientOnly` usage. |
| Commands | Dev, typecheck, lint, unit/component test, e2e and build scripts. |

If the Nuxt major or the source directory cannot be established, stop and ask for the lockfile entry or `nuxt.config.ts`.

## Workflow

1. **State the user-visible outcome.** One sentence: what the page should show or do.
2. **Discover.** Fill the table; open the nearest existing feature and follow its conventions.
3. **Classify.** New page, layout, middleware, component, composable, error path or hydration bug.
4. **Map state ownership.** For each value: local ref, `useState` key, Pinia store, URL, cookie, server payload or derived. Delete duplicates before adding code.
5. **Bound the rendering.** Note where it runs on the server vs the client, and what the initial HTML must contain.
6. **Implement the smallest slice.** Prefer existing patterns; do not restructure unrelated pages.
7. **Verify.** Typecheck, lint, the relevant tests, a request to the route with SSR on, and a client navigation. Inspect the hydration console.
8. **Report.** Artifact, evidence, unverified assumptions.

## Pages, layouts and middleware

- Pages are file-based. `app/pages/index.vue` maps to `/`; `[id].vue` is dynamic; `[...slug].vue` is a catch-all; nested folders create nested routes. Use the generated route manifest as truth rather than guessing from filenames.
- `app.vue` is the root. With pages, it must render `<NuxtPage />`. With layouts, wrap it in `<NuxtLayout>`.
- A layout needs a single root element and a `<slot />`; `default.vue` is used when no layout is named. Layout names are kebab-cased from the path.
- `definePageMeta` is compiled statically. It accepts literals and cannot reference local runtime variables. Use `setPageLayout` for dynamic layout changes.
- Route middleware runs on the server for the initial render and again on the client during hydration. It is navigation logic, not authorization.
- Return `navigateTo` or `abortNavigation` from middleware; do not use a `next()` callback. Use `to`/`from` arguments instead of `useRoute()` inside middleware.
- Global middleware runs in alphabetical filename order. Use numeric prefixes when order matters.
- `NuxtLink` prefetches and enables client navigation. Use it for internal routes; plain `<a>` for external or full reloads.

## Components, auto-imports and state

- Nuxt auto-imports components from `app/components`, composables from `app/composables` and utilities from `app/utils`, plus Vue APIs and Nuxt composables.
- Nested component folders become name prefixes. `components/base/Button.vue` is `BaseButton` unless `pathPrefix` is changed.
- `.client.vue` components render only after mount; `.server.vue` components render on the server and are hydrated as islands. Use them deliberately, not to silence an error.
- A composable that calls Nuxt composables must run in a Nuxt context (setup, plugin, middleware, server handler). Calling it outside loses the instance.
- `useState<T>('key', () => init)` is SSR-friendly shared state scoped to the request. It is not a replacement for a store, and it is serialized into the payload: never put secrets there.
- Module-level `ref` in an imported file is shared across requests on the server. Use `useState` or a per-request store instead.
- Clean up timers, listeners and subscriptions in `onUnmounted`/`onScopeDispose`; hydration and client navigation can unmount without a full reload.

## Error pages

- `throw createError({ status, statusText, message, fatal })` is the normal path. On the server it renders the error page; on the client it is non-fatal unless `fatal: true`.
- `app/error.vue` is a separate page load. Plugins may not be available; keep it self-contained and use `clearError({ redirect })` to recover.
- `NuxtErrorBoundary` catches component-tree errors and exposes an `#error` slot with `clearBoundaryError`. It does not catch `showError`, route middleware errors or `useFetch` failures returned in `error`.
- Do not render raw error messages or stack traces to users in production.

## Hydration

The first client render must match the server HTML. Common causes:

| Cause | Fix |
|---|---|
| `Date`, `Math.random`, locale formatting | `useState` seeded on the server, `NuxtTime`, or `ClientOnly` |
| `localStorage`, `window`, `document` in setup | Move to `onMounted`, use `useCookie`, or `ClientOnly` |
| Auth or theme read differently on each side | Cookie or server payload as the single source |
| A `$fetch` in setup that runs twice | Use `useFetch`/`useAsyncData` |
| A `.client` component rendered in a server-only branch | Check the template branch, not only the import |
| Invalid HTML nesting in a layout or page | Fix the markup; the browser repairs it and the DOM diverges |

Wrap only the non-SSR-safe part in `<ClientOnly>` with a meaningful fallback; do not wrap the whole page.

## Correctness, security and operations

- Middleware is UX. Enforce permissions on the server for every protected action.
- Payload and `useState` are readable by the client. Keep tokens and private values server-side.
- Keys in `v-for` must be stable; using an index across reordered data causes state to attach to the wrong row.
- Prefer accessible native elements; NuxtLink renders an anchor, and layout wrappers must preserve landmarks, headings and focus order.
- Lazy hydration (`hydrate-on-visible`, `hydrate-on-idle`) can defer interactivity; do not apply it to above-the-fold controls.
- Mark version-dependent advice: Nuxt 4 layout, `useLayout`, named views, lazy hydration and streaming behavior depend on the installed major.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Auto-import missing | Run `nuxt prepare`; check `imports.scan`; import explicitly; check for a module collision |
| Component name mismatch | Inspect the generated component types; rename the file or adjust `pathPrefix` |
| Middleware loop or hang | Log `to`/`from`; add a terminating condition; never redirect the target route to itself |
| `definePageMeta` value is undefined | Use a literal; move dynamic behavior to `setPageLayout` or a plugin |
| `useState` leaks between users | It should be request-scoped; check for module-level state or a cache outside the request |
| Hydration mismatch | Compare server HTML with the first client render; isolate non-deterministic values |
| Error page blank | Make `error.vue` independent of plugins; check `clearError` usage |
| Layout flashes on navigation | Ensure one root element per layout and page; check transitions |
| Blocked (unknown major, no route, no reproduction) | Report `blocked` with the missing evidence |

## Verification and completion criteria

```bash
node -p "require('nuxt/package.json').version"
pnpm exec nuxt typecheck
pnpm exec eslint .
pnpm test
pnpm build
```

Add the task-specific check: request the route with SSR on and inspect the HTML; navigate client-side to it; watch the browser console for hydration warnings during development; run an accessibility check when markup changed.

Complete when:

- the Nuxt major, layout and rendering mode are recorded;
- state ownership is explicit and duplicates are removed;
- server and client render paths are both exercised;
- no new hydration warning appears;
- authorization-relevant changes are backed by a server check;
- checks ran and results are reported, with unverified assumptions listed.

## Related first-party skills

- `nuxt` — the family entry; use when the task also involves server, data or deployment decisions.
- `nuxt-backend`, `nuxt-data-rendering`, `nuxt-deployment` — siblings for their concerns.
- `vue`, `vue-components`, `vue-reactivity`, `vue-routing-state` — Vue core semantics.
- `frontend`, `frontend-components`, `frontend-navigation`, `frontend-accessibility` — shared UI method.
- `typescript` — typing for pages, props, composables and error shapes.
- `testing`, `testing-unit`, `testing-end-to-end` — test strategy and harnesses.

## External recommendations

None. No Nuxt-specific external skill exists in `catalog/external-skills.yaml` at this check. Use official Nuxt and Vue documentation. Future recommendations must remain optional, disabled by default, license-checked and unbundled.

## Sources

- Nuxt, npm registry, https://registry.npmjs.org/nuxt/latest: latest `4.7.1`. Checked 2026-12-08.
- Nuxt pages, https://nuxt.com/docs/4.x/directory-structure/app/pages; layouts, https://nuxt.com/docs/4.x/directory-structure/app/layouts; middleware, https://nuxt.com/docs/4.x/directory-structure/app/middleware. Checked 2026-12-08.
- Nuxt rendering modes, https://nuxt.com/docs/4.x/guide/concepts/rendering. Checked 2026-12-08.
- Nuxt error handling, https://nuxt.com/docs/4.x/getting-started/error-handling. Checked 2026-12-08.
- Nuxt hydration best practices, https://nuxt.com/docs/4.x/guide/best-practices/hydration. Checked 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Pages, layouts and routing](references/pages-layouts-and-routing.md) | Route files, layouts, middleware and navigation need concrete rules |
| [State and composables](references/state-and-composables.md) | Deciding where a value lives or why shared state is wrong |
| [Hydration and errors](references/hydration-and-errors.md) | A mismatch or error-page problem needs a cause and a fix |
| [Failure modes](references/failure-modes.md) | Symptom-first debugging across the frontend layer |
| [Sources](references/sources.md) | Verifying a version claim or recording evidence |
