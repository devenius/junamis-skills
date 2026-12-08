# Failure modes

Diagnose by layer. Collect the Nuxt major, the URL, the status and headers, the server log, the browser console and the payload before changing anything.

## Startup and build

| Symptom | Checks | Recovery |
|---|---|---|
| `Cannot find module` after install | Lockfile drift, Node version vs `engines`, workspace package not built | Reinstall from the lockfile, use a supported Node, build the dependency |
| Auto-import type error | Stale `.nuxt` types, a module collision, `imports.scan` disabled | Run `nuxt prepare`, inspect generated imports, rename or import explicitly |
| Build succeeds, server fails at boot | Missing `NUXT_*` secret or schema validation, wrong preset | Provide the runtime value, check the preset, run the output server locally |
| Preset-specific failure | Node/edge runtime differences, unsupported built-in, filesystem assumptions | Reproduce with the real preset; move to a supported API or a different runtime |

## Rendering and hydration

| Symptom | Checks | Recovery |
|---|---|---|
| Hydration mismatch warning | Time, random, locale, `localStorage`, `window`, auth state in server HTML | Use `useState`/`useFetch`/`useCookie`, wrap client-only markup, or move work to `onMounted` |
| Page flashes or re-renders | Server and client data differ; a fetch ran twice | Inspect payload; check key and `server` option; confirm the same data source |
| 404 or wrong route | File path vs `definePageMeta`, middleware redirect loop, route rule | Read the generated route manifest; log `to`/`from` in middleware |
| Blank page in production only | JS chunk 404 after deploy, CSP, base URL | Check the network tab and `app.baseURL`; hard reload handling |
| Error page lost its data | Error rendering is a separate load; plugins may not rerun | Keep `error.vue` self-contained; use `clearError` deliberately |

## Data and payload

| Symptom | Checks | Recovery |
|---|---|---|
| Data fetched twice | `$fetch` used in setup, or a missing/shared key | Use `useFetch`/`useAsyncData`; give a stable key |
| Stale data after mutation | Cache key not refreshed; ISR/SWR TTL | `refreshNuxtData`, `clearNuxtData`, or adjust the route rule |
| Different result on client | `server: false`, a client-only branch, or request headers not forwarded | Decide where the fetch must run; use `useRequestFetch` for needed headers |
| Large HTML payload | Full API objects stored in payload | `pick` or `transform`; avoid copying into `useState` |
| Secret in payload | Private config passed into client state | Remove it; keep it in server code |

## Server (Nitro)

| Symptom | Checks | Recovery |
|---|---|---|
| 500 on an API route | Server log, thrown error, validation, upstream fetch | Fix the handler; return a typed error; add a regression request |
| Cookies lost in SSR | Fetch did not forward the cookie header, or a redirect happened | Use `useFetch` with a relative URL or forward only the needed headers |
| CORS or redirect rule not applied | Route rule order; platform handles it before the server | Test against the real preset; route rules are not an authorization boundary |
| App code imported into server | A component or composable used under `server/` | Move shared logic to `shared/` or duplicate the minimal server utility |

## Reporting blocked work

Say `blocked`, name the missing evidence (version, reproduction, secret, environment, access) and the smallest decision needed. Never present a conditional guess as verified.
