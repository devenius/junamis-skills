# Platform deploy and rollback

Load when containerizing, adding health checks, choosing a deploy procedure, or planning a rollback.

## Node server and container

`adapter-node` produces a runnable server. The image needs the build output, `package.json` and production dependencies.

```dockerfile
# Pin a specific patch tag that matches the supported Node line.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && pnpm prune --prod

FROM node:24-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/build ./build
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
USER node
EXPOSE 3000
ENV PORT=3000 HOST=0.0.0.0
CMD ["node", "build"]
```

Adjust the base image and commands to the project's package manager and Node version; SvelteKit 3 requires Node `>=22.17`. Do not bake secrets into the image.

Runtime variables worth setting deliberately:

- `ORIGIN` (or `PROTOCOL_HEADER`/`HOST_HEADER`) behind a proxy;
- `ADDRESS_HEADER`/`XFF_DEPTH` only behind trusted proxies;
- `BODY_SIZE_LIMIT` if uploads exceed the 512 kb default;
- `SHUTDOWN_TIMEOUT`, `KEEP_ALIVE_TIMEOUT`, `HEADERS_TIMEOUT` to fit the platform;
- `PORT`/`HOST` or `SOCKET_PATH`.

Graceful shutdown: handle `SIGTERM`/`SIGINT`, stop accepting, drain, then close pools. Listen for `sveltekit:shutdown` to close database connections. Use an init process if the app is PID 1 and does not reap zombies.

## Health checks

Add a cheap endpoint, for example `src/routes/healthz/+server.js`:

```js
export function GET() {
  return new Response('ok', { headers: { 'cache-control': 'no-store' } });
}
```

- Separate liveness (process is up) from readiness (dependencies are usable).
- Keep it unauthenticated but uninformative: no versions, env values, stack traces or dependency details.
- Do not let it hit a slow database on every probe; if readiness checks a dependency, bound the timeout.
- Configure the platform probe and the container `HEALTHCHECK` to the same path.

## Deploy procedures

### Node/container

1. Build an immutable image tagged with the commit or release id.
2. Start it with the target environment; wait for readiness.
3. Shift traffic (load balancer, platform release, blue/green).
4. Watch error rate, latency and logs.
5. Keep the previous image for rollback.

### Vercel

`adapter-vercel` emits the platform output. Per-route `config` can set `runtime`, `regions`, `memory`, `maxDuration` and `isr` (`expiration` required, optional `bypassToken`, `allowQuery`). ISR is only for content every visitor may share. Use `vercel env pull` for local values. Enable skew protection when available.

### Cloudflare

`adapter-cloudflare` builds a Worker plus static assets. Deploy with `npx wrangler deploy` or the Git integration. Confirm the worker size, bindings and that `fs` is not used. Headers/redirects files only affect static assets, not SvelteKit-rendered responses.

### Netlify

`adapter-netlify` options include `edge`, `nodeVersion`, `split` and `publish`. `edge: true` and `nodeVersion` are mutually exclusive. Platform context is available as `event.platform.context`.

### Static

`adapter-static` output is just files. Upload atomically, set the correct content types and cache headers, configure `trailingSlash`, and keep a `404.html`/fallback where the host needs it.

## Release versioning and skew

- Set a deterministic `version.name` (commit SHA) in the SvelteKit config so clients can detect a new deployment.
- Hashed assets from the old deployment may disappear after a deploy. SvelteKit detects version-skew errors and hard-reloads, losing client state.
- Platform skew protection (for example cookies pinning a deployment) reduces this; understand its caveats with multiple tabs.
- Deploy HTML and assets atomically. Avoid serving new HTML with old assets.

## Rollback

Before deploying, know:

1. the exact previous artifact or platform deployment id;
2. who can trigger rollback and how;
3. whether the database migration is backward compatible with the old code (expand/contract, not destructive in the same release);
4. how to verify the rollback (same smoke checks);
5. whether caches or ISR entries must be purged.

Rollback is redeploying the previous immutable artifact, not rebuilding from a branch. Never rewrite history or force-push to "roll back" production. If a migration is not backward compatible, the rollback plan must include the data step or the release must be split.

## Smoke tests after deploy

- Home page and one prerendered route return `200` with expected content.
- One dynamic route renders.
- One form action succeeds and sets the expected cookie.
- An unauthenticated protected route returns `401`/`302`.
- A hashed asset referenced by the HTML loads.
- Health endpoint returns `200`.
- Logs show no new error spike, and the deployed version id matches the artifact.

Record each result as passed, failed or not run.
