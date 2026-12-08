# Environment variables, modes and the dev server

Deep notes for `vite-configuration`. Load when working with `import.meta.env`, `.env.*`, modes, proxy, host, HMR or CORS.

## Built-in constants

| Constant | Meaning |
|---|---|
| `import.meta.env.MODE` | Current mode string |
| `import.meta.env.BASE_URL` | Value of `base`; statically replaced, must appear literally |
| `import.meta.env.PROD` | `true` in production |
| `import.meta.env.DEV` | Opposite of `PROD` |
| `import.meta.env.SSR` | `true` in the server environment |

Custom variables are exposed only when they start with `envPrefix` (default `VITE_`). Values are always strings, even numbers and booleans; parse them explicitly.

## `.env` files and precedence

Loaded from `envDir` (default project root):

```
.env                # all cases
.env.local          # all cases, git-ignored
.env.[mode]         # that mode only
.env.[mode].local   # that mode only, git-ignored
```

Precedence, highest first:

1. Variables already in the process environment (for example `VITE_X=1 vite build`).
2. Mode-specific files (`.env.[mode].local`, then `.env.[mode]`).
3. Generic files (`.env.local`, then `.env`).

Vite uses dotenv and dotenv-expand, so `$VAR` expands; escape `$` with `\$`. Files load at startup: restart after editing. Add `*.local` to `.gitignore`.

## Modes vs `NODE_ENV`

These are different concepts:

| Command | `NODE_ENV` | Mode |
|---|---|---|
| `vite build` | `production` | `production` |
| `vite build --mode development` | `production` | `development` |
| `NODE_ENV=development vite build` | `development` | `production` |
| `NODE_ENV=development vite build --mode development` | `development` | `development` |

`import.meta.env.PROD`/`DEV` follow `NODE_ENV`; `import.meta.env.MODE` follows the mode. A staging build is `vite build --mode staging` with a `.env.staging` file.

`NODE_ENV` can also be set in a `.env.[mode]` file, but keep the two concepts straight when debugging why the wrong values appear.

## Exposure rules

- `envPrefix` defaults to `VITE_`. Vite errors if it is set to `''`.
- To expose one unprefixed value, use `define: { 'import.meta.env.X': JSON.stringify(process.env.X) }`.
- Everything exposed is public. API keys, tokens and passwords belong on a server or in serverless functions.
- HTML supports `%CONST%` replacement from `import.meta.env`; a missing name is left as-is rather than replaced with `undefined`.

## Dev server options

| Option | Default | Notes |
|---|---|---|
| `server.host` | `'localhost'` | `0.0.0.0`/`true` exposes the LAN |
| `server.port` | `5173` | Falls forward to the next free port unless `strictPort` |
| `server.strictPort` | `false` | Exit instead of changing port |
| `server.allowedHosts` | `[]` | `true` is a DNS-rebinding risk; list hosts explicitly |
| `server.cors` | localhost origins only | `true` lets any site read your source; list origins |
| `server.proxy` | none | `http-proxy-3`; keys match path prefixes, `^` for RegExp |
| `server.hmr` / `server.ws` | enabled | Configure WebSocket host/port/path behind a proxy |
| `server.fs.strict` | `true` | Restricts serving outside `server.fs.allow` |
| `server.fs.allow` | workspace root | Do not widen to an unrelated parent |
| `server.fs.deny` | `.env*`, keys, `.git`, etc. | Setting it replaces the default list |
| `server.middlewareMode` | `false` | For an SSR server owning the HTTP server |
| `server.origin` | none | Origin for generated dev asset URLs |
| `server.warmup` | none | Pre-transform frequently used files |

## Proxy

```js
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:4567',
      changeOrigin: true,
      rewrite: (p) => p.replace(/^\/api/, ''),
    },
  },
}
```

- Requests whose path starts with the key are proxied; matching requests are not transformed by Vite.
- With a non-relative `base`, each key must be prefixed with the base.
- WebSocket proxying needs `ws: true`. Vite does not validate WebSocket origins; the target must. `rewriteWsOrigin` bypasses origin checks and can enable CSRF.
- `configure` gives access to the proxy instance.
- For custom middleware, write a plugin with `configureServer` instead of abusing the proxy.

## Preview server

`vite preview` serves the built output. `preview.port` defaults to `4173`. `preview.proxy`, `cors`, `headers`, `host`, `https` and `open` default to their `server` counterparts. Preview is not a production server; use it to check the artifact behaves, then test the real deployment separately.

## HMR and WebSocket

- The HMR client connects over WebSocket. Behind a reverse proxy, the proxy must forward WebSocket traffic.
- If the connection fails, the client may fall back to connecting directly, printing a fallback message you can usually ignore.
- To avoid the fallback, set `server.strictPort = true` and match `server.ws.clientPort` to `server.port`, or give `server.ws.port` a different value.
- WebSocket-related fields moved from `server.hmr` to `server.ws`; the old ones are deprecated but still synced.
