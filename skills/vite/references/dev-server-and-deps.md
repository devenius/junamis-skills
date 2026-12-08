# Dev server and dependency pre-bundling

## When to load this reference

Load when development behaves differently from the build, dependencies reload repeatedly, HMR is wrong, the proxy misroutes, or the dev server exposes files it should not.

## What the dev server is

Vite serves source as native ESM and transforms files on request. It is not the production build: it does not apply `build.target`, minify, hash assets or bundle the application. A dev-only success is not a build success.

```bash
vite            # start dev server (aliases: vite dev, vite serve)
vite --force    # re-bundle dependencies
vite --host     # listen on LAN addresses
```

Default port is 5173; Vite tries the next free port unless `server.strictPort` is true.

## Dependency pre-bundling

Pre-bundling runs in development only. It:

1. Converts CommonJS/UMD dependencies to ESM so named imports work.
2. Collapses packages with many internal modules into one request (for example `lodash-es`).

It is performed with Rolldown and cached in `node_modules/.vite`.

Cache invalidation is based on:

- the lockfile content (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `bun.lock`, ...);
- the patches folder modification time;
- relevant fields in `vite.config`;
- `NODE_ENV`.

If resolution seems stale, restart with `--force` or delete `node_modules/.vite`. Do not edit the cache by hand.

### When to include or exclude

```js
export default defineConfig({
  optimizeDeps: {
    include: ['large-cjs-package', 'linked-dep'],
    exclude: ['small-esm-package'],
  },
});
```

- `include` when an import is not statically discoverable (created by a plugin transform), when a dependency is CommonJS or large, or when a linked monorepo package is not ESM.
- `exclude` when a small package is already valid ESM and can be served directly.
- Linked workspace packages are treated as source, not pre-bundled. They must be ESM or be included.

A "new dependency discovered, reloading" loop usually means an import appears only after transformation. Add it to `include` and restart.

## HMR

- Frameworks provide HMR through plugins (`@vitejs/plugin-react`, `@vitejs/plugin-vue`, `@sveltejs/vite-plugin-svelte`).
- Plugins can implement custom HMR with `handleHotUpdate` and `server.ws.send`.
- If HMR silently stops, check plugin order, `server.hmr` settings and whether the changed module is SSR-only.
- SSR-only module changes do not reload the browser by default; frameworks handle it, or a custom plugin must.

## Proxy

```js
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ''),
      },
    },
  },
});
```

- Keys match a path prefix, or a RegExp when they start with `^`.
- Requests handled by the proxy are not transformed by Vite.
- With a non-relative `base`, prefix each proxy key with the base.
- WebSocket proxying needs `ws: true`; Vite does not check the WebSocket origin, so the target must.
- `rewriteWsOrigin` can bypass origin checks; use with care.

## Filesystem and host security

- `server.allowedHosts` guards against DNS rebinding. Setting it to `true` lets any site reach the dev server; keep an explicit list.
- `server.cors` defaults to localhost origins. `true` lets any website read your source; keep it narrow.
- `server.fs.strict` is on by default and restricts serving files outside the allowed roots.
- `server.fs.allow` extends the allowed roots (needed in some monorepos).
- `server.fs.deny` blocks `.env*`, certificates, keys and `.git` by default. If you replace it, include the defaults you still want.
- `public/` files are served without filtering; never put secrets there.

## Common dev-only failures

| Symptom | Cause | Fix |
|---|---|---|
| Page reloads in a loop | Late-discovered dependency | `optimizeDeps.include`, restart `--force` |
| Old package code after upgrade | Browser cache or stale pre-bundle | Disable cache, `--force` |
| Proxy 404 | Path/base mismatch | Align key and `base`, check rewrite |
| HMR no-op | Plugin not applied in serve, or SSR-only module | Check `apply`, `enforce`, plugin docs |
| 403 from `/@fs/` | File outside `server.fs.allow` | Extend allow or fix the import |
| Source exposed on LAN | `host: true` plus weak `allowedHosts`/`cors` | Restrict hosts and origins |

## Verification

```bash
vite --force
curl -I http://localhost:5173/
curl -s http://localhost:5173/src/main.ts | head
```

- Confirm the changed module is served and transformed.
- Confirm proxy requests reach the backend.
- Confirm no secret is reachable at a dev URL.
