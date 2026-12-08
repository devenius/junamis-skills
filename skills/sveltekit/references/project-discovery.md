# Project discovery

## When to load this reference

Load before advising on a SvelteKit project whose versions, configuration location, adapter or route inventory are not already recorded. Discovery is cheap; a wrong version assumption is expensive.

## Discovery order

1. **Package manifests.** Read the root `package.json`, then the workspace package that owns the app. Record `@sveltejs/kit`, `svelte`, `vite`, `@sveltejs/vite-plugin-svelte`, the adapter and `typescript`.
2. **Lockfile.** Confirm the resolved versions, not just the ranges. `pnpm why @sveltejs/kit svelte vite` (or the package-manager equivalent) reveals duplicates and hoisted copies.
3. **Configuration.** Locate the configuration:
   - SvelteKit 3 and 2.62+: `vite.config.*` with `sveltekit()` from `@sveltejs/kit/vite`.
   - SvelteKit 2.x before that: `svelte.config.js`.
   Record the adapter, `paths`, `prerender`, `csrf`, `alias` and any `experimental` flags.
4. **Route tree.** Walk `src/routes/`. For each route note `+page.svelte`, `+page.js`, `+page.server.js`, `+layout*`, `+server.js`, `+error.svelte`, route groups, dynamic segments and matchers.
5. **Rendering exports.** Grep for `export const (ssr|csr|prerender|trailingSlash|config)` across the route tree and the root layout. Build the effective matrix by inheritance.
6. **Data flow.** Identify every `load` (universal or server), every `actions` export, every `+server.js` handler, and the hooks (`handle`, `handleError`, `handleFetch`).
7. **Environment and cookies.** List `$env/static/*`, `$env/dynamic/*`, `$app/env` imports, cookie reads/writes and where private values are used.
8. **Toolchain.** Node version (Kit 3 requires >= 22.17), package manager, `svelte-check`, test runner, browser test runner, lint and the exact CI commands.
9. **Acceptance.** Ask what observable behavior proves the task done, and which check can produce that evidence.

## Version register discipline

- Never present the latest documentation as the installed behavior.
- For every version-dependent claim, write: the minimum version, the discovery step that confirmed it, and the fallback for older projects.
- Note prereleases, canaries and forks explicitly; they change the advice.
- If a version cannot be read, say so and stop before naming APIs.

## Discovery output

Produce a short block that the rest of the work can cite:

```text
Kit:        3.5.1   (config: vite.config.ts)
Svelte:     5.60.2  (runes in src/routes/**)
Vite:       8.4.2
Adapter:    adapter-node
Rendering:  root ssr=true csr=true prerender=false; /marketing prerender=true
Data:       +layout.server.js (session), /dashboard/+page.server.js (load + actions)
Hooks:      handle (auth), handleError
Node:       22.x    Checks: svelte-check, vite build, vitest, playwright
```

Keep it factual. Do not fill a field with a guess; mark it `unknown` and say what would resolve it.
