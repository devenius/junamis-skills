# Failure modes

## When to load this reference

Load when a SvelteKit app fails in a way that is not obviously owned by one child: wrong data, missing HTML, hydration errors, stale pages, or a build that succeeds while production breaks.

## Diagnostic table

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Config changes have no effect on Kit 3 | Options still in `svelte.config.js` | Read `vite.config.*` for `sveltekit()` | Move options into the plugin; delete the dead config |
| `$lib` imports fail after upgrade | `$lib` is not generated in Kit 3 | Check `package.json#imports` | Declare `#lib` / `#lib/*` and update imports |
| `$app/stores` import fails | Removed in Kit 3 | Search imports | Use `$app/state`; `$app/environment` is now `$app/env` |
| Page has no HTML in the response | `ssr = false` (or both `ssr` and `csr` false) | Effective page options | Scope the option; keep SSR where possible |
| No interactivity after deploy | `csr = false` or JavaScript blocked | Page options and network | Re-enable CSR unless the page is truly static |
| Hydration mismatch | Browser-only value, time, random id or invalid nested HTML | Console error, SSR vs client markup | Guard browser code, stabilize ids, fix markup |
| Prerendered page leaks a user's data | Per-user read during prerender | `prerender` export and `load` | Set `prerender = false`, move to server `load`, add a two-request test |
| Stale data after mutation | No invalidation and stale `load` cache | `depends`, `invalidate`, action result | Invalidate the dependency or return fresh data |
| `load` runs on every navigation | It reads `url`/`params` broadly or `await parent()` | Dependency reads | Narrow the reads, use `untrack` deliberately |
| Auth check skipped on client navigation | Auth only in `+layout.server.js` | Hooks vs layout load | Guard in `handle` or every protected server load |
| Secret appears in the client bundle | Private env or server code imported into universal code | `$env/static/private`, imports | Move to `+page.server.js` or a server-only module |
| Build fails only with an adapter | `adapter-static` with dynamic routes, or platform limits | Adapter docs and route options | Change adapter or rendering mode |
| Form action returns 500 on validation | Throwing instead of `fail` | Action code | Return `fail(400/422, data)` and render `form` errors |
| Cookies not set | Wrong `path`, `secure`, or set during prerender | Response headers | Set cookies only on dynamic responses; check attributes |

## Version-dependent traps

- **Configuration location.** Kit 3 reads `vite.config.*`; `svelte.config.js` is unsupported. Kit 2 reads `svelte.config.js` (Vite-plugin config from 2.62).
- **Module renames.** `$app/environment` → `$app/env`; `$app/stores` removed in favor of `$app/state`; `$lib` → `#lib`.
- **Navigation API.** `invalidateAll` is deprecated in favor of `refreshAll`, which does not reset `page.state`. `pushState`/`replaceState` are deprecated for shallow routing in favor of `goto(..., { shallow: true })`.
- **Forms.** In Kit 3, an enhanced form with an `action` on another page navigates there, matching native behavior.
- **Adapter APIs.** Adapter output and configuration changed across Kit majors; check the adapter version against the Kit version.

Always confirm these against the installed version rather than assuming the newest behavior.

## Reporting blocked work

When the version, adapter, reproduction or authorization context is missing:

1. State `blocked` and the exact missing evidence.
2. List what was checked and what it showed.
3. Offer the smallest decision or artifact that would unblock.
4. Do not present a conditional guess as verified.
