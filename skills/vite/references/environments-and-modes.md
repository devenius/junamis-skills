# Environments and modes

## When to load this reference

Load when behavior depends on `import.meta.env`, `.env` files, `--mode`, `NODE_ENV`, the `client`/`ssr`/custom environments, or `define` replacements.

## Modes

A mode selects which `.env.[mode]` file loads. It is not the same as `NODE_ENV`.

| Command | `NODE_ENV` | Mode |
|---|---|---|
| `vite build` | production | production |
| `vite build --mode development` | production | development |
| `NODE_ENV=development vite build` | development | production |
| `NODE_ENV=development vite build --mode development` | development | development |

Corresponding values:

| Command | `import.meta.env.PROD` | `import.meta.env.DEV` |
|---|---|---|
| `NODE_ENV=production` | true | false |
| `NODE_ENV=development` | false | true |
| `NODE_ENV=other` | false | true |

`import.meta.env.MODE` follows `--mode`, not `NODE_ENV`.

Why it matters: a staging build (`--mode staging`) is still a production build by default. Minification and `PROD` stay on; only the env file changes. Use a mode to vary configuration, and `NODE_ENV` to vary build semantics, but know which one you changed.

## `.env` files

Loaded from `envDir` (default: project root), highest precedence first among files:

```
.env.[mode].local
.env.[mode]
.env.local
.env
```

- Existing process variables have the highest priority and are not overwritten.
- Mode-specific files win over generic ones, but generic variables still load.
- `dotenv-expand` expands `$VAR`; escape a literal `$` as `\$`.
- Files load at Vite start; restart after editing.
- Bun auto-loads `.env` before Vite, which can interfere.

## Exposed variables

- Only `envPrefix`-prefixed variables (default `VITE_`) reach client source.
- Values are strings; convert numbers and booleans yourself.
- Never store secrets in `VITE_*`; they are bundled into the client.
- Built-ins: `MODE`, `BASE_URL`, `PROD`, `DEV`, `SSR`.
- HTML can use `%VITE_NAME%` replacement.
- Augment `ImportMetaEnv` in `vite-env.d.ts` for types; avoid `import` statements in that file or augmentation breaks.

## `define`

```js
define: {
  __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
}
```

- Values must be JSON-serializable strings or single identifiers.
- Replacements are textual and happen at build time.
- Declare the globals for TypeScript.
- Do not use `define` to smuggle secrets into the client.

## Environments

Vite models at least `client` and `ssr` during development; build includes `ssr` only when configured. The Environment API (release candidate in Vite 8) allows more, for example `server`, `edge` or a Cloudflare `workerd` environment.

```js
export default {
  build: { sourcemap: false },
  optimizeDeps: { include: ['lib'] },
  environments: {
    server: {},
    edge: { resolve: { noExternal: true } },
  },
};
```

- Environments inherit top-level options unless documented otherwise.
- A few options (for example `optimizeDeps`) apply only to `client` and are marked non-inherit.
- `server.ssrLoadModule` and the mixed `server.moduleGraph` remain for backward compatibility.
- Per-environment plugin hooks receive `this.environment`.

Version note: the Environment API is a release candidate in Vite 8 and some APIs are still experimental. Do not present it as fully stable, and check the installed major's docs.

## `import.meta.env.SSR`

Statically replaced, so server-only branches tree-shake:

```js
if (import.meta.env.SSR) {
  // server only
}
```

Use it instead of sniffing `window`.

## Debugging

```bash
vite --debug                 # resolved config and mode
vite build --mode staging
NODE_ENV=production vite build
```

- Print `import.meta.env.MODE`, `PROD`, `DEV`, `SSR` in the app to confirm.
- Search the built client bundle for any value that should have stayed server-side.

## Checklist

- [ ] The intended mode is passed on every command.
- [ ] `NODE_ENV` and mode were considered separately.
- [ ] Only `VITE_`/`envPrefix` values reach the client.
- [ ] No secret is present in `dist/`.
- [ ] `import.meta.env` types are declared.
- [ ] The environment (client/ssr/custom) for the change is named.
