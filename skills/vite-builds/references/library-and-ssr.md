# Library, SSR and worker builds

Deep notes for `vite-builds`. Load when packaging a library, emitting declarations, or splitting client/server/worker output.

## Library mode

`build.lib`:

```js
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'lib/main.js'),
      name: 'MyLib',            // global for umd/iife
      fileName: 'my-lib',       // extension added per format
      cssFileName: 'my-lib',    // CSS output name
    },
    rolldownOptions: {
      external: ['vue'],
      output: { globals: { vue: 'Vue' } },
    },
  },
})
```

Facts to hold onto:

- `entry` defaults to the top-level `input`; one of them is required because a library cannot use HTML as an entry.
- `name` is required when `formats` includes `'umd'` or `'iife'`.
- Default formats are `['es', 'umd']` for a single entry and `['es', 'cjs']` for multiple entries. Set `formats` explicitly when the package contract needs something else.
- `fileName` may be a function `(format, entryName) => string`.
- Externalize framework and peer dependencies; otherwise you ship a second copy into the consumer's bundle.
- `import.meta.env.*` is statically replaced in production, but `process.env.*` is not, so consumers can override runtime values. Use `define` if you need to freeze them.
- Library mode disables asset inlining thresholds (assets always inline) and defaults `cssCodeSplit` to `false`, producing one CSS file.

### `package.json` contract

The emitted files are only half the package. Match `main`, `module`, `exports`, `types` and `files` to the actual output, including the `.cjs`/`.mjs` extension rules when `"type": "module"` is absent. See `nodejs-packaging` for the publish contract.

### Declarations (dts)

Vite's library mode emits JavaScript and CSS; it does not type-check or emit `.d.ts` files. Produce declarations with `tsc` (for example `tsc -p tsconfig.build.json --emitDeclarationOnly`) or a declaration plugin such as `vite-plugin-dts`. Plugin option names change between releases; check the installed plugin's documentation instead of copying a config. Ensure the `types` field and `exports` conditions point at the generated declarations, and that declaration output does not overwrite JS output.

## SSR builds

```json
{
  "scripts": {
    "build:client": "vite build --outDir dist/client",
    "build:server": "vite build --outDir dist/server --ssr src/entry-server.js --ssrManifest"
  }
}
```

- `build.ssr` is `boolean | string`; the CLI `--ssr [entry]` sets it. `true` requires an entry from `input` or `build.rolldownOptions.input`.
- The client build and the SSR build are **separate** builds with separate output directories and different defaults (SSR minify defaults to `false`).
- `build.ssrManifest` generates the module-to-chunk map from the client build for preloads.
- Dependencies are externalized for SSR by default. Add to `ssr.noExternal` when a package must go through Vite's transform (for example, it ships untranspiled Vite features). Linked dependencies are not externalized by default. `ssr.external` forces externalization.
- `ssr.noExternal: true` bundles everything and errors on Node built-ins. Use it for worker-like runtimes where nothing is resolvable at runtime.
- `ssr.target: 'webworker'` selects a Web Worker runtime; `ssr.resolve.conditions` and `ssr.resolve.externalConditions` control package resolution.
- `build.emitAssets` (and the older `build.ssrEmitAssets`) lets a non-client build emit static assets when the client build is not the only source. The framework is responsible for merging them.

Guard environment checks with `import.meta.env.SSR`, which is statically replaced so dead branches tree-shake.

### Keeping the SSR artifact runnable

- Exercise the built server entry with `import()`, not `ssrLoadModule`, to prove it runs outside the dev server.
- Externalized packages must exist in the deployment's `node_modules`; a bundled deployment needs them inlined instead.
- Do not let browser globals (`window`, `document`) or dev-only `server` APIs leak into the SSR bundle. They fail at runtime, not at build time.

## Worker builds

- `?worker` and `?sharedworker` imports create worker entries in the bundle.
- `?worker&inline` embeds the worker as a base64 string, trading size for one fewer request.
- Worker entries follow the client build; on Vite 8 they appear in the manifest, so a manifest-driven server can reference them.
- A worker runtime is not the DOM. Verify a worker build by executing it, not by loading it in a page.

## Multi-entry and format matrix

| Consumer | Typical formats | Externals | Sourcemap |
|---|---|---|---|
| Browser app | `es` (+ legacy strategy) | none | hidden in production |
| npm library (ESM) | `es` | peers | optional |
| npm library (dual) | `es`, `cjs` | peers | optional |
| CDN global | `umd`/`iife` | peers as globals | optional |
| SSR server | `es` or `cjs` per runtime | server deps | hidden |
| Worker | `es` | runtime-provided | hidden |

Record the chosen row in the report. A format change is a breaking package change, not an optimization.
