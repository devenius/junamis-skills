# Failure modes

Symptom-first debugging for the Vue-facing Nuxt layer. Record the Nuxt version and layout first.

## Component not found

- Check the file is under `app/components/` (Nuxt 4) or `components/` (Nuxt 3).
- Check the generated name: nested folders become prefixes; `Button.vue` in `base/` is `BaseButton`.
- Run `nuxt prepare` to regenerate types.
- Look for a module that also registers a component with the same name.
- If the component is `.client`, it is intentionally absent from the server render.

## Auto-import is undefined

- Confirm `imports.scan` is not disabled.
- Check `.nuxt/imports.d.ts` for the symbol.
- A name collision can resolve to the wrong source; import explicitly.
- Auto-imports work inside Nuxt contexts. A plain `.ts` file called from outside a Nuxt context does not get the composable context.

## `useState` returns the wrong value

- Key collision: two features use the same string. Namespace keys.
- Module-level state instead of `useState` leaks across requests on the server.
- The value is stale on the client because the server payload was not serialized (non-serializable value).
- The value is a secret and appears in the payload: remove it now, rotate it if it shipped.

## Middleware problems

| Symptom | Cause | Fix |
|---|---|---|
| Redirect loop | Redirecting to a route that runs the same middleware | Guard on `to.path` |
| Navigation hangs | Unresolved promise or missing return | Await the real work; always terminate |
| Runs twice | Expected: server render plus client hydration | Skip a side with `import.meta.server`/`import.meta.client` if needed |
| `useRoute()` is wrong | Middleware may abort or redirect | Use `to`/`from` |
| Protected content flash | Client-only guard | Enforce server-side and avoid rendering protected data before the guard |

## Layout problems

- Blank layout: missing `<slot />`.
- Layout not applied: `definePageMeta` uses a non-literal, or the name does not match the kebab-cased path.
- Flicker on navigation: multiple root nodes, or `<NuxtLayout>` nested as the page root.
- Layout state resets: layouts are re-created on change; lift shared state out.

## Hydration warning

Follow the table in `hydration-and-errors.md`. Reproduce with a clean browser profile, compare server HTML to the client render, and fix the source of non-determinism instead of suppressing the warning.

## NuxtLink / navigation

- No client navigation: the link is external, or `external` is set.
- Prefetch fetches private content: check middleware and caching; prefetch should not bypass authorization.
- Scroll or focus is wrong after navigation: add scroll behavior and focus management deliberately.

## Error page

- Blank: `error.vue` depends on a plugin that failed.
- Loops back to the error: `clearError` redirects to a route that throws again.
- Missing status: pass `status`/`statusText` explicitly.

## Reporting blocked work

State `blocked`, the missing evidence (exact Nuxt version, route, reproduction, console output), and the smallest decision needed. Do not claim a fix is verified without the route check.
