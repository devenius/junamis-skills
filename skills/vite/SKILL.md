---
name: vite
description: "Use for Vite work that spans more than one concern or is not yet classified: setting up or reviewing a Vite project, choosing between the dev server and a production build, fixing dependency pre-bundling, selecting plugins, separating client and SSR environments, reasoning about modes and env exposure, or deciding which vite-* capability applies. Entry point to vite-configuration, vite-builds and vite-testing; it discovers the installed version and framework plugin first, then selects the smallest useful set."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vite
  category: web-frontend
  kind: framework
---

# Vite

Vite is two programs that share one config: a dev server that serves source over native ESM, and a production build that bundles with Rolldown. Most Vite bugs come from treating them as the same program. A config that works in dev can leak a secret into the client bundle, a dependency that resolves in dev can fail as an external in SSR, and a plugin that transforms during serve may never run in build. The family exists to keep those distinctions visible and to route a narrow task to the child that owns it.

## Purpose and activation

Use this skill when:

- the task is broad ("set up Vite", "review this config", "why is the build different from dev") and no single `vite-*` concern owns it;
- several concerns interact: config, plugins, environment/mode, entry points, SSR and build output;
- you must decide which child applies before doing narrow work;
- a framework plugin is involved but the question is about the Vite layer beneath it;
- a monorepo has multiple Vite packages or duplicate Vite copies.

Deactivate once the task resolves to one concern: load `vite-configuration`, `vite-builds` or `vite-testing` directly. Do not carry the family for a one-line alias fix.

## When not to use

- The task is JavaScript or TypeScript language semantics: use `javascript` or `typescript`.
- The task is framework component syntax or routing: use the framework skill (`react`, `vue`, `svelte`, `solidjs`, `astro`, `nuxt`, `sveltekit`) and bring Vite in only for the build layer.
- The task is UI, accessibility or CSS design: use `frontend`, `frontend-accessibility` or `html-css`.
- The task is test strategy or tool choice rather than Vite integration: use `testing` or `testing-unit`.
- The task is deploying static assets, CDN or CI: use `devops-deployment`, `devops-ci-cd` or `github-actions-workflows`.
- The task is a framework's own dev server behavior (for example Astro or Nuxt internals): use that framework's skill.

## Project discovery

Record evidence before changing configuration:

| Area | Evidence to collect |
|---|---|
| Versions | `node -p "require('vite/package.json').version"`, Node version, lockfile, and framework plugin versions. Vite 8.4.2 requires Node 20.19+ or 22.12+. |
| Framework plugin | `@vitejs/plugin-react`, `@vitejs/plugin-vue`, `@sveltejs/vite-plugin-svelte`, `vite-plugin-solid`, an Astro/Nuxt plugin, or none. |
| Config | `vite.config.{js,ts,mjs}`, `defineConfig` usage, conditional function form, `root`, `base`, `publicDir`, `cacheDir`. |
| Plugins | Every plugin, its `enforce`, `apply` and whether it uses Vite-only hooks. |
| Aliases | `resolve.alias`, `resolve.tsconfigPaths`, and any duplicated package copies. |
| Environments | `client` only, or `ssr`/custom environments; `build.ssr`, `ssr.noExternal`, `environments` config. |
| Modes and env | `.env*` files, `envPrefix`, `VITE_` usage, `NODE_ENV` versus `--mode`, and what reaches the client. |
| Entry points | `index.html` at root, additional `.html` files, or a custom `input`; library or SSR entry. |
| Dev server | `server.proxy`, `server.host`, `server.port`, `server.fs.allow`, `allowedHosts`, HMR/WebSocket settings. |
| Build | `build.target`, `outDir`, `assetsInlineLimit`, `sourcemap`, `manifest`, `ssrManifest`, `lib`, `rolldownOptions`. |
| Tests | Whether Vitest shares the Vite config, the test environment, and the `test` field. |
| Acceptance | The observable check: a passing build, a preview request, an HMR update, a test run, or a bundle with no secret. |

If the Vite major or the framework plugin cannot be established, stop before advising. Vite 8 is Rolldown-powered; Vite ≤7 used Rollup, and plugin and config advice differs.

## Workflow

1. **State the outcome.** What must be true, and how will it be observed: a dev behavior, a build artifact, a test, or a deployment?
2. **Discover.** Complete the table and record exact versions. Capture a baseline: `vite build`, `vite preview`, and any test command.
3. **Classify the task.** Dev server, build output, plugin/config, environment/mode, SSR/entry, or testing. Name the single outcome that defines done.
4. **Map the pipeline.** Source → plugins (`pre`, core, normal, `post`) → environment (`client` or `ssr`) → dev request or Rolldown output. Mark only the stage the task changes.
5. **Select the child.** Use the table below and record why each adjacent child is not needed.
6. **Plan one change.** Include the config edit, the affected environment, and the rollback (revert the config, clear `node_modules/.vite`).
7. **Decide under version constraints.** Prefer the project's existing pattern. For a newer API, state the minimum version and the fallback.
8. **Verify and report.** Run the project's checks plus one task-specific scenario. Report evidence, what was not checked, and residual risk.

### Child selection

All three children are independently selectable; never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `vite-configuration` | Plugins, aliases, env exposure, dev proxy, config-file structure or server options are central | The question is build output or the test harness | `vite-builds`, `vite-testing` |
| `vite-builds` | Targets, chunks, assets, source maps, library packaging, manifest or SSR output must change | The work is dev-only or a test setup | `vite-configuration`, `vite-testing` |
| `vite-testing` | Vitest integration, preview verification or browser-compatibility testing is the task | The need is generic test strategy or tool choice | `testing`, `testing-unit` |

### Cross-domain composition

Add a skill only for a concern the task actually has:

- Framework: `react`, `vue`, `svelte`, `solidjs`, `astro`, `nuxt` or `sveltekit` own framework-specific plugin config; this family owns the Vite layer.
- Language: `typescript`, `typescript-configuration` and `javascript` for type and module semantics.
- UI: `frontend`, `frontend-architecture`, `frontend-performance` for application structure and measured problems.
- Testing: `testing`, `testing-unit`, `testing-integration`, `testing-visual`, `testing-end-to-end`; `vitest (planned)` is the Vitest family and `testing-unit` is the ready fallback.
- Build systems: `monorepo-builds`, `monorepo-workspaces` for multi-package builds and duplicate copies.
- Operations: `devops-deployment`, `devops-ci-cd`, `performance` for delivery and measurement.

## Boundaries and sequencing

| Boundary | Decision the family records | Detailed owner |
|---|---|---|
| Config shape | Which file, root, base and conditional branch apply | `vite-configuration` |
| Plugin order | Which plugin runs `pre`, normally or `post`, and in which environment | `vite-configuration` |
| Client versus server | Which modules are transformed for the browser and which for SSR | `vite-builds` |
| Entry points | `index.html`, extra HTML pages, library or SSR entry | `vite-builds` |
| Env exposure | Which values are `VITE_`/`envPrefix` and therefore public | `vite-configuration` |
| Output | Target, chunks, assets, source maps and manifest | `vite-builds` |
| Tests | Which Vitest environment and config are shared with the build | `vite-testing` |
| Delivery | Where `dist/` is served and cached | `devops-deployment` |

Sequence one change: identify the environment, identify the stage, edit the smallest config surface, clear stale caches when resolution changed, then verify in both dev and build when the change affects both.

### Dev server versus build

- The dev server serves unbundled ESM, transforms on request, and pre-bundles dependencies. It is optimized for speed, not for final output.
- The build bundles with Rolldown, applies `build.target`, minifies, hashes assets and emits `dist/`. It may resolve or externalize dependencies differently.
- `vite preview` serves the built output locally. It is a static file server, not the production server: it does not reproduce a reverse proxy, CDN or platform runtime.
- A bug that appears only after build usually comes from target lowering, tree-shaking, externalization, `base`, or a mode-specific env file.

### Dependency pre-bundling

- Pre-bundling runs in development only. It converts CommonJS/UMD dependencies to ESM and collapses many-module packages into one request.
- The cache lives in `node_modules/.vite` and is invalidated by the lockfile, patches, relevant config and `NODE_ENV`. Force it with `--force` or by deleting the cache.
- Use `optimizeDeps.include` for dependencies discovered late (for example imports created by a plugin); use `optimizeDeps.exclude` for small, already-ESM packages.
- Linked monorepo packages are treated as source, not pre-bundled; they must be ESM or explicitly included.

### Environments and modes

- Vite models `client` and `ssr` environments by default; the Environment API (release candidate in Vite 8) allows more. Do not assume the old implicit two-environment model when config is per-environment.
- Modes are not `NODE_ENV`. `vite build --mode staging` still sets `NODE_ENV=production` unless it is set explicitly; `import.meta.env.MODE` reflects the mode, while `PROD`/`DEV` reflect `NODE_ENV`.
- Only variables prefixed with `envPrefix` (default `VITE_`) reach client code. Never put a secret there. `.env` files load after the config is evaluated; use `loadEnv()` inside the config when the config itself depends on them.

### Plugins

- A plugin runs in both serve and build unless it sets `apply: 'serve' | 'build'`.
- `enforce: 'pre' | 'post'` orders it around Vite core plugins; hook-level `order` is separate.
- Vite plugins extend Rolldown's interface. Many Rollup/Rolldown plugins work unchanged, but ones that rely on bundle-only hooks may need `build.rolldownOptions.plugins` or `apply: 'build'`.
- `configureServer` runs only during serve; guard code that assumes it ran.

### Client versus SSR

- `import.meta.env.SSR` is statically replaced, so server-only branches can be tree-shaken.
- For SSR, use middleware mode (`server.middlewareMode`, `appType: 'custom'`) inside your own server, build a client bundle and an SSR bundle, and load the SSR entry in production instead of `ssrLoadModule`.
- Dependencies are externalized during SSR by default; add packages to `ssr.noExternal` when they need Vite transforms.
- `ssr.target: 'webworker'` changes the runtime assumptions; do not assume Node built-ins.

## Correctness, security and performance

- **Version before API.** `build.rolldownOptions` is the documented Vite 8 option; `build.rollupOptions` is a deprecated alias. The `environments` API, plugin hook shapes and default targets differ by major.
- **Client code is public.** Anything reachable from the client graph ships to the browser. Keep secrets in server code and check the built bundle.
- **The dev server is a server.** `server.allowedHosts: true` and `server.cors: true` enable DNS-rebinding and cross-site source reads. Keep explicit allowlists. `server.fs.deny` protects `.env` and key files by default; do not weaken it.
- **Plugins are arbitrary code.** Review unfamiliar plugins, pin versions, and prefer one with a clear `apply` and `enforce`.
- **Prefer the existing pattern.** A config rewrite needs a reason; a small alias or plugin addition usually wins.
- **Measure the build.** Use the output sizes and the project's own budget rather than guessing at tree-shaking.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| New dependency discovered after start causes a reload loop | Add it to `optimizeDeps.include`, then restart with `--force` |
| Stale resolution after a lockfile or alias change | Delete `node_modules/.vite` or run `vite --force` |
| Secret in the client bundle | Remove the `VITE_` prefix, rotate the secret, move the read to the server, and rebuild |
| Wrong env file | Check `--mode`, `NODE_ENV`, `envDir` and file precedence; restart after editing `.env` |
| Plugin transform missing in build | Check `apply`, `enforce`, and whether the hook is serve-only |
| SSR import fails while the browser build works | Inspect externalization and add the package to `ssr.noExternal` |
| Assets 404 under a subpath | Set `base` and use `import.meta.env.BASE_URL` |
| `vite preview` looks fine but production fails | Preview is not the production server; test the real proxy, base and runtime |
| Chunk-load error after deploy | Keep old assets, revalidate HTML, and handle `vite:preloadError` |
| Duplicate framework copies in a monorepo | Deduplicate resolution and align versions across packages |
| CommonJS named import fails | Pre-bundle the dependency or import its ESM entry |
| Version unknown | Report `blocked`, name the missing evidence, and do not guess at Vite-8 behavior |

## Verification and completion criteria

Run the project's own commands and distinguish passed, failed and not run:

```bash
vite build
vite preview        # request the built pages
vitest run          # when the project uses Vitest
tsc --noEmit        # type checking is separate from Vite
```

Task-specific evidence: a dev request that exercises the changed transform or proxy; a build artifact containing the expected chunk and no secret; a preview request under the real `base`; an SSR import that resolves; `import.meta.env` values printed per mode; and a forced re-bundle that proves the cache fix.

Complete when the Vite version and framework plugin are recorded, the affected environment and pipeline stage are named, the selected child is justified, the change is verified in dev and build (or the reason it applies to only one is stated), the client bundle is checked for leaked values, and unknowns are listed with a next check.

## Related first-party skills

- `vite-configuration`, `vite-builds`, `vite-testing` — the children; select with the table above.
- `react`, `vue`, `svelte`, `solidjs`, `astro`, `nuxt`, `sveltekit` — framework layers whose plugins sit on Vite.
- `javascript`, `typescript`, `typescript-configuration` — module and type semantics.
- `frontend`, `frontend-architecture`, `frontend-performance` — application and UI method.
- `testing`, `testing-unit`, `testing-integration`, `testing-visual`, `testing-end-to-end`; `vitest (planned)` is the Vitest family.
- `monorepo-builds`, `monorepo-workspaces` — workspace resolution and duplicate copies.
- `performance`, `devops-deployment`, `devops-ci-cd`, `github-actions-workflows` — measurement, delivery and CI.

Load only what the task needs; related links are advisory, not transitive.

## External recommendations

None. No Vite-specific recommendation exists in `catalog/external-skills.yaml`. Use the official Vite documentation and this family. Recommendations are optional, disabled by default and never bundled.

## Sources

- Vite documentation, *Getting Started* (v8, checked 2026-12-08): https://vite.dev/guide/
- Vite documentation, *Features* (v8, checked 2026-12-08): https://vite.dev/guide/features
- Vite documentation, *Dependency Pre-Bundling* (v8, checked 2026-12-08): https://vite.dev/guide/dep-pre-bundling
- Vite documentation, *Building for Production* (v8, checked 2026-12-08): https://vite.dev/guide/build
- Vite documentation, *Server-Side Rendering* (v8, checked 2026-12-08): https://vite.dev/guide/ssr
- Vite documentation, *Env Variables and Modes* (v8, checked 2026-12-08): https://vite.dev/guide/env-and-mode
- Vite documentation, *Environment API* (v8, checked 2026-12-08): https://vite.dev/guide/api-environment
- npm registry metadata for `vite` 8.4.2 (checked 2026-12-08): https://registry.npmjs.org/vite/latest

The dated register is in [sources](references/sources.md).

## Reference map

- [Dev server and dependencies](references/dev-server-and-deps.md) — the dev server, HMR, dependency pre-bundling, proxy and filesystem guards. Load when dev behavior differs from build.
- [Plugins and config](references/plugins-and-config.md) — config file forms, plugin ordering, aliases, env exposure and per-environment config. Load when editing `vite.config`.
- [Environments and modes](references/environments-and-modes.md) — client/SSR/custom environments, the Environment API, `.env` files, `NODE_ENV` versus mode, and `define`. Load when behavior changes by mode or environment.
- [Entry points and SSR](references/entrypoints-and-ssr.md) — `index.html`, multi-page, library mode, SSR bundles, middleware mode and manifests. Load when the app is not a plain SPA.
- [Sources](references/sources.md) — verified versions, URLs and claim limits. Load when a statement depends on a Vite version.
