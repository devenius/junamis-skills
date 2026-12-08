---
name: sveltekit-backend
description: "Use for SvelteKit server-side work: +page.server and +layout.server load functions, +server endpoints, form actions, validation, cookies and sessions, hooks (handle, handleFetch, handleError), locals, CSRF/origin checks, streaming, and error shapes. Activate when adding or reviewing a server data path or mutation, wiring authentication into hooks, debugging a 4xx/5xx or cookie problem, or deciding between load, an action and an endpoint. Discovers the SvelteKit version, adapter and config location first, then applies a request-scoped, authorized and validated design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sveltekit
  category: full-stack
  kind: capability
---

# SvelteKit backend

## Purpose and activation

Own the server half of a SvelteKit app: reading data for a page, mutating it through a form action, exposing a `+server` endpoint, and the cross-cutting request pipeline in hooks. The outcome is a request-scoped path that authorizes before it reads, validates before it writes, chooses an explicit HTTP response shape, and has evidence behind it.

Activate when:

- adding or changing `+page.server.js` / `+layout.server.js` `load`, `actions`, or a `+server.js` handler;
- wiring sessions, cookies, `event.locals` or an auth guard into `handle`;
- validating form or JSON input and returning field errors;
- debugging a 403, 405, 500, a missing `Set-Cookie`, stale `locals` after an action, or `Cross-site POST form submissions are forbidden`;
- deciding whether a concern belongs in `load`, an action, an endpoint or a hook;
- streaming data from a server `load` or endpoint, or standardizing error shapes.

## When not to use

- Universal `load`, `prerender`/`ssr`/`csr` choices, client navigation or invalidation: use `sveltekit-rendering`.
- Layouts, page components, navigation UI or `use:enhance` presentation: use `sveltekit-frontend`.
- Adapters, build output, environment modules, deployment and rollback: use `sveltekit-deployment`.
- Svelte component syntax, runes, stores or reactivity: use `svelte` and its children.
- Generic API design, authorization policy, secret storage or transaction semantics: use `backend`, `authentication-authorization`, `security-secrets` and `database-transactions`; this skill covers the SvelteKit adaptation.
- Test strategy and coverage gates: use `testing`; keep only SvelteKit-specific scenarios here.

## Project discovery

Establish these before recommending an API. Record the evidence, not a memory of "current SvelteKit".

| Area | Evidence to collect |
|---|---|
| Versions | `@sveltejs/kit`, `svelte`, the adapter and Node in `package.json` plus the lockfile (`pnpm why @sveltejs/kit`). SvelteKit 3 requires Node `>=22.17`. |
| Config location | SvelteKit 3 configures the adapter and most options in `vite.config.js` via `sveltekit({ ... })`. SvelteKit 1/2 used `svelte.config.js`. Confirm which the project uses before editing. |
| Routes | Which `+page.server.js`, `+layout.server.js`, `+server.js`, `+page.js` and `+layout.js` files exist; where `actions` are exported; route groups and parameters. |
| Hooks | `src/hooks.server.js`, `src/hooks.client.js`, `src/hooks.js`; whether `handle` composes with `sequence()`. |
| Auth/session | Cookie names and flags, session store, how `event.locals` is populated, and where authorization actually happens. |
| Environment | `src/env.ts` with `defineEnvVars` (`$app/env/private`, `$app/env/public`) on 3.x, or legacy `$env/static/*` and `$env/dynamic/*` on 2.x. |
| Rendering | `prerender`, `ssr` and `csr` exports that affect whether server code runs at build or request time. |
| Data | Database client, ORM, validation library, serialization constraints and any transaction helper. |
| Acceptance | Observable status codes, redirect target, cookie attributes, response body shape and the test that proves them. |

If the SvelteKit major or config location cannot be established, stop before naming APIs and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: which request, who may make it, what changes, and what the response must contain.
2. **Discover the stack.** Fill the table above and capture a baseline check on the unmodified tree.
3. **Classify the task.** Page read, layout read, form mutation, JSON/HTTP endpoint, cross-cutting hook, or session plumbing.
4. **Choose the boundary.** Use the decision table below; name what belongs to a sibling skill.
5. **Design the request path.** Authorize first, then parse and validate, then execute (ideally one transaction), then shape the response. Keep the same order in every handler.
6. **Make state request-scoped.** Put per-request data in `event.locals` or local variables, never module-level mutable state. Session data stays behind an opaque cookie.
7. **Shape errors deliberately.** Expected validation problems return `fail()`; HTTP problems call `error()`; a successful POST redirects with `redirect(303, ...)`; unexpected errors go through `handleError`.
8. **Verify.** Exercise the path with and without JavaScript where relevant, assert status, headers and body, and record what was not checked.

### Choosing the boundary

| Need | Use | Watch |
|---|---|---|
| Read data for one page, server-only | `+page.server.js` `load` | Return only what the page needs; must be devalue-serializable. |
| Shared read for a layout | `+layout.server.js` `load` | A layout `load` does not rerun on every navigation; do not rely on it as the only auth check. |
| Mutate from an HTML form | `actions` in `+page.server.js` | Always `POST`; use `use:enhance` for progressive enhancement. |
| JSON API, webhook, non-form verb | `+server.js` | Returns a `Response`; layouts do not apply. |
| Cross-cutting request work | `handle` in `hooks.server.js` | Runs before actions; it does not rerun before the post-action `load`. |
| Rewrite server-side `fetch` | `handleFetch` | Forward cookies only to hosts you trust. |
| Log/sanitize thrown errors | `handleError` | Must never throw; hide unknown details. |

## Correctness, security and operations

- **Server-only means server-only.** Import private environment and database modules only from `+page.server.js`, `+layout.server.js`, `+server.js`, hooks, or server-only `#lib/server` modules (`$lib/server` on Kit 2). A universal `+page.js` runs in the browser.
- **Authorize every server entry.** Check the session in `handle` for broad route protection and again in the specific server `load`, action or endpoint when the rule is route-specific. A layout guard alone is insufficient because layout loads are cached across navigations and run concurrently with page loads.
- **Validate and coerce.** `request.formData()` and `request.json()` are untrusted. Check presence, type, length and allowed values; return only safe fields (never the password) with `fail(400 | 422, ...)`.
- **Cookies are a security boundary.** SvelteKit defaults `httpOnly` to `true`, `secure` to `true` outside development, and `path` to `/`. Set an explicit `sameSite`, `maxAge`/`expires`, and store an opaque session id rather than user data. Rotate the session on login and privilege change; `delete` it on logout.
- **CSRF/origin.** SvelteKit rejects cross-origin form-like `POST`/`PUT`/`PATCH`/`DELETE` requests using the trusted origin. Configure `paths.origin` when the origin is not derivable, and allow third parties only through `csrf.trustedOrigins` on 3.x (`csrf.checkOrigin` is deprecated and removed in 3.0). Checks apply in production, not local development. Behind `adapter-node`, set `ORIGIN` or the trusted `PROTOCOL_HEADER`/`HOST_HEADER`.
- **`locals` freshness.** `handle` runs before an action but not again before the `load` that follows it. If an action sets or deletes the session cookie, update `event.locals` in the action as well.
- **Serialization.** Server `load` results cross the wire with devalue (JSON plus `Date`, `Map`, `Set`, `BigInt`, `RegExp`, cycles). Do not return class instances, database rows containing secrets, or functions; use a transport hook for deliberate custom types.
- **Streaming.** Nested promises from a server `load` stream to the browser. Attach a `catch` to every streamed promise, and remember headers and status cannot change after streaming starts. Non-streaming platforms buffer.
- **Error shape.** Use `error(status, message, extra)` for HTTP errors, `+error.svelte` for page boundaries, and `src/error.html` for fallback responses. `+server` errors become JSON or an HTML fallback based on `Accept`. Unknown errors must reach users as a generic message with a correlation id, not a stack trace.
- **Resource limits.** Bound body size (adapter-node defaults `BODY_SIZE_LIMIT` to 512 kb), file uploads, query counts and rate. Read the request body once.
- **Idempotency and retries.** A double-submitted form must not double-charge or double-create; use a token, unique constraint or idempotency key.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Private module imported into client code | Move the import to a server-only file; check the browser build error, not only `dev`. |
| `Cross-site POST form submissions are forbidden` | Compare the request origin with the configured origin; set `paths.origin` or `ORIGIN`, or fix proxy header configuration. Do not disable the check. |
| Cookie set but not sent back | Inspect `Set-Cookie` for `path`, `secure`, `sameSite`, domain and expiry; the browser drops mismatches silently. |
| `locals` stale after login/logout | Update `event.locals` in the action, or redirect so `handle` runs on the next request. |
| 405 on form submit | The route has no matching action or HTTP method export; check the action name and `?/name` URL. |
| Action data never appears in `form` | The form posts to a different route/action than the one that returned data; align `action` and `use:enhance`. |
| `data` is not serializable | Return plain values, or add a deliberate transport; do not leak ORM entities. |
| Layout-only auth bypass | Move the guard to `handle` and/or the specific server `load`, action or endpoint. |
| Unhandled rejection while streaming | Attach a no-op or logging `catch` to each streamed promise. |
| Error details exposed to users | Route through `handleError`; log the original and return a safe shape. |
| Wrong status semantics | `fail` for validation, `error` for HTTP errors, `303` after a successful POST, `401` before `403`. |
| Blocked by missing version, credentials, database or environment | Report `blocked`; state the missing evidence and the smallest decision needed. |

## Verification and completion criteria

Run the project's own commands and record **passed**, **failed** or **not run**:

```bash
pnpm exec svelte-check --tsconfig ./tsconfig.json
pnpm build
pnpm exec playwright test
```

Add task-specific evidence:

- submit the form with JavaScript disabled and enabled; assert status, `Location` and rendered errors;
- inspect `Set-Cookie` attributes and confirm the session survives a reload;
- call the endpoint with `Accept: application/json` and `Accept: text/html`;
- request the route without a session and confirm `401`/`403` happens before any database work;
- send invalid input and confirm `400`/`422` with safe fields only;
- send a cross-origin `POST` against a production-like build and confirm it is rejected;
- force an unknown error and confirm a generic response plus a server-side log entry.

Complete when:

- the SvelteKit version, config location and adapter are recorded with evidence;
- every touched server entry point authorizes, validates and defines its response shape;
- cookies and `locals` are request-scoped and consistent after mutations;
- error paths are tested, not only the happy path;
- commands ran or are honestly marked not run, and residual risk is listed.

## Related first-party skills

Load on demand; none is mandatory.

- `sveltekit` and `sveltekit-frontend`, `sveltekit-rendering`, `sveltekit-deployment` - family entry and ready siblings; this skill owns only the server request/response path.
- `authentication-authorization` - session and authorization policy that this skill wires into hooks and route guards.
- `backend` - vendor-neutral API, validation and error-handling method.
- `security-secrets` - secret storage and cookie/session hardening beyond SvelteKit specifics.
- `database-transactions` - transaction boundaries around an action or endpoint.
- `testing` - test strategy; this skill supplies the SvelteKit scenarios.
- `typescript` - typing `App.Locals`, `App.Error`, `PageData` and `Actions` when the project uses TypeScript.
- `svelte` - component and reactivity questions at the boundary.

## External recommendations

None. `catalog/external-skills.yaml` has no SvelteKit-specific entry verified at authoring time, and none should be invented. Use the official SvelteKit documentation and first-party guidance. Any future external recommendation must be optional, disabled by default, license-checked and never bundled.

## Sources

- SvelteKit documentation: routing, loading data, form actions, hooks, errors, environment variables, `@sveltejs/kit` and `@sveltejs/kit/vite` references. https://svelte.dev/docs/kit (accessed 2026-12-08).
- npm registry: `@sveltejs/kit` 3.5.1, `svelte` 5.60.2, `vite` 8.4.2. https://registry.npmjs.org/@sveltejs/kit/latest (accessed 2026-12-08).
- Exact versions and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Server load and endpoints](references/server-load-and-endpoints.md) | Choosing between `load` and `+server`, shaping responses, streaming or handling errors |
| [Form actions and validation](references/form-actions-and-validation.md) | Building or reviewing an action, returning field errors or deciding on progressive enhancement |
| [Hooks and sessions](references/hooks-and-sessions.md) | Wiring `handle`, `handleFetch`, `handleError`, `locals`, cookies or a session guard |
| [Failure modes](references/failure-modes.md) | A specific server error, cookie problem, CSRF rejection or authorization gap needs a cause and recovery |
| [Sources](references/sources.md) | Verifying which page, package version or date supports a claim before citing it |
