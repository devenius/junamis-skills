# Testing Server Functions and Route Handlers

## When to load this reference

Load when writing direct tests for a Server Action or Route Handler, when deciding which framework module may be mocked, or when a test passes through the UI but the endpoint can still be called directly. The goal is to prove the server contract and the deny path without rendering the whole app.

## 1. What to test directly

| Question | Direct action/handler test | Browser test |
|---|---|---|
| Is invalid input rejected? | Yes, every branch | One representative invalid form |
| Is the caller authenticated or authorized? | Yes, no session, expired session, wrong role and wrong tenant | Redirect and one forbidden journey |
| Is the side effect correct? | Yes, against a real or containerised database | Not usually |
| Are status, headers and body correct? | Yes for handlers | Only when navigation depends on them |
| Is the form wired correctly? | No | Yes |
| Does a redirect land on the right page? | Assert the thrown redirect contract | Yes, final URL and content |
| Does revalidation refresh the UI? | Assert the call; prove outcome in integration or E2E | Yes |

Do not use a direct test to replace a browser test for streaming, hydration or navigation. Do not use a browser test to enumerate every validation branch.
## 2. Route Handler tests

### Constructing the request

```ts
import { GET, POST } from "@/app/api/invoices/[id]/route";

const request = new Request("http://localhost/api/invoices/42", {
  method: "GET",
  headers: { cookie: "session=test-session" },
});

const context = { params: Promise.resolve({ id: "42" }) };
const response = await GET(request, context);

expect(response.status).toBe(200);
expect(response.headers.get("content-type")).toContain("application/json");
await expect(response.json()).resolves.toMatchObject({ id: "42" });
```

Notes:

- Next.js 15+ types route context `params` as a Promise; pass `Promise.resolve(...)`. On 14 and earlier pass a plain object.
- If the generated `RouteContext` type rejects the test object, cast at the test boundary with a comment; do not weaken production types.
- For `POST`, set `content-type` and send JSON or `FormData` exactly as the client does. Use an absolute URL; the `Request` constructor rejects relative URLs.
- Read cookies and headers exactly as the handler does; a different auth format proves a different contract.

### Assertion matrix

| Case | Assert |
|---|---|
| Success | Status, content type, parsed body, no error envelope |
| Validation failure | 400, field errors, no database write |
| Unauthenticated | 401, no protected data, no write |
| Forbidden | 403, no protected data, no write |
| Missing resource | 404, no stack trace or internal ID leak |
| Server failure | 500 or mapped error, stable envelope, no secret |
| Caching | `cache-control` or framework cache header matches intent |
| Cookie write | `set-cookie` name, value shape, `HttpOnly`, `Secure`, `SameSite`, `Path` |
| Redirect | Status and `location`, or the framework's redirect response |

Use a real database for the side-effect cases. A mocked repository cannot prove that the tenant filter is applied in SQL or that a unique constraint maps to the expected error.

## 3. Server Function tests

### Calling the action

```ts
import { updateInvoice } from "@/app/actions";

const form = new FormData();
form.set("id", "inv_1");
form.set("amount", "1200");

await expect(updateInvoice(form)).resolves.toMatchObject({ ok: true });
```

- Use the same field names and encoding the form sends. A typed object test can miss a `FormData` parsing bug.
- Mock the request boundary only: the session lookup, `next/headers` and `next/cache`. Leave validation, authorization and database code real.
- If the action takes typed arguments instead of `FormData`, call it with those arguments and add one browser test for the form serialization.
- Assert the side effect against the database, then assert the returned envelope. Do not assert only that the repository mock was called.

### Validation and authorization

| Case | Expected |
|---|---|
| Missing required field | Validation error, no write |
| Invalid type or range | Validation error, no write |
| No session | Auth error or redirect, no write |
| Wrong role | Forbidden, no write |
| Wrong tenant | Not found or forbidden, no cross-tenant read |
| Expired session | Auth error or redirect, no write |
| Replayed request | Idempotent or explicitly rejected |

Assert "no write" with a database count or row version, not with a mock call. Authorization bugs often write before the check.

### Redirect and not-found control flow

`redirect()` and `notFound()` throw framework control-flow errors. They are not ordinary return values.

```ts
await expect(updateInvoice(form)).rejects.toMatchObject({
  digest: expect.stringContaining("NEXT_REDIRECT"),
});
```

- Inspect the digest or the framework's documented error shape; do not hard-code a full version-specific string.
- Do not wrap the call in a generic `try/catch` that converts the redirect into a 500 in production.
- For a not-found case, assert the `notFound` control flow or the rendered not-found boundary in E2E.
- If the action catches its own errors, test that it rethrows framework control flow rather than swallowing it.

### Revalidation and cookies

Mock `next/cache` with the functions the action calls, then assert the version-correct arguments after invoking it.

- In Next.js 16, `revalidateTag` takes a cacheLife profile; on 15 it takes one argument. Read the version before asserting.
- `updateTag` is Server-Action-only in 16. Do not call it from a Route Handler test and assume it is valid.
- A call assertion does not prove the UI refreshed. Add an integration or browser check for stale-then-fresh content.
- Cookies: assert the cookie store write and the response `set-cookie` where the action sets one. Provide a working cookie store rather than a spy that records nothing.
- Avoid mocking `next/navigation` wholesale. If `redirect` is mocked, the test no longer proves the redirect contract.

### When the action cannot be called directly

If request-scoped state cannot be supplied faithfully, extract the core use case into a plain function with explicit inputs (actor, tenant, payload, now), test every deny path there, and cover the thin wrapper's redirect and cookie behaviour in the browser. Do not claim the wrapper is covered by the core test.

## 4. Data and transaction isolation

- Run each action or handler test inside a transaction and roll it back, or use a unique tenant and clean up in `afterEach`.
- Apply real migrations to the test database. A schema built by `db push` or a mock can diverge from production.
- Use factories that create unique emails, slugs and IDs. Never rely on a shared seed row that another test can mutate.
- For cross-tenant tests, create two tenants and two sessions; assert both the allowed read and the denied read.
- Freeze the clock for expiry and scheduling assertions. Do not sleep until a token expires.
- Reset module state and caches between tests. A session cache or tag cache can leak across cases.

## 5. Pages Router equivalents

- API route: call the default export with mock `req` and `res` that provide what the handler reads, and assert through a small harness rather than a real server.
- `getServerSideProps`: call it with `{ req, res, query, params, resolvedUrl }` as needed and assert `props`, `redirect` or `notFound`.
- `next/router`: mock `useRouter` only for components that call it, return the methods used, and restore it afterwards. Never import App Router-only modules in a Pages Router test.

## 6. Completion checklist

- [ ] Success, validation, unauthenticated, forbidden, missing and server-error cases exist.
- [ ] Cross-tenant denial is asserted against a real database.
- [ ] The test uses the same session and request format as production.
- [ ] Framework control flow (redirect, not-found) is asserted, not swallowed.
- [ ] Revalidation and cookie writes are checked at the version-correct signature.
- [ ] No database write occurs on a denied path.
- [ ] Mocked modules are limited to the request boundary and are listed in the report.
- [ ] A browser test covers the form, redirect and refresh outcome where those are the contract.
- [ ] No secret, token or production record is used.
## Sources

- Next.js, *Route Handlers* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js, *Mutating Data* (page last updated 2026-10-14; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/mutating-data
- Next.js, *Authentication* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/authentication
- Next.js, *How to upgrade to version 16* (page last updated 2026-12-04; revalidation and async params; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Playwright, *Best Practices* (checked 2026-12-07): https://playwright.dev/docs/best-practices
