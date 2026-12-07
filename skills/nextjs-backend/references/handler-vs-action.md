# Handler versus action

## When to load this reference

Load when choosing between a Route Handler, a Server Action and a direct server-side data call, or when an existing endpoint uses the wrong primitive. Load it before writing the first line of a mutation, particularly when an external caller, a webhook, a file or a cacheable `GET` is involved.

## 1. Ask who calls it

The caller decides more than the code style.

| Caller | Usual surface | Reason |
|---|---|---|
| A form or button inside the app | Server Action | Native form integration, pending state, single-roundtrip re-render |
| A client component event handler | Server Action inside a transition | Supported invocation path and sequential dispatch |
| A Server Component rendering data | Direct data-layer call | No internal HTTP hop; works during prerender |
| A partner, mobile app or third party | Route Handler | Public HTTP contract with explicit status and headers |
| A webhook provider | Route Handler | Raw body, signature verification, provider-controlled retry |
| A cron job or another service | Route Handler | Bearer token or signature, explicit idempotency |
| A browser upload | Route Handler or signed-URL flow | Streaming, size limits and object storage |
| A stream or long-lived response | Route Handler | `ReadableStream`, SSE or NDJSON |

If the only caller is your own UI and the operation is a mutation, an action is usually the smallest correct surface. If anything outside the React tree must call it, use a Route Handler and define the HTTP contract.

## 2. Compare the semantics, not the syntax

| Property | Server Action | Route Handler |
|---|---|---|
| Invocation | React action or client transition; POST only | Any exported HTTP method |
| Public reachability | Yes, via direct POST with the action ID | Yes, a public URL |
| Contract | TypeScript arguments and return value; no status code of your choosing | Method, path, status, headers, body and content type |
| Caching | Not a cacheable `GET`; revalidation is explicit | `GET` can opt into caching; other methods are not cached |
| Streaming | Not the primary interface | Native `ReadableStream` support |
| External client | Not a sensible public API | Designed for it |
| Progressive enhancement | Forms work before hydration | Plain HTTP, no React assumption |
| Parallel dispatch | Client dispatches one at a time | Independent requests can run in parallel |
| Body limit | 1 MB default for action requests | Host and proxy limits; stream when large |
| Redirect | `redirect()` throws a control-flow exception | Return a `3xx` or construct a response |
| Revalidation | `revalidatePath`, `revalidateTag`, `updateTag`, `refresh` | Set cache headers or call revalidation explicitly |
| Best use | In-app mutation tied to UI state | Public API, webhook, file, stream, explicit HTTP semantics |

A Server Action can return data and a re-rendered route in one response. A Route Handler returns exactly what you construct. Choose the one whose semantics match the caller; do not use an action as a private RPC channel or a handler as a substitute for a data call.

## 3. Route Handler mechanics

- A `route.ts` lives in the `app` directory. There cannot be a `route.ts` and a `page.tsx` at the same route segment.
- Export `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD` and `OPTIONS` as needed. An unsupported method returns `405`. If `OPTIONS` is absent, Next.js adds it and sets `Allow` from the exported methods.
- Route Handlers do not participate in layouts or client-side navigation. Link to them with a plain `<a>`, not `<Link>`.
- Dynamic params are async in current versions: `const { id } = await ctx.params`. Use the generated `RouteContext<'/users/[id]'>` type where available.
- `Request` and `Response` are the baseline. `NextRequest` adds `nextUrl` and cookie helpers; `NextResponse` adds `json`, `redirect` and `rewrite` helpers. A plain `Response.json()` is sufficient for many handlers.
- Read the body once. `request.json()`, `request.formData()` and `request.text()` consume it; clone only when a verification step also needs the raw bytes.
- A `GET` is not cached by default from Next.js 15. Opt in with the route config or a cache function when the contract allows it, and set `Cache-Control` and `Vary` deliberately.
- Do not fetch your own Route Handler from a Server Component. It adds a network hop and fails during prerender.

## 4. Server Action mechanics

- `'use server'` at the top of a file marks every export; inside a function body it marks that function. A Client Component cannot define one but can import one from a `'use server'` module.
- Actions receive `FormData` when used with `<form action>`; otherwise they receive the arguments the client passes. Arguments and return values must be serializable.
- The client dispatches actions sequentially. Three rapid clicks run one after another; `Promise.all` over actions does not parallelize them. Put parallel work inside one action, a Route Handler or a Server Component.
- After a mutation, call `revalidatePath`, `revalidateTag`, `updateTag` or `refresh` as the product requires. `updateTag` is for read-your-writes; `revalidateTag` with a stale profile does not trigger an immediate re-render.
- `redirect()` throws. Place revalidation before it, and do not wrap it in a `try/catch` that swallows the control-flow exception.
- Action request bodies are capped at 1 MB by default (`experimental.serverActions.bodySizeLimit`). A large file does not belong in an action.
- Next.js compares `Origin` with `Host` (or `X-Forwarded-Host`) and rejects mismatches. Configure `allowedOrigins` for a proxy or CDN, but do not treat the check as authorization.
- Action IDs are encrypted and cached for at most 14 days; a new build can change them. A client on an old build can receive "Failed to find Server Action"; surface a retry path. Keep `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` stable across self-hosted instances.

## 5. Anti-examples

| Anti-example | Problem | Correct choice |
|---|---|---|
| `POST /api/update-profile` called only from one form | Reinvents an action with no external contract | Server Action |
| A Server Action used by a partner integration | No stable HTTP contract, status or content negotiation | Route Handler |
| A Server Action that returns `{ status: 401 }` | The caller must interpret an application status; no HTTP semantics | Throw or return a typed error; use a handler if HTTP status matters |
| An action that trusts `ownerId` from the form | Client-controlled authorization | Derive the owner from the session |
| A Route Handler that calls the repository five times in a loop | N+1 and no transaction boundary | One data-layer function or unit of work |

## 6. Pages Router parity

A Pages Router app uses `pages/api/*.ts` with `NextApiRequest` and `NextApiResponse`. Do not assume Route Handlers or Server Actions exist.

| Concern | App Router | Pages Router |
|---|---|---|
| File | `app/**/route.ts` | `pages/api/**/*.ts` |
| Handler | Exported method functions | One default handler with `req.method` |
| Status | `Response` status | `res.status(code)` |
| JSON | `Response.json()` | `res.json(body)` |
| Body | `request.json()` / `formData()` | `req.body`, parsed by `bodyParser` |
| Raw webhook body | Read `request.text()` before parsing | `export const config = { api: { bodyParser: false } }` |
| CORS | Manual headers or `OPTIONS` | Not set by default; same-origin only |
| Auth | Session helper in the handler | Session helper in the handler |

Keep the same validation, authorization and error envelope across routers. A route moved from `pages/api` to `app/api` should not silently change its status contract.

## 7. Checklist

- The caller and the contract are named before the primitive is chosen.
- External callers, webhooks, uploads and streams use a Route Handler.
- In-app form mutations use an action with its own authorization.
- No `route.ts` conflicts with a `page.tsx` at the same segment.
- Dynamic params are awaited in the installed version.
- Action arguments and return values are serializable and minimal.
- Revalidation happens before a redirect; no `try/catch` swallows it.
- The body limit and streaming strategy match the payload.
- Pages Router advice stays in `req`/`res` terms.

## Sources

- Next.js, *Route Handlers*, last updated 2026-12-03, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js, *Mutating Data*, last updated 2026-10-14, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/mutating-data
- Next.js, *Server Actions and Mutations*, last updated 2026-11-11, accessed 2026-12-07: https://nextjs.org/docs/app/guides/server-actions
- Next.js, *Backend for Frontend*, last updated 2026-12-04, accessed 2026-12-07: https://nextjs.org/docs/app/guides/backend-for-frontend
- Next.js, *API Routes* (Pages Router), last updated 2026-12-03, accessed 2026-12-07: https://nextjs.org/docs/pages/building-your-application/routing/api-routes
- React, *Server Functions*, accessed 2026-12-07: https://react.dev/reference/rsc/server-functions
- React, *useActionState*, accessed 2026-12-07: https://react.dev/reference/react/useActionState
