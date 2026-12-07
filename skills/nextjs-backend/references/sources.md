# Sources and version notes for Next.js server endpoints

## When to load this reference

Load when a recommendation depends on the installed Next.js or React version, when an endpoint's caching or runtime behaviour is in question, or when you need the official page and date behind a claim. Load it before repeating a version-specific statement in a review, migration plan or incident report.

## 1. Version gates

| Claim | Applies from | Discovery step | Fallback if older |
|---|---|---|---|
| `params` in a Route Handler context is a Promise: `await ctx.params` | Next.js 15 async request APIs; synchronous access removed in 16 | `next --version`; inspect a typed handler and generated types | On 14 and earlier, use the synchronous signature that version documents |
| `RouteContext<'/path/[id]'>` type is generated | `next typegen`, introduced in 15.5 | Check the generated types and the installed version | Use an explicit local context type |
| `proxy` replaces `middleware` and runs on Node.js only | 16 | Check the root file name and exported function | On 15 and earlier, use `middleware` as documented |
| `after()` is stable | 15.1 | Check the import from `next/server` and the installed version | On 15.0, `unstable_after`; on 14, use a queue |
| Route Handler `GET` is not cached by default | 15 | Inspect the route and the installed major | On 14, verify the default before relying on it |
| `fetch` is not cached by default | 15 | Inspect the call and the installed major | On 14, the default was cached |
| Server Actions are stable and enabled by default | 14 | Check the installed version and any flags | On 13, verify support and configuration |
| Action requests are POST-only and capped at 1 MB by default | 14+ | Inspect `next.config` and the request size | Lower or raise `bodySizeLimit` deliberately |
| Action IDs are cached for at most 14 days and can change on a new build | Current documented security behaviour | Check the deployment and the error message | Surface a refresh-and-retry path on any version |
| `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` is stable across instances | Self-hosted multi-instance deployments | Check the environment configuration | Set it before scaling beyond one instance |
| `experimental.serverActions.allowedOrigins` and `bodySizeLimit` remain experimental config | 14+ | Check the installed config schema | Use the keys that version documents |

Version discovery is mandatory: read `package.json`, the lockfile and `next --version`. Do not infer from a blog post or from the "latest" documentation when the project is pinned.

## 2. Claim-to-source map

| Claim | Source | Caveat |
|---|---|---|
| Route Handlers support `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`; unsupported methods return `405` | Next.js, *Route Handlers* | `OPTIONS` may be added automatically |
| A `route.ts` cannot coexist with a `page.tsx` at the same segment | Next.js, *Route Handlers* | The handler takes over all verbs for that path |
| Route Handlers are not cached by default | Next.js, *Route Handlers* | `GET` can opt into caching; other methods are not cached |
| Server Actions are reachable by direct POST | Next.js, *Mutating Data* and *Data Security* | Framework protections reduce risk but do not authorize |
| Server Actions use POST only and are dispatched sequentially from the client | Next.js, *Mutating Data* and *Server Actions* | The server does not queue actions; each request runs independently |
| Action bodies default to 1 MB | Next.js, *Server Actions* | `bodySizeLimit` changes it; platform limits still apply |
| `redirect()` throws a control-flow exception | Next.js, *Mutating Data* | Revalidate before redirecting |
| `after()` is best-effort and not retried | Next.js, *after* | Use a durable queue for must-complete work |
| `proxy` buffers request bodies and truncates above its limit | Next.js, *Backend for Frontend* | Exclude upload routes from the matcher |
| A CDN can serve `Cache-Control: public` without invoking the handler | Next.js, *Backend for Frontend* | Never cache authenticated data publicly |
| Idempotency keys should be stored with a request fingerprint and a response | IETF HTTPAPI draft; provider documentation | The draft is not a standard; follow the project's contract |
| Signature verification needs the raw body and constant-time comparison | Stripe and GitHub webhook documentation; Node.js crypto | Provider algorithms differ; follow the provider's exact header and scheme |

## 3. Protocol and platform sources

- **RFC 9110** defines method semantics, status codes, conditional requests and `Location`. Use it when a status choice is disputed.
- **RFC 9111** defines HTTP caching, validators and freshness. Cache policy for Next.js routes belongs to `nextjs-caching`; this skill only sets contract-driven headers.
- **MDN** is useful for explaining a header or status to a reviewer, but RFC 9110 is the normative reference.
- **Provider webhook documentation** (Stripe, GitHub) is authoritative for signature headers, timestamp tolerance and retry behaviour. Do not invent a scheme.
- **Node.js crypto** documents `timingSafeEqual`. It throws if the buffers differ in length, so compare lengths first.

## 4. How to re-verify a claim

1. Run `next --version`; read the installed `next` and `react` versions from the lockfile.
2. Open the official page for the installed major, not only the latest page.
3. Confirm whether the API is stable, experimental, deprecated or removed.
4. Reproduce the behaviour with a local request or a test.
5. Record the command, version and observed response. If the environment is unavailable, mark the claim unverified.

Useful checks:

```bash
next --version
curl -i -X POST http://localhost:3000/api/example \
  -H 'content-type: application/json' \
  --data '{"example":true}'
```

Do not run destructive or authenticated checks against production. Use a disposable environment and test credentials.

## 5. Limits of this reference

- It does not replace the project's API style guide, resource model or versioning policy.
- It does not define the authorization model; `nextjs-authentication` does.
- It does not define transaction isolation; `database-transactions` (planned) does.
- It does not cover every provider's webhook algorithm; the provider's documentation wins.
- It describes Next.js 14 through 16 and must still be checked against the installed minor.

## Sources

- Next.js, *Route Handlers*, last updated 2026-12-03, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js, *Mutating Data*, last updated 2026-10-14, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/mutating-data
- Next.js, *Server Actions and Mutations*, last updated 2026-11-11, accessed 2026-12-07: https://nextjs.org/docs/app/guides/server-actions
- Next.js, *Data Security*, last updated 2026-11-11, accessed 2026-12-07: https://nextjs.org/docs/app/guides/data-security
- Next.js, *Backend for Frontend*, last updated 2026-12-04, accessed 2026-12-07: https://nextjs.org/docs/app/guides/backend-for-frontend
- Next.js, *after*, last updated 2026-12-01, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/functions/after
- Next.js, *connection*, last updated 2026-12-01, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/functions/connection
- Next.js, *Upgrading: Version 16*, last updated 2026-12-04, accessed 2026-12-07: https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *API Routes* (Pages Router), last updated 2026-12-03, accessed 2026-12-07: https://nextjs.org/docs/pages/building-your-application/routing/api-routes
- React, *Server Functions*, accessed 2026-12-07: https://react.dev/reference/rsc/server-functions
- React, *useActionState*, accessed 2026-12-07: https://react.dev/reference/react/useActionState
- RFC 9110, *HTTP Semantics*, June 2022, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- RFC 9111, *HTTP Caching*, June 2022, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9111.html
- Node.js, *crypto.timingSafeEqual*, accessed 2026-12-07: https://nodejs.org/api/crypto.html#cryptotimingsafeequalmessagedigest-algorithm-key
- Stripe, *Verify webhook signatures*, accessed 2026-12-07: https://docs.stripe.com/webhooks/signature
- GitHub, *Validating webhook deliveries*, accessed 2026-12-07: https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries
- IETF HTTPAPI, *The Idempotency-Key HTTP Header Field* (Internet-Draft), accessed 2026-12-07: https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
