# Runtime verification for Next.js deployments

## When to load this reference

Load before declaring a deployment healthy, when staging behaves differently from local, after a rolling deploy, or when you need evidence that cache, streaming, Server Actions, images and version skew work on the target.

## Verification standard

A green build proves compilation. Runtime verification must show the target preserves each required feature, with commands, timestamps and observed results. Separate:

- **Build evidence:** artifact exists, output mode is correct, expected files are present.
- **Runtime evidence:** a request or action on the target returns the expected result, not merely a process that is up.
- **Operational evidence:** readiness, shutdown, cache coordination and rollback are understood.

Do not verify by local behaviour, platform claims or a 200 home page.

## Artifact inspection

```bash
# Build identity and output mode.
node -p "require('next/package.json').version"
ls -la .next/BUILD_ID .next/standalone/server.js 2>/dev/null
find .next/standalone -maxdepth 2 -type d | sort | head -30

# Standalone must include the app's static assets if the CDN does not serve them.
test -d .next/standalone/.next/static && echo "static present"
test -d .next/standalone/public && echo "public present"

# Inspect what the deployment claims about itself.
cat .next/BUILD_ID
rg -n "deploymentId|NEXT_DEPLOYMENT_ID" next.config.*
```

For a non-standalone Node deployment, confirm `.next` is present next to the application. For static export, confirm `out/index.html`, `out/404.html` and representative route files exist.

## Smoke matrix

Adapt paths to the app. Prefer read-only GETs; use a controlled mutation only for the Server Action check.

| Check | Request | Expected |
|---|---|---|
| Home page | `GET /` | 200, expected title/content, no error overlay |
| Dynamic route | `GET` a representative SSR/ISR URL | 200 with real data, not a shell-only error |
| Static asset | `GET` a hashed `/_next/static/...` file | 200, immutable cache header |
| Cache header | `HEAD` a prerendered route | `Cache-Control` matches the intended policy |
| Dynamic header | `HEAD` a user-specific route | `private, no-cache, no-store` where appropriate |
| Image optimiser | `GET /_next/image?url=...&w=...&q=75` | 200 with an allowed format; 400 for a disallowed quality |
| Proxy behaviour | `GET` a path the Proxy rewrites/redirects | Expected final route, no loop |
| Server Action | Submit the form or call the action once | Expected mutation/result; no "Failed to find Server Action" |
| Revalidation | Trigger the documented ISR/tag path | All instances serve the new content within the stated window |
| Streaming | Timed chunk reader on a route with Suspense | Multiple chunks with non-zero inter-chunk time |
| Not found | `GET` an unknown route | 404 page, not a 500 or a client-side error |

Record status, latency and a content assertion for each row.

## Headers and caching

```bash
curl -sSI https://app.example.com/ | sed -n '1,20p'
curl -sSI https://app.example.com/_next/static/<hashed-file>
curl -sSI https://app.example.com/dashboard
```

Check:

- immutable hashed assets use `public, max-age=31536000, immutable`;
- ISR responses use the documented `s-maxage` and `stale-while-revalidate`;
- dynamic/user-specific responses are private and not stored by a shared cache;
- the CDN forwards `Accept` for image format negotiation and honours `Vary`;
- deployment headers (`x-nextjs-deployment-id`) are present when a deployment ID is configured;
- a proxy does not strip or rewrite headers the app depends on.

A correct header that the CDN ignores is not a pass; verify with a second request and an origin cache HIT/MISS.

## Streaming verification

Use a chunk reader through the real edge:

```js
const res = await fetch('https://app.example.com/dashboard', {
  headers: { 'Accept-Encoding': 'identity' },
})
const reader = res.body.getReader()
const decoder = new TextDecoder()
const start = Date.now()
for (;;) {
  const { done, value } = await reader.read()
  if (done) break
  console.log(`+${Date.now() - start}ms`, decoder.decode(value).length)
}
```

Expected: an early shell chunk, then later chunks for Suspense regions. If everything arrives at once, test without compression, then check nginx (`X-Accel-Buffering: no`), the load balancer's streaming mode, the CDN and any serverless response buffering.

A bot user agent may intentionally receive a non-streamed, fully rendered document. Test it separately rather than treating the difference as a failure.

## Server Actions and encryption

1. Build all instances with the same `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`.
2. Submit the action through the load balancer several times so requests can land on different replicas.
3. Confirm the mutation and the returned UI.
4. Check logs for "Failed to find Server Action" or decryption errors.
5. Repeat after a rolling deploy, including a request from a client that loaded the previous build.

## Revalidation and shared cache

- Trigger the documented revalidation path (time-based, `revalidateTag`, `revalidatePath`, or a Server Action mutation).
- Read the affected page through each replica or through the load balancer with repeated requests.
- Confirm the new value appears within the documented window on every instance.
- Check that a tag invalidation is not trapped in one process-local cache.
- Verify that a cache outage degrades to a render/miss rather than a 500.

For ISR, state the revalidate interval and the observation window. "It updated" is not evidence if the test waited longer than the interval and the cache had already expired naturally.

## Image optimisation

```bash
curl -sSI "https://app.example.com/_next/image?url=%2Fhero.jpg&w=1200&q=75"
curl -sSI "https://app.example.com/_next/image?url=%2Fhero.jpg&w=1200&q=90"
```

Expect the first to succeed with an allowed format and cache header, and the second to fail if 90 is not in `images.qualities`. Check a remote image against `remotePatterns`, and check that a read-only filesystem or missing `sharp` does not turn image requests into 500s.

For static export, verify the custom loader's URLs directly; there is no `/_next/image` endpoint.

## Version skew

Test with two builds when possible:

1. Load a page from deployment A in a browser.
2. Deploy B and route new requests to B.
3. Navigate or submit an action from the A client.
4. Confirm the documented behaviour: a hard navigation to B, or a controlled error. No silent chunk-load failure or stale action call.

Check that static asset URLs include the deployment query when configured, and that the host/CDN routes by deployment rather than only by hostname. Next.js does not route on `?dpl=` itself.

## Lifecycle

- Hit readiness and confirm it fails when a required dependency is unavailable, not only when the process is down.
- Send `SIGTERM` during an in-flight request and a pending `after()` callback.
- Confirm the process drains within the configured period and does not drop the request.
- Confirm durable work is in a queue, not only in `after()`.

## Rollback evidence

Before completion, record:

- the previous artifact, image digest or build ID;
- the database/schema compatibility of the old and new versions;
- whether the cache format or encryption key changed;
- who decides to roll back and the trigger threshold;
- the command or platform action, without executing it as part of verification.

## Report template

```
Environment:   staging, https://staging.example.com
Artifact:      image sha256:..., build ID ..., deployment ID ..., commit ...
Build:         Next.js 16.x, Turbopack, output standalone
Checks:
  /                     200, 180 ms, cache: private (dynamic)
  /_next/static/...     200, immutable
  /dashboard            streamed: shell +320 ms, content +1.4 s
  Server Action         success across 3 replicas, no key error
  Revalidation          all 3 replicas updated within 4 s
  /_next/image?q=75     200, image/webp
  old-client navigation hard reload to current deployment
Lifecycle:     SIGTERM drained in 8 s, after() completed
Not verified:  CDN behaviour in APAC, mobile field LCP
Rollback:      previous digest ..., schema compatible, owner ...
```

## Sources

- Next.js, *Self-hosting* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- Next.js, *Deploying* (last updated 2026-08-06; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/deploying
- Next.js, *Streaming* (last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/guides/streaming
- Next.js, *deploymentId* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId
- Next.js, *cacheHandlers* (last updated 2026-10-14; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers
- Next.js, *Image Component* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/image
- Next.js, *Static Exports* (last updated 2026-12-02; checked 2026-12-07): https://nextjs.org/docs/app/guides/static-exports
