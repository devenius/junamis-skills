# Sources

Dated register for `vite-configuration`. All pages were opened on **2026-12-08**.

## Version snapshot (checked 2026-12-08)

| Package | Version observed | Evidence |
|---|---|---|
| `vite` | 8.4.x (vite.dev shows **8.4.2**; npm snapshot showed **8.4.1**, published 2026-12-02) | https://vite.dev/config/ ; https://www.npmjs.com/package/vite |
| `vitest` (adjacent) | 5.1.x | https://vitest.dev/config/ |
| Node.js (authoring env) | 26.14.0 | Authoring environment; a project's own Node version must be read from that project |

## Primary sources

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Vite, *Configuring Vite* | Vite 8.4, opened 2026-12-08 | https://vite.dev/config/ | Config forms, `defineConfig`, conditional/async config, `loadEnv`, config loading |
| Vite, *Shared Options* | Vite 8.4, opened 2026-12-08 | https://vite.dev/config/shared-options | `define`, `plugins`, `resolve.*`, `envPrefix`, `envDir`, `tsconfig`, `appType` |
| Vite, *Server Options* | Vite 8.4, opened 2026-12-08 | https://vite.dev/config/server-options | host, allowedHosts, proxy, CORS, HMR/WS, filesystem |
| Vite, *Preview Options* | Vite 8.4, opened 2026-12-08 | https://vite.dev/config/preview-options | preview port and inheritance from server |
| Vite, *Env Variables and Modes* | Vite 8.4, opened 2026-12-08 | https://vite.dev/guide/env-and-mode | prefixes, `.env` precedence, modes vs `NODE_ENV`, TS augmentation |
| Vite, *Plugin API* | Vite 8.4, opened 2026-12-08 | https://vite.dev/guide/api-plugin | plugin ordering, `enforce`, `apply`, `config`/`configResolved`, `configureServer` |

## Version caveats

- **Vite 8 vs 7 and earlier.** Vite 8 is Rolldown-powered. Plugin compatibility and some hook details differ from Rollup-based Vite. Confirm the major before copying plugin advice.
- **Config loader.** The bundled config loader is the current default; `--configLoader native` is opt-in and planned to become default in a future major. Do not assume native loading.
- **`resolve.tsconfigPaths`.** A Vite 8-era option, default `false`. Older projects rely on a separate plugin; do not assume it exists in older versions.
- **Server fields.** WebSocket options moved from `server.hmr` to `server.ws`; the old names are deprecated but synced. `server.fs.strict: 'extended'` is newer than the boolean form.
- **Patch drift.** The 8.4.1/8.4.2 difference is a docs-vs-npm snapshot artifact; read the project's resolved version.
