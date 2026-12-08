# Plugins and configuration

## When to load this reference

Load when editing `vite.config.*`, ordering plugins, adding aliases, exposing env values, or deciding which `vite-*` child owns a config change.

## Config file forms

Vite resolves `vite.config.js` (and `.ts`, `.mjs` and other supported extensions) in the project root.

```js
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [],
  resolve: { alias: { '@': '/src' } },
  server: { port: 5173 },
});
```

Conditional form:

```js
export default defineConfig(({ command, mode, isSsrBuild, isPreview }) => {
  if (command === 'serve') return { /* dev */ };
  return { /* build */ };
});
```

- `command` is `serve` for dev and `build` for a production build.
- `mode` defaults to `development` for serve and `production` for build.
- `isSsrBuild` and `isPreview` are optional; compare against `true`/`false` explicitly.
- Async config is supported.
- `defineConfig` is only for typing and IntelliSense; a plain object works.
- The config can be bundled by Rolldown (default) or loaded natively with `--configLoader native` on a runtime that supports the syntax.

## Plugin ordering

Resolved order:

1. Alias
2. User plugins with `enforce: 'pre'`
3. Vite core plugins
4. User plugins without `enforce`
5. Vite build plugins
6. User plugins with `enforce: 'post'`
7. Vite post-build plugins (minify, manifest, reporting)

Hook-level `order` is separate from plugin-level `enforce`.

## Plugin application

```js
function myPlugin() {
  return {
    name: 'build-only',
    apply: 'build', // or 'serve', or a function
    enforce: 'post',
  };
}
```

- Without `apply`, a plugin runs in both serve and build.
- `configureServer` and `configurePreviewServer` run only in their servers; guard other hooks that assume they ran.
- `config` and `configResolved` are global; `transformIndexHtml` and `handleHotUpdate` are per-environment.

## Writing a minimal plugin

```js
const fileRegex = /\.(my-ext)$/;

export default function myPlugin() {
  return {
    name: 'transform-my-ext',
    transform: {
      filter: { id: fileRegex },
      handler(code, id) {
        return { code: compile(code), map: null };
      },
    },
  };
}
```

- `name` is required.
- Hook filters reduce Rust/JS overhead but keep the in-handler check for compatibility with older versions.
- Virtual modules use the `virtual:` + `\0` convention.
- Plugin order and `apply` matter more than the hook body when behavior is inconsistent between dev and build.

## Aliases

```js
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
```

- Use absolute filesystem paths for file aliases.
- Array form `{ find, replacement }` supports regex and replacement patterns.
- `resolve.tsconfigPaths: true` reuses `tsconfig` `paths` but has a performance cost and is discouraged by the TypeScript team.
- Aliases affect SSR externalized dependencies differently; aliasing the actual `node_modules` package may be needed.

## Environment exposure

- `envPrefix` defaults to `VITE_`. Only matching variables reach client code.
- Setting `envPrefix` to `''` is rejected because it would expose everything.
- Use `define` for a deliberate compile-time constant, not for secrets:

```js
define: {
  __APP_VERSION__: JSON.stringify(process.env.npm_package_version),
}
```

- Declare `define`d globals in `vite-env.d.ts` for TypeScript.
- `loadEnv(mode, cwd, prefix)` loads `.env` files inside the config.

## Which child owns the change

| Change | Child |
|---|---|
| Alias, plugin, proxy, env prefix, config structure | `vite-configuration` |
| Output target, chunking, assets, source map, library build | `vite-builds` |
| Test environment, coverage, preview checks | `vite-testing` |

If a change spans two, make one change at a time and verify each.

## Config hygiene

- Keep one source of truth for paths and env.
- Avoid spreading one giant config across environments with implicit overrides; use explicit branches.
- Pin plugin versions; a plugin update can change transform order.
- Remove plugins that no longer apply; falsy entries are ignored but hide intent.
- Comment why a non-default option exists.

## Verification

```bash
vite build
vite preview
vite --debug   # resolved config and plugin order
```

- Confirm the plugin appears in the resolved list in the intended position.
- Confirm aliases resolve in both dev and build.
- Confirm no unintended value is exposed to the client.
