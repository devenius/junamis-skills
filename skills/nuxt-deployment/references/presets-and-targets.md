# Nitro presets, build output and deployment targets

## When to load this reference

Load when choosing where a Nuxt build will run, when the app builds but the host serves nothing, or when you need to know exactly what `.output` contains before wiring a container or platform.

## How a preset is selected

Nitro compiles one codebase to different output shapes. Precedence and sources:

1. `NITRO_PRESET` environment variable (recommended for CI/CD).
2. `--preset` argument to the Nitro/Nuxt build.
3. `nitro.preset` in `nuxt.config.ts`.
4. Zero-config provider detection in the CI environment.

Zero-config detection is documented for AWS Amplify, Azure, Cloudflare, Firebase App Hosting, Netlify, Stormkit, Vercel and Zeabur. Other providers need an explicit preset, for example Zephyr. Turborepo's strict environment mode can hide the detection variables; the Nitro docs mention allowing them explicitly or using loose mode.

**Do not invent a preset name.** Verify it in the installed Nitro package or its docs, because Nitro 3 renamed some presets from Nitro 2.

## Node.js targets

| Preset | Use | Notes |
|---|---|---|
| `node_server` | Default production output; any Node host or container | `.output/server/index.mjs` runs a standalone server |
| `node_cluster` | Multi-core Node host | `NITRO_CLUSTER_WORKERS` controls workers; defaults to available parallelism |
| `node_middleware` | Embed in an existing Node server | Exports a middleware function instead of starting a listener |

Run the built server:

```bash
NODE_ENV=production node .output/server/index.mjs
```

- Default port `3000`; `NITRO_PORT` or `PORT` overrides it.
- `NITRO_HOST` or `HOST` sets the bind address. Set it to an interface the platform can reach in a container; do not assume the default fits every host.
- `NITRO_UNIX_SOCKET` makes it listen on a socket instead of TCP.
- `NITRO_SSL_CERT` and `NITRO_SSL_KEY` enable HTTPS for testing only; terminate TLS at a reverse proxy in production.
- `NITRO_SHUTDOWN_DISABLED`, `NITRO_SHUTDOWN_SIGNALS`, `NITRO_SHUTDOWN_TIMEOUT` and `NITRO_SHUTDOWN_FORCE` control graceful shutdown. Defaults are `SIGINT SIGTERM`, 30 s and forced exit.
- Set `NODE_ENV=production`; Vue Router strips development warnings only in production.

## Static and client-only targets

- `nuxt generate` (equivalent to `nuxt build` with `nitro.static: true`, or `nuxt build --prerender`) crawls links, renders routes and writes `.output/public`. There is no server in the output, so server endpoints do not work.
- With `ssr: true` you get prerendered HTML plus `_payload.json`; with `ssr: false` you get an SPA shell in `index.html`.
- Static builds also emit `200.html` (SPA fallback) and `404.html` (not-found fallback). Point the host at the file it expects. `nuxt build` with route-rule prerendering does not add them automatically; add a rule for `/200.html` if needed.
- `experimental.prerenderErrorPages` can server-render `error.vue` into `404.html`.
- Hybrid rendering with route rules is documented as not available under `nuxt generate`; use `nuxt build` when you need both static and dynamic routes.

## Serverless and edge

- Edge-side rendering runs Nitro on CDN edge servers. Nuxt documents Cloudflare Pages (git integration), Vercel edge (`NITRO_PRESET=vercel-edge`) and Netlify Edge Functions (`NITRO_PRESET=netlify-edge`). Verify the current name in the installed Nitro.
- Edge runtimes have no Node APIs, no filesystem, short request budgets and restricted sockets. Check every dependency, database driver and `event.node` access.
- Serverless functions can fan out into many instances. Bound database pools and avoid in-memory caches that must be shared.
- Platform detection can choose a preset you did not intend. Print the resolved preset in the build log.

## What `.output` contains

```
.output/
  public/            # static assets, prerendered HTML, _payload.json
  server/
    index.mjs        # entry for the node presets
    chunks/          # server bundles
```

- `.output` is regenerated on every build; never edit it and never commit it.
- A missing `server/index.mjs` usually means a static or platform-specific preset.
- Confirm the entry point the host expects before deploying.

## Compatibility date

Nitro presets use a compatibility date to lock platform behavior. New projects get the current date; update it deliberately and re-test the deployment afterwards. A stale date can keep old behavior; a jumped date can change multiple defaults at once.

## Target checklist

- [ ] Preset verified and matches the host's expected entry point.
- [ ] Server or static output confirmed by inspecting `.output`.
- [ ] Port, host and base URL configured for the target.
- [ ] Node version satisfies the installed Nuxt/Nitro `engines`.
- [ ] Edge/serverless constraints checked for every dependency.
- [ ] Compatibility date reviewed and recorded.
