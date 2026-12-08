# Child selection and portability

## When to load this reference

Load when a Hono request is broad, when more than one child could apply, or when the real question is whether code can move between runtimes.

## Selection matrix

| Symptom or question | Primary child | Why |
|---|---|---|
| Middleware does not run, runs twice, or runs after the handler | `hono-routing` | Registration order, path scope and `c.next()` semantics |
| `c.get('x')` is undefined in one route | `hono-routing` | Context is request-scoped and set only by middleware that ran |
| Body/query/param validator accepts the wrong things | `hono-routing` | Validator target, coercion, bounds and `c.req.valid` |
| `hc` compiles but the response type is wrong | `hono-routing` | Route type inference and the client/server type boundary |
| `fs`, `Buffer`, `process` or a native module fails on an edge runtime | `hono-runtime` | Node compatibility and portability |
| A binding is missing or typed as `any` | `hono-runtime` | `c.env` typing and platform services |
| CPU, memory, body, subrequest or stream duration limit hit | `hono-runtime` | Platform limits and durable alternatives |
| `waitUntil` work disappears | `hono-runtime` | Background-work guarantees |
| Auth middleware rejects preflight | `hono-security-testing` | CORS/auth ordering |
| JWT accepted without signature, issuer or audience checks | `hono-security-testing` | Verification policy |
| Cross-tenant record returned | `hono-security-testing` plus `database-security` | Authorization at the query boundary |
| Errors return HTML or stack traces | `hono-security-testing` | Error envelope and redaction |
| No denial tests | `hono-security-testing` | Request-level verification |

## Cross-domain composition

Load a cross-domain skill only when the underlying decision is outside the Hono family:

- `backend-http-api` / `api-design-rest` for resource modeling, status codes and pagination.
- `backend-validation` for schema, coercion and bounds independent of Hono.
- `typescript` / `typescript-contracts` for typed context, bindings and client inference.
- `nodejs` / `nodejs-runtime` when the Node adapter, process, signals or `nodejs_compat` behavior is the cause.
- `authentication` / `authentication-authorization` for identity and policy models; `authentication-oauth-oidc`, `authentication-sessions` and `authentication-service-auth` for protocol details.
- `security-web-security` for generic CORS, CSRF, header and rate-limit reasoning; `security-secrets` for secret storage.
- `database` / `database-transactions` for persistence; `database-security` for tenant enforcement.
- `message-queues` (planned) for durable work that `waitUntil` cannot guarantee.
- `testing` / `testing-integration` for test strategy.
- `observability` / `observability-logging` for telemetry and redaction.
- `cloudflare` / `cloudflare-workers` (planned) only when the target is Cloudflare; `vercel` (planned) for Vercel platform operations.
- `devops-deployment` for release pipelines; `reliability-incident-response` for an active incident.

Do not load a skill whose concern the Hono family already owns, and do not load the whole list for one route.

## Portability decision

Classify the code before claiming anything:

| Class | Examples | Evidence needed |
|---|---|---|
| Web-Standards portable | `Request`/`Response`, `URL`, `fetch`, `crypto.subtle`, `TextEncoder`, streams, `FormData` | A smoke test on a second adapter |
| Adapter-specific | `serve()` from `@hono/node-server`, `Deno.serve`, Bun server options, platform `fetch` exports | Named adapter and local tooling |
| Binding-specific | KV, D1, R2, Durable Objects, Queues, Hyperdrive, service bindings, Node `c.env.incoming` | Binding type and emulation |
| Compatibility-flag-dependent | `nodejs_compat`, `process.env` population, polyfills | Compatibility date and flags |

Rules:

- A binding is not portable. Abstract it behind an interface if the app must run elsewhere, and test both implementations.
- `process.env` is not available on Workers by default; use `c.env` or Hono's `env()` helper from `hono/adapter`.
- A package is portable only if it has edge-compatible exports; check the bundle, not only the source import.
- Claim portability only after running a second adapter. Otherwise say "designed to be portable; only <adapter> was exercised".

## Intentionally runtime-specific

Staying on one runtime is a valid decision. Record it: which features you use, what the fallback is, and how the coupling is isolated (for example one module that implements a storage interface). Do not recommend migrating runtimes to fix a local bug, and do not mix platform account operations into application code.
