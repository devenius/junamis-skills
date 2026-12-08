# Build pipeline and output analysis

Deep notes for `vite-builds`. Load when you are choosing targets, minification, sourcemaps or manifest output, or when you need to explain what is actually in the bundle.

## What `vite build` does

Vite 8 produces production output with **Rolldown** as the bundler. The pipeline is roughly:

1. Resolve the entry graph from HTML entries, the top-level `input`, `build.lib.entry`, `build.ssr` or worker entries.
2. Transform modules (Oxc for TS/JSX, CSS handling, plugin `transform` hooks, asset URL resolution).
3. Bundle and split chunks with Rolldown, applying `build.rolldownOptions` merged over Vite's internal options.
4. Run output-generation hooks, minify, emit assets, write the manifest and report sizes.

Two practical consequences:

- Option names and plugin APIs follow **Rolldown**, not legacy Rollup, on Vite 8. `build.rollupOptions` still exists only as a deprecated alias for `build.rolldownOptions`.
- `this.meta.rolldownVersion` is present in plugin contexts on Vite 8+, which is the documented way for a plugin to detect a Rolldown-powered Vite.

Older projects on Vite 5–7 use Rollup. Confirm the major before quoting any option.

## Targets

`build.target` controls the final syntax lowering.

- Default is the special value `'baseline-widely-available'`, resolved to the Baseline Widely Available browser set pinned for the major. For Vite 8 the docs list `['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4']`, based on the 2026-01-01 Baseline date.
- `'esnext'` assumes native dynamic import and performs minimal transpilation.
- You may pass an ES version (`es2015`), a browser with a version (`chrome58`), or an array.
- The transform is performed by the Oxc Transformer; the value must be a valid Oxc target.
- Vite still needs native ESM dynamic import and `import.meta`, so extremely old browsers are unsupported even with a low target. The documented minimum native-ESM set is Chrome 64, Firefox 67, Safari 11.1, Edge 79.
- Vite transforms syntax but does **not** polyfill. Polyfills are a separate decision (`@vitejs/plugin-legacy` for legacy chunks, or a runtime polyfill strategy).

`build.cssTarget` defaults to `build.target` and only matters for CSS minification edge cases (for example a browser that supports modern JS but not `#RGBA` hex colors).

Decision rule: keep the default unless a named browser requirement forces a change. If you lower the target, record which browser and which feature required it, and re-check bundle size because extra lowering adds output.

## Minification

`build.minify`:

- Type: `boolean | 'oxc' | 'terser' | 'esbuild'`.
- Default is `'oxc'` for the client build and `false` for the SSR build.
- `'esbuild'` is deprecated.
- `esbuild` or `terser` must be installed if selected.
- In library mode with the `'es'` format, whitespace is not minified because that would remove pure annotations and break tree-shaking in consumers.

`build.cssMinify`:

- Type: `boolean | 'lightningcss' | 'esbuild'`.
- Default `'lightningcss'`, but `false` if `build.minify` is disabled for the client build.
- Lightning CSS is configured through `css.lightningcss`.

Do not disable minification "to debug" in a shared config; use a mode or an explicit debug build instead.

## Sourcemaps

`build.sourcemap`: `boolean | 'inline' | 'hidden'`, default `false`.

| Value | Behavior | Use |
|---|---|---|
| `false` | No maps | Smallest artifact, opaque production errors |
| `true` | Separate `.map` files plus `//# sourceMappingURL` comments | Debug builds or public source |
| `'inline'` | Map appended as a data URI | Single-file debugging; bloats the artifact |
| `'hidden'` | Separate maps, no comment in the bundle | Production maps uploaded privately to an error service |

Decide by who may see the source. Hidden maps plus a private upload are the common production compromise. Maps must be generated from the same build as the artifact they explain; mixing maps across builds produces wrong stack frames.

`server.sourcemapIgnoreList` and `build.rolldownOptions.output.sourcemapIgnoreList` are independent settings. The dev-server one takes absolute paths; the Rolldown one takes relative paths.

## Manifest and SSR manifest

- `build.manifest` (boolean or string path, default `false`) emits a mapping from non-hashed asset names to hashed files. It is what a backend or framework needs to render correct asset tags. `true` writes `.vite/manifest.json` under `build.outDir`.
- `build.ssrManifest` (boolean or string, default `false`) emits `.vite/ssr-manifest.json` for mapping module IDs used during a server render to client chunks and assets. It is generated from the **client** build. Use it for preload directives or 103 Early Hints.

If you write a plugin and need per-chunk imported CSS and assets, Vite augments output objects with `viteMetadata.importedCss` and `viteMetadata.importedAssets`; prefer that over parsing the manifest.

## Output layout

| Option | Default | Note |
|---|---|---|
| `build.outDir` | `dist` | Relative to project root |
| `build.assetsDir` | `assets` | Ignored in library mode |
| `build.assetsInlineLimit` | `4096` bytes | Always inline in library mode |
| `build.emptyOutDir` | `true` if `outDir` is inside root | Warns if outside root to avoid deleting data |
| `build.copyPublicDir` | `true` | Copies `publicDir` into `outDir` |
| `build.write` | `true` | `false` for programmatic post-processing of the bundle |
| `build.chunkSizeWarningLimit` | `500` (kB, uncompressed) | Raise only after deciding the chunk is legitimately large |
| `build.reportCompressedSize` | `true` | Disable to speed up very large builds |

## Analyzing output

Use evidence, not intuition:

1. Read the build summary: each chunk, its raw and gzip size.
2. Inspect the chunk contents. `build.manifest` plus a visualizer plugin, or the Vite DevTools build analysis (`devtools` option, with `@vitejs/devtools-rolldown` installed), shows what landed where.
3. Compare against the baseline saved before the change: same command, same mode, same lockfile.
4. For runtime problems, use a hidden sourcemap and reproduce the error in the built artifact.

A reproducible comparison is the only acceptable proof of an optimization. Record the command, mode, versions and the before/after size table.
