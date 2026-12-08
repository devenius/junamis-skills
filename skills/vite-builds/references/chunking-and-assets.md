# Chunking and asset handling

Deep notes for `vite-builds`. Load when you are splitting chunks, tuning asset emission, or diagnosing a missing or duplicated asset.

## Chunking model

Vite delegates code splitting to Rolldown. On Vite 8:

- Dynamic `import()` boundaries become separate chunks automatically.
- Shared modules used by several entries or async chunks may be hoisted into shared chunks.
- `build.rolldownOptions.output.codeSplitting` controls how chunks are split; see the Rolldown manual code-splitting guide for the exact option shape.
- Multiple outputs and build-only plugins belong under `build.rolldownOptions` when they only make sense for the build.
- If you use a framework, its plugin may own chunking. Change it there, not by fighting the framework config.

`preserveEntrySignatures` matters when you split: Vite sets `false` for client builds, `'strict'` for library builds and `'allow-extension'` for SSR builds. If you override it, re-check that entry exports are intact.

### Strategy order

1. **Remove or defer the dependency.** An import that is not needed at startup should be dynamic.
2. **Fix duplication.** Two copies of a package usually mean resolution problems, not a chunking problem. Check `resolve.dedupe`, linked packages and multiple lockfiles.
3. **Shape chunks deliberately.** Group vendor or route chunks when a measured reason exists (cache stability, parallel loading, avoiding a giant entry).
4. **Measure.** Compare the chunk table before and after. A smaller total with a larger entry can be a regression.

Do not add manual chunk rules to silence a warning. Warnings about chunk size point at a real decision.

## Module preload

`build.modulePreload` defaults to `{ polyfill: true }`.

- The polyfill is injected into the proxy module of each HTML entry. For a non-HTML custom entry, import `vite/modulepreload-polyfill` yourself.
- The polyfill does **not** apply in library mode.
- Preload dependency lists are computed per dynamic import. `resolveDependencies` allows filtering or rewriting them (experimental).
- With a relative `base` (`''` or `'./'`), Vite uses `import.meta.url` at runtime instead of absolute paths.

## Asset imports

Importing an asset returns its resolved URL.

```js
import imgUrl from './img.png'        // URL, hashed in build
import raw from './shader.glsl?raw'   // file contents as string
import worklet from './x.js?url'      // force URL for a JS file
import Worker from './w.js?worker'    // worker constructor, separate chunk
import Inline from './w.js?worker&inline' // base64 inlined worker
import noInline from './logo.svg?no-inline'
import inline from './logo.svg?inline'
```

- CSS `url()` references are handled the same way.
- Assets below `build.assetsInlineLimit` (default 4096 bytes) are inlined as base64. Set `0` to disable. A callback can opt in or out per file. Git LFS placeholders are never inlined.
- In library mode `assetsInlineLimit` is ignored and assets are always inlined.
- TypeScript needs `vite/client` types to accept asset imports.

`new URL('./img.png', import.meta.url)` also works during build, but only with a statically analyzable URL, and it does **not** work in SSR because `import.meta.url` differs between browser and Node.

## `public` directory

Files in `publicDir` (default `public`) are served at `/` in dev and copied verbatim to the root of `outDir`. They are not hashed and not transformed.

Use it only for files that must keep an exact name or are never referenced from source (`robots.txt`, `favicon.ico`, verification files). Otherwise prefer importing the asset so it participates in hashing and the asset graph.

`build.copyPublicDir: false` skips the copy when a downstream step handles it.

## Base path

`base` rewrites asset URLs in JS imports, CSS `url()` and HTML references. `import.meta.env.BASE_URL` is statically replaced and must appear literally (`import.meta.env['BASE_URL']` will not work).

- Absolute path: `/foo/`.
- Full URL: `https://cdn.example.com/foo/` (the origin is ignored in dev).
- Relative: `''` or `'./'` for embedded deployment; requires `import.meta` support.

For split deployment (HTML, hashed assets and public files in different places), `experimental.renderBuiltUrl(filename, { hostId, hostType, type })` is the documented escape hatch. It is experimental; treat it as such.

## Worker and multi-page assets

- `?worker` / `?sharedworker` create a worker entry. On Vite 8 the build includes worker chunks in the manifest, so a manifest-driven backend can find them.
- Multi-page apps use the top-level `input` option (preferred over `build.rolldownOptions.input` because it also drives dev). For HTML entries, Vite respects the resolved file id when naming the dist HTML.
- HTML asset references can be extended for custom elements through `html.additionalAssetSources` when a non-standard attribute points at a file.

## Diagnosing asset problems

| Symptom | Check |
|---|---|
| 404 after deploy | `base`, whether the file was emitted, `publicDir`, and whether the URL was built at runtime rather than statically |
| Asset unexpectedly inlined | Its size versus `assetsInlineLimit`; library mode forces inlining |
| Asset unexpectedly external | Import used `?url`, or `assetsInclude` excluded it from transformation |
| Duplicate asset | Same file imported through different paths or copies of a dependency |
| Worker missing | Entry not referenced, or manifest consumer does not read worker chunks |
| CSS in the wrong chunk | `build.cssCodeSplit`, dynamic import boundary, or a shared CSS import |

Record the emitted file list and the manifest entry for the asset you are debugging. Guesswork about hashed filenames wastes time.
