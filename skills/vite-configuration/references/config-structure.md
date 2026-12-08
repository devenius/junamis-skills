# Config structure and TypeScript

Deep notes for `vite-configuration`. Load when choosing the config form, reading environment values inside the config, or wiring TypeScript support.

## File forms

Vite resolves `vite.config.js` (and other JS/TS extensions) from the project root, or the path given by `--config`.

```js
// plain object
export default { server: { port: 5173 } }

// typed object
import { defineConfig } from 'vite'
export default defineConfig({ server: { port: 5173 } })

// conditional function
export default defineConfig(({ command, mode, isSsrBuild, isPreview }) => ({
  define: { __MODE__: JSON.stringify(mode) },
}))

// async function
export default defineConfig(async ({ command }) => {
  const data = await readSomething()
  return { define: { __DATA__: JSON.stringify(data) } }
})
```

- `defineConfig` is only a typing/intellisense helper; it accepts an object, a function or an async function.
- `command` is `'serve'` for dev (`vite`, `vite dev`, `vite serve`) and `'build'` for production.
- `isSsrBuild` and `isPreview` are optional and may be `undefined` when another tool loads the config. Compare with `=== true`/`=== false`.
- ESM syntax needs the file to be treated as ESM: `.mjs`, or `.js` under `"type": "module"`.

## Config loading

By default Vite bundles the config with Rolldown into a temporary file and loads it. With a runtime that understands the config's syntax (for example Node 22.18+ for TypeScript), `--configLoader native` executes the original file directly, which gives accurate breakpoints in the config and plugin hooks. The native loader is planned to become the default in a future major. Confirm the current default in the installed version before relying on it.

## Reading env inside the config

`.env*` files are loaded **after** the config is resolved, because the files to load depend on config options (`root`, `envDir`) and the final mode. Only `process.env` from the shell is available during config evaluation.

If config values must depend on `.env*`, load them explicitly:

```js
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    server: { port: env.APP_PORT ? Number(env.APP_PORT) : 5173 },
    define: { __APP_ENV__: JSON.stringify(env.APP_ENV) },
  }
})
```

The third argument is the prefix filter; `''` loads all variables. These values are for config decisions. Application exposure still follows `envPrefix` and `import.meta.env`.

## `define`

`define` performs global constant replacement at dev and build time.

```js
define: {
  __APP_VERSION__: JSON.stringify('1.0.0'),
  __API_URL__: 'window.__backend_api_url',
}
```

- Values must be a string containing a JSON-serializable value or a single identifier.
- Non-strings are converted with `JSON.stringify` automatically, but writing `JSON.stringify` explicitly keeps the intent clear.
- Replacing `process.env.NODE_ENV` is a common library-mode choice; do it deliberately.
- Declare the constants for TypeScript in a `.d.ts` file (`declare const __APP_VERSION__: string`).

`import.meta.env` is Vite's built-in mechanism; `define` is for arbitrary constants and for exposing an unprefixed value.

## TypeScript integration

- `vite.config.ts` works through the config loader. `defineConfig` or `satisfies UserConfig` gives types.
- `import.meta.env` types come from `vite/client.d.ts`. Augment `ImportMetaEnv` in `vite-env.d.ts`:

```ts
interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
```

- Do **not** add `import` statements to `vite-env.d.ts` or the augmentation stops being global.
- Add `vite/client` to `compilerOptions.types` (or reference it) so asset imports type-check.
- For Vitest's `test` field in a Vite config, add `/// <reference types="vitest/config" />` (see `vite-testing`).
- `resolve.tsconfigPaths` can reuse `tsconfig.json` `paths`, but it is off by default and only applies to files matched by the tsconfig `include`/`files`.

## Merging configs

`mergeConfig` (exported from Vite and `vitest/config`) merges two config objects with Vite's semantics. Use it when a shared base config exists, but avoid layered configs that hide which value wins. If you must merge, log the merged result once.

## Review checklist

- One config file, or a documented reason for more.
- Function form only where values vary by command/mode/SSR/preview.
- No secrets in `define`, `envPrefix` or committed `.env` files.
- TypeScript sees `import.meta.env` and every `define` constant.
- The resolved config was printed and compared with the intent.
