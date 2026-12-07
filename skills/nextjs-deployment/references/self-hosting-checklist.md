# Self-hosting checklist for Next.js

## When to load this reference

Load when deploying with `next start`, building a standalone Docker image, running multiple replicas behind a load balancer, or diagnosing cache, Server Action, image, streaming or shutdown failures on self-hosted infrastructure.

## Preflight

- [ ] Read the installed `next` version and confirm Node.js 20.9+ for Next.js 16.
- [ ] List required features: SSR, ISR, Cache Components, Server Actions, Proxy, image optimisation, streaming, Draft Mode, `after()`.
- [ ] Confirm the build command and whether Turbopack or webpack is in use. A custom webpack config fails Next.js 16's default build; use `--webpack` or migrate.
- [ ] Confirm where the cache will live and whether multiple replicas must share it.
- [ ] Identify build-time values, runtime values, `NEXT_PUBLIC_` values and secrets. Do not put secrets in the image.

## Output mode

| Mode | Produces | Use when |
|---|---|---|
| `next start` | Serves `.next` from the project | A normal Node deployment with the full project available |
| `output: "standalone"` | `.next/standalone` plus a minimal `server.js` | A small Docker image with traced runtime dependencies |
| `output: "export"` | `out/` static files | No server features are required |

Standalone output does **not** copy `public/` or `.next/static/` by default. Copy them after build:

```bash
cp -r public .next/standalone/
cp -r .next/static .next/standalone/.next/
node .next/standalone/server.js
```

Set `PORT` and `HOSTNAME` for the listening address, for example `PORT=8080 HOSTNAME=0.0.0.0`. Keep the standalone directory layout; moving `server.js` away from its traced files breaks the bundle.

## Docker packaging

A minimal Next.js image needs three things: the traced standalone output, the static assets, and a runtime that can write its cache.

```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN corepack enable && pnpm build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
```

Adjust the base image, package manager and `sharp` installation to the project. Keep the build multi-stage, run as non-root, copy `public` and `.next/static`, give the cache a writable path, keep `.env*` out of the build context, never pass secrets as build args, and pin Node and package-manager versions.

## Cache architecture

| Need | Configuration | Notes |
|---|---|---|
| Single instance, persistent disk | Default in-memory + disk cache | Works without a handler; survives restarts only if disk persists |
| Multiple replicas or ephemeral compute | `cacheHandler` for the server cache | Shared store such as Redis/S3; disable or bound in-memory caching |
| `'use cache'` entries | `cacheHandlers` (plural) | Stable top-level option in Next.js 16 |
| Tag invalidation across replicas | `refreshTags()`, `getExpiration()`, `updateTags()` | `revalidateTag` on one instance must reach the others |

A production handler must:

- store entries where every instance can reach them;
- bound the store with TTL or size-based eviction;
- serialize streams and non-JSON values such as `Buffer` and `Map`;
- index `APP_PAGE`, `APP_ROUTE`, `PAGES` and `fetch` entries by tag;
- handle timeouts, dropped connections and partial writes;
- return a miss or degrade on `get()` failure instead of throwing a render error.

`revalidatePath` is a convenience over tags. With a custom handler, confirm that path invalidation reaches all instances.

## Server Function encryption key

All instances in one deployment must use the same `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` at build time. It must be a base64-encoded AES key with a valid length (16, 24 or 32 bytes); Next.js generates 32-byte keys by default.

```bash
NEXT_SERVER_ACTIONS_ENCRYPTION_KEY=<base64-key> pnpm build
```

A mismatch causes "Failed to find Server Action" when a client invokes an action through a replica built with a different key. Rotate the key with a coordinated deploy, not instance by instance.

## Deployment identity and version skew

Set a `deploymentId` per deployment:

```js
module.exports = {
  deploymentId: process.env.DEPLOYMENT_VERSION || process.env.GIT_SHA,
}
```

When set, Next.js appends `?dpl=` to static asset URLs, sends `x-deployment-id` on navigations, returns `x-nextjs-deployment-id`, and triggers a hard navigation on mismatch. This protects clients from mixing assets and Server Action IDs across versions.

Limits:

- Next.js does not route on `?dpl=`. The host, reverse proxy or CDN must route to a consistent deployment.
- A hard navigation can lose client component state. Persist important state in the URL or storage.
- Immutable assets can accumulate across deployments and reduce skew, but HTML and action IDs still need deployment-consistent routing.
- `generateBuildId` gives rebuilds a consistent build ID; when `deploymentId` is set, the build ID is constant unless `generateBuildId` is explicit.

Test the skew path with two deployments before an incident.

## Image optimisation

- Install `sharp`; the default loader needs it when self-hosting.
- Provide a writable cache directory. A read-only filesystem without a handler breaks optimisation.
- On glibc Linux, check the Sharp memory allocator guidance if memory grows under image load.
- `minimumCacheTTL` defaults to 4 hours in Next.js 16. There is no cache invalidation API; change the source URL or delete cached files when an image must update sooner.
- Configure specific `remotePatterns` and required `qualities`; test direct `/_next/image` requests.
- A CDN or separate image service can replace the built-in optimiser via a custom loader. The loader then owns allowlists, resizing and caching.
- Static export has no default optimiser; use a custom loader.

## Streaming and the edge

The server can stream, but the path must not buffer:

- nginx buffers by default; set `X-Accel-Buffering: no` on responses.
- Load balancers must support chunked transfer or HTTP/2 streaming. Some cloud balancers and serverless modes buffer unless response streaming is enabled.
- CDNs may buffer or transform responses; verify with the provider's documentation and a timed chunk read.
- Compression can hold small chunks until it has enough data; check flush behaviour if first paint is late.
- PPR requires end-to-end streaming; without it the shell and dynamic content arrive together.

Verify through the real edge, not only against `localhost`.

## Lifecycle

- Separate readiness (dependencies and cache reachable) from liveness (process alive).
- Send `SIGINT` or `SIGTERM` and allow a drain period, commonly 10–30 seconds.
- `next start` finishes in-flight requests and pending `after()` callbacks before exit. Callbacks still running when the drain ends are lost.
- Use `after()` for best-effort work such as logging and analytics, not for durable jobs. Use a queue for work that must survive.

## Self-hosting checklist

- [ ] Standalone output builds and `server.js` starts with the expected `PORT`/`HOSTNAME`.
- [ ] `public` and `.next/static` are present in the runtime image.
- [ ] The process runs as non-root and the cache path is writable.
- [ ] Shared cache and tag coordination are configured for multiple replicas.
- [ ] `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` is identical across all instances.
- [ ] `deploymentId` is set and routing is deployment-consistent.
- [ ] `sharp` and a writable image cache are available.
- [ ] Streaming passes through the proxy, load balancer and CDN.
- [ ] A Server Action, a revalidation and an optimised image work on the target.
- [ ] Rollback uses the previous artifact and is compatible with the current data.

## Sources

- Next.js, *Self-hosting* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- Next.js, *output* (last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/output
- Next.js, *cacheHandlers* (last updated 2026-10-14; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers
- Next.js, *deploymentId* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId
- Next.js, *Image Component* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/image
- Next.js, *Streaming* (last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/guides/streaming
- Next.js, *Docker standalone example* (checked 2026-12-07): https://github.com/vercel/next.js/tree/canary/examples/with-docker
- Docker, *Multi-stage builds* (checked 2026-12-07): https://docs.docker.com/build/building/multi-stage/
