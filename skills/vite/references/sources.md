# Vite sources and version register

## When to load this reference

Load when a statement depends on the Vite version, or when you need the exact URL behind a config, plugin, environment or SSR claim.

## Discovery commands

```bash
export PATH=/tmp/opencode/toolchain/node/bin:/tmp/opencode/toolchain/pnpm/bin:$PATH
node -p "require('vite/package.json').version"
node -p "process.version"
node -p "require('@vitejs/plugin-react/package.json').version" 2>/dev/null
node -p "require('vitest/package.json').version" 2>/dev/null
ls vite.config.* 2>/dev/null
rg -n "defineConfig|plugins|resolve|server|build|ssr|environments|envPrefix" vite.config.*
rg -n "VITE_|import.meta.env|import.meta.glob" src
```

## Version register (checked 2026-12-08)

| Package or feature | Version observed | Requirement | Consequence |
|---|---|---|---|
| `vite` | 8.4.2 | Node `^20.19.0 \|\| >=22.12.0` | Current major is 8 |
| Bundler | Rolldown | Bundled with Vite 8 | `build.rolldownOptions` is the documented option |
| Transformer | Oxc | Bundled with Vite 8 | `oxc` config replaces the deprecated `esbuild` option |
| `@vitejs/plugin-react` | 6.3.1 | `vite ^8.0.0` | Framework plugin must match the Vite major |
| `vitest` | 5.1.2 | `vite ^6.4.0 \|\| ^7.0.0 \|\| ^8.0.0` | Supports Vite 8 |
| `@astrojs/mdx` (context) | 8.1.6 | `astro ^7.2.10` | Astro also builds on Vite 8 |

## Verified Vite facts and their limits

- Vite consists of a dev server and a build command; the build bundles with Rolldown.
- `index.html` is the entry and part of the module graph; multi-page apps use multiple HTML entries.
- Dependency pre-bundling applies only in development, converts CommonJS/UMD to ESM, and caches in `node_modules/.vite`.
- `optimizeDeps.include`/`exclude` control late-discovered and linked dependencies; `--force` clears the pre-bundle.
- Plugins run in both serve and build unless `apply` restricts them; `enforce` controls order.
- Vite models `client` and `ssr` environments; the Environment API is a release candidate in Vite 8.
- `import.meta.env` exposes built-ins and `VITE_`/`envPrefix` variables; only prefixed variables reach the client.
- Mode and `NODE_ENV` are different; `vite build --mode staging` is still a production build by default.
- `server.proxy`, `resolve.alias`, `server.fs.*`, `server.allowedHosts` and `server.cors` are dev-server options with security implications.
- SSR uses middleware mode in dev and separate client/server builds in production; dependencies are externalized by default.
- `build.target` defaults to `'baseline-widely-available'` in Vite 8 (Chrome/Edge 111, Firefox 114, Safari 16.4).
- `build.rolldownOptions` is current; `build.rollupOptions` is a deprecated alias.
- `vite preview` is not a production server.

Limits: Vite docs describe the latest major. A project on Vite 5 or earlier is Rollup-based and may use `build.rollupOptions`, the older SSR API and different defaults. Always read the installed version.

## Sources

| Source | URL | Used for | Checked |
|---|---|---|---|
| Vite, *Getting Started* | https://vite.dev/guide/ | Dev server/build split, `index.html`, root, Node range | 2026-12-08 |
| Vite, *Features* | https://vite.dev/guide/features | Pre-bundling, HMR, HTML, glob, workers, assets | 2026-12-08 |
| Vite, *Dependency Pre-Bundling* | https://vite.dev/guide/dep-pre-bundling | Pre-bundle purpose, cache, include/exclude | 2026-12-08 |
| Vite, *Building for Production* | https://vite.dev/guide/build | Targets, base, library mode, multi-page, preload errors | 2026-12-08 |
| Vite, *Server-Side Rendering* | https://vite.dev/guide/ssr | Middleware mode, client/server builds, externals, manifests | 2026-12-08 |
| Vite, *Env Variables and Modes* | https://vite.dev/guide/env-and-mode | `VITE_`, `.env` precedence, mode versus `NODE_ENV` | 2026-12-08 |
| Vite, *Environment API* | https://vite.dev/guide/api-environment | Client/SSR/custom environments, release-candidate status | 2026-12-08 |
| Vite, *Plugin API* | https://vite.dev/guide/api-plugin | Hook ordering, `apply`, `enforce`, Rolldown compatibility | 2026-12-08 |
| Vite, *Configuring Vite* | https://vite.dev/config/ | Config file discovery, conditional and async config | 2026-12-08 |
| Vite, *Shared Options* | https://vite.dev/config/shared-options | `root`, `base`, `plugins`, `resolve.alias`, `envPrefix`, `oxc` | 2026-12-08 |
| Vite, *Server Options* | https://vite.dev/config/server-options | `proxy`, `allowedHosts`, `cors`, `fs`, middleware mode | 2026-12-08 |
| Vite, *Build Options* | https://vite.dev/config/build-options | `target`, `outDir`, `sourcemap`, `lib`, `rolldownOptions` | 2026-12-08 |
| npm registry, `vite` | https://registry.npmjs.org/vite/latest | Version, engines, dependencies | 2026-12-08 |
| npm registry, `vitest` | https://registry.npmjs.org/vitest/latest | Version, Vite peer range | 2026-12-08 |
| npm registry, `@vitejs/plugin-react` | https://registry.npmjs.org/@vitejs/plugin-react/latest | Version, Vite peer range | 2026-12-08 |

## Citation format

```
Vite, *Env Variables and Modes* (v8 docs; checked 2026-12-08):
https://vite.dev/guide/env-and-mode
```

Do not cite a search snippet or an unopened page as a primary source.
