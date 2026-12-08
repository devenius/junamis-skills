# Sources

Dated register for `vite-builds`. All pages were opened on **2026-12-08**. Do not cite a source as reviewed unless it appears here with a version and date.

## Version snapshot (checked 2026-12-08)

| Package | Version observed | Evidence |
|---|---|---|
| `vite` | 8.4.x (vite.dev shows **8.4.2**; npm registry snapshot showed **8.4.1**, published 2026-12-02) | https://vite.dev/config/build-options ; https://www.npmjs.com/package/vite |
| Rolldown | bundled with Vite 8 (1.x line) | https://vite.dev/config/build-options ; https://github.com/vitejs/vite/blob/main/packages/vite/CHANGELOG.md |
| `vitest` (adjacent) | 5.1.x (5.1.2 shown on vitest.dev) | https://vitest.dev/config/ |

Node.js and pnpm versions in a project are separate; read them from that project rather than assuming.

## Primary sources

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Vite, *Build Options* | Vite 8.4, opened 2026-12-08 | https://vite.dev/config/build-options | `build.target`, `rolldownOptions`, `lib`, `ssr`, `minify`, `sourcemap`, `manifest`, `assetsInlineLimit`, `modulePreload`, `license`, `chunkImportMap` |
| Vite, *Building for Production* | Vite 8.4, opened 2026-12-08 | https://vite.dev/guide/build | browser compatibility, base path, chunking, library mode, multi-page, preload errors |
| Vite, *Server-Side Rendering* | Vite 8.4, opened 2026-12-08 | https://vite.dev/guide/ssr | client/server builds, `--ssr`, `--ssrManifest`, externals, `ssr.target` |
| Vite, *Static Asset Handling* | Vite 8.4, opened 2026-12-08 | https://vite.dev/guide/assets | asset hashing, inlining, `public`, `?url`/`?raw`/`?worker`, `new URL` |
| Vite, *Plugin API* | Vite 8.4, opened 2026-12-08 | https://vite.dev/guide/api-plugin | `viteMetadata`, `this.meta.rolldownVersion`, plugin ordering |
| Vite changelog | through 8.4.1 (2026-12-02) | https://github.com/vitejs/vite/blob/main/packages/vite/CHANGELOG.md | Vite 8 merged Rolldown; release history |
| Rolldown reference | installed version | https://rolldown.rs/reference/ | exact Rolldown option shapes (`codeSplitting`, output options) |

## Version caveats

- **Vite 8 vs 7 and earlier.** Vite 8 is Rolldown-powered. Vite ≤7 used Rollup. `build.rollupOptions` is a deprecated alias on Vite 8; older guides may still use Rollup terminology. `build.target` defaults changed across majors and are pinned per major.
- **Framework overrides.** Nuxt, Astro, SvelteKit and similar tools set their own build options. Read the framework skill before changing shared `build` fields.
- **Patch drift.** The 8.4.1/8.4.2 discrepancy is a caching artifact between the docs site and an npm snapshot; confirm the project's resolved version with `pnpm why vite`. Patch releases do not change the documented option shapes quoted here.
- **Experimental options.** `build.chunkImportMap`, `experimental.renderBuiltUrl` and parts of `modulePreload.resolveDependencies` are marked experimental and may change.
