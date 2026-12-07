# Target feature matrix for Next.js deployment

## When to load this reference

Load when choosing between a Node server, Docker, static export, an adapter platform or an edge-capable target, or when a proposed target must be rejected because it cannot preserve a required Next.js feature.

## Build the feature inventory first

List the features the application actually uses. Do not choose a target from a platform preference or a pricing page.

| Feature | Present? | Target requirement |
|---|---|---|
| Server-side rendering / dynamic rendering | | Node or compatible server runtime |
| ISR (time-based or on-demand) | | Persistent or shared cache; tag invalidation for on-demand |
| Cache Components / PPR | | Streaming; shared cache recommended for multi-instance |
| Server Actions | | POST handling with a streaming-capable server; shared encryption key across instances |
| Route Handlers with request data | | Node-compatible runtime; static export only for `GET`/`force-static` |
| Proxy / middleware | | Next.js 16 `proxy` is Node-only; edge requires `middleware` |
| Image optimisation | | `sharp` and a writable cache, or a custom loader |
| `after()` callbacks | | Graceful shutdown and a drain period |
| Draft Mode / cookies / headers | | Request-time server; unsupported in static export |
| Streaming / Suspense | | No buffering in proxy, load balancer, CDN or serverless mode |

A feature marked "present" is a hard requirement. A target that cannot support it is not a candidate, regardless of how well it handles the rest.

## Target comparison

| Target | Functional support | What you operate | Typical failure |
|---|---|---|---|
| Node.js with `next start` | All Next.js features | Process, reverse proxy, cache persistence, image runtime, TLS | No shared cache or streaming configuration |
| Docker with standalone output | All, in a traced minimal image | Image build, copied assets, non-root user, writable cache, `sharp` | Missing `public`/`.next/static` or a read-only cache |
| Static export (`output: "export"`) | Prerendered HTML/CSS/JS and static `GET` handlers only | CDN/static host, custom image loader, routing/404 rules | Server Actions, ISR, Proxy or dynamic routes silently unavailable |
| Adapter platform | Varies; verified adapters run the compatibility suite | Platform configuration and adapter version | Adapter assumes a capability the runtime does not provide |
| Edge-capable target | Limited and platform-specific | Edge runtime constraints and routing | Full Next.js APIs unavailable; Next.js 16 `proxy` cannot run on edge |
| Custom server | Full Node feature set, minus some framework optimisations | Custom routing and lifecycle | Framework assumptions broken by bespoke request handling |

Node.js is the minimum complete target: a single `next start` process supports Server Components, ISR, PPR/Cache Components, Server Actions, Proxy and `after()`. Streaming support is needed for progressive delivery, but responses still work without it and lose the performance benefit. The default image optimiser additionally needs `sharp`.

## Capability matrix

| Feature | Node | Docker standalone | Static export | Adapter | Edge |
|---|---|---|---|---|---|
| SSR / dynamic rendering | Yes | Yes | Build-time only | Platform | Limited |
| ISR | Yes | Yes with persistent/shared cache | No | Platform | Platform-specific |
| Cache Components / PPR | Yes | Yes with streaming | No | Platform | Platform-specific |
| Server Actions | Yes | Yes | No | Platform | Platform-specific |
| Proxy | Yes (Node only in 16) | Yes (Node only in 16) | No | Platform | Requires `middleware` |
| Image optimisation | Yes with `sharp` | Yes with `sharp` + writable cache | Custom loader only | Platform | Platform-specific |
| `after()` | Yes with drain | Yes with drain | No | Platform | Platform-specific |
| Streaming | Yes if edge supports it | Yes if edge supports it | No | Platform | Platform-specific |

"Platform-specific" means verify, do not assume. A broker or edge function that can serve HTML does not automatically support ISR cache tags, Server Action encryption or image optimisation.

## Functional versus performance fidelity

- **Functional fidelity** means every required feature works correctly. The adapter compatibility suite is the contract: if an adapter passes the full suite, the platform supports Next.js. This is binary.
- **Performance fidelity** means the feature meets its intended performance characteristics: the static shell served at CDN latency, ISR revalidation propagating quickly, images optimised near users. This is a spectrum.

A platform can be fully supported and still be slower than another. Do not reject a target for performance fidelity before checking functional fidelity, and do not accept a target for performance claims while a required feature is broken.

## Adapters and verified status

An adapter transforms the standard Next.js build for a platform. `adapterPath` is a stable top-level option from Next.js 16.2; platforms can also set `NEXT_ADAPTER_PATH`. Adapters run at build time and can change output layout and configuration, but they cannot add a runtime capability the platform lacks.

A verified adapter is open source and runs the full Next.js compatibility test suite. Verification status, supported features and adapter versions change; check the current Next.js deployment documentation and the platform's own docs at deployment time. An unlisted or community integration is not proof of support, and a listed integration is not proof that every feature is enabled in your configuration.

When evaluating a non-verified adapter, test the exact features in the inventory: a Server Action round trip, a revalidation, an optimised image, Proxy, streaming and a rolling deploy. Record the versions and results.

## Static export boundary

`output: "export"` produces `out/` with HTML/CSS/JS. It is a different product surface, not a deployment flag. Unsupported features include:

- Server Actions, ISR, Proxy/middleware, cookies, Draft Mode and request-dependent Route Handlers;
- rewrites, redirects and headers configured in `next.config`;
- dynamic routes with `dynamicParams: true`, or without `generateStaticParams()`;
- the default image loader; a custom loader is required;
- intercepting routes;
- Cache Components and Partial Prefetching.

A marketing site can be exported. An application that mutates data usually needs a separate backend, a different target, or a split architecture with a static front end and a server API. State the split explicitly; do not let a feature disappear at build time.

## Edge and Proxy constraints

- Next.js 16 renames `middleware` to `proxy`; the exported function is `proxy`. The `proxy` runtime is Node.js and cannot be configured to edge.
- To keep edge middleware, keep `middleware` until the edge path is supported. A blind rename changes the runtime.
- Flags follow the rename, for example `skipMiddlewareUrlNormalize` becomes `skipProxyUrlNormalize`.
- Static export does not support Proxy. A Node server supports it with no extra configuration.
- Edge compute can be useful for routing, auth redirects and lightweight responses, but full rendering, ISR and image optimisation remain origin capabilities unless the adapter proves otherwise.

## Decision rules

1. Reject a target that cannot support a required feature.
2. Prefer the simplest complete target: Node or Docker unless a platform provides a verified feature advantage the project needs.
3. Use static export only when the inventory contains no server feature and the routing model fits generated files.
4. Use an adapter when the platform is chosen for operational reasons and the required features pass verification.
5. Do not choose edge for a full Next.js app without a documented, tested support matrix.
6. Record the decision, the rejected alternatives and the feature that drove it.

## Sources

- Next.js, *Deploying* (last updated 2026-08-06; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/deploying
- Next.js, *Deploying to Platforms* (last updated 2026-03-30; checked 2026-12-07): https://nextjs.org/docs/app/guides/deploying-to-platforms
- Next.js, *Static Exports* (last updated 2026-12-02; checked 2026-12-07): https://nextjs.org/docs/app/guides/static-exports
- Next.js, *Self-hosting* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- Next.js, *adapterPath* (last updated 2026-09-29; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/adapterPath
- Next.js, *How to upgrade to version 16* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
