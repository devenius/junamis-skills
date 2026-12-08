# Plugins and module resolution

Deep notes for `vite-configuration`. Load when a plugin runs in the wrong order or not at all, or when an import resolves differently in the editor, dev server and build.

## Plugin model

Vite plugins extend Rolldown's plugin interface on Vite 8 (Rollup's on Vite ≤7) with Vite-specific hooks. A plugin is usually a factory returning an object with a `name` and one or more hooks.

```js
export default function myPlugin() {
  return {
    name: 'my-plugin',
    enforce: 'pre',   // 'pre' | 'post'
    apply: 'build',   // 'build' | 'serve' | function
    transform(code, id) { /* ... */ },
  }
}
```

- Falsy entries in `plugins` are ignored, which is a clean way to toggle a plugin.
- Arrays are flattened, so a framework preset can return several plugins.
- Promises are resolved before the plugins run.

## Ordering

Resolved order:

1. Alias
2. User plugins with `enforce: 'pre'`
3. Vite core plugins
4. User plugins without `enforce`
5. Vite build plugins
6. User plugins with `enforce: 'post'`
7. Vite post-build plugins (minify, manifest, reporting)

This is the **plugin** order. Individual hooks also have their own `order` (`'pre' | 'post'` or a number) which is a separate axis. Use `enforce` for cross-plugin ordering and hook `order` for ordering within the same hook.

Common mistakes:

- A transform plugin that needs to see framework-compiled output but runs before the framework plugin. Give it `enforce: 'post'`.
- A plugin that should only affect the build but also runs in dev. Use `apply: 'build'`.
- Injecting a plugin inside another plugin's `config` hook. User plugins are resolved before the `config` hook runs, so this has no effect. Add it to the top-level `plugins` array instead.

## The `config` and `configResolved` hooks

- `config` runs before the config is resolved. It can return a partial config (recommended) or mutate the config directly (only when merging cannot express the change). It receives `{ mode, command, isSsrBuild, isPreview }`.
- `configResolved` runs after resolution. Store the final config there if a later hook needs it. It is also the honest place to log what Vite actually resolved.

Never spread a whole plugin just to change one field without checking its hooks still make sense:
```js
import example from 'rolldown-plugin-example'
plugins: [{ ...example(), enforce: 'post', apply: 'build' }]
```

## Dev-only and preview hooks

- `configureServer(server)` adds middleware to the dev server. It runs before internal middlewares; return a function to install after them.
- `configurePreviewServer(server)` is the preview equivalent.
- These hooks do not run during a production build. Guard code that depends on them.
- `transformIndexHtml` transforms HTML entries; it is skipped when a framework handles entries itself.

## Conditional application

```js
apply(config, { command }) {
  return command === 'build' && !config.build.ssr
}
```

Use a function when `'build'`/`'serve'` is not precise enough (for example, excluding SSR builds).

## Resolution

### Aliases

```js
resolve: {
  alias: {
    '@': '/absolute/path/to/src',
  },
}
```

- Object or array form (`{ find, replacement }`), array entries applied in order.
- Always use absolute filesystem paths for filesystem aliases; relative replacements are used verbatim and are a common source of "works in editor, fails in Vite".
- A regex `find` supports replacement patterns like `$1`.
- Keep `tsconfig.json` `paths` in sync, or turn on `resolve.tsconfigPaths`.

### Other resolve options

| Option | Default | Use |
|---|---|---|
| `dedupe` | none | Force one copy of a dependency in a monorepo |
| `conditions` | client conditions | Package `exports` conditions; non-inherited per environment |
| `mainFields` | client fields | `package.json` entry fields when `exports` does not resolve |
| `extensions` | `['.mjs','.js','.mts','.ts','.jsx','.tsx','.json']` | Extensionless imports; do not rely on this for custom types like `.vue` |
| `preserveSymlinks` | `false` | Resolve by original path instead of real path |
| `tsconfigPaths` | `false` | Use `tsconfig.json` `paths` |

For SSR, externalized dependencies resolve in Node, not through Vite's alias. Alias the actual package (for example with the `npm:` protocol) when an alias must apply to SSR externals.

### Debugging resolution

1. Reproduce with a single import in a minimal file.
2. Log the resolved id in a `resolveId` hook or with `--debug`.
3. Compare dev, build and SSR, because each can use different conditions.
4. Check for duplicate packages (`pnpm why <pkg>`), which often look like an alias bug.

## Plugin hygiene

- Pin versions and review what a plugin injects into output.
- Prefer an inline plugin in the config over a new package for a one-off transform.
- `vite-plugin-inspect` (community) shows the intermediate transform stack and is useful while debugging; it is a debugging aid, not a runtime dependency.
- Remove a plugin when its reason disappears. A stale plugin is an unpinned behavior change waiting to happen.
