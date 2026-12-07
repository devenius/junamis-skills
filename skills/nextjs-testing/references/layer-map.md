# Next.js test layer map

## When to load this reference

Load when planning coverage for a Next.js feature, when a proposed test would not actually exercise the framework behaviour it claims to cover, or when deciding whether a case belongs in a unit, integration, handler, action or browser test.

## 1. Selection rules

1. Name the failure first. "Invoice update works" is not a risk; "tenant A can update tenant B's invoice" is.
2. Choose the cheapest layer that can fail for that reason. A lower layer that cannot observe the failure is not coverage.
3. Cross a real framework boundary at least once. Redirects, cookies, streaming, hydration and caching are not proven by mocks.
4. Keep one authoritative layer per rule. Duplicating every branch at every level slows the suite without adding confidence.
5. Put async Server Components and multi-step journeys in the browser unless the logic can be extracted cleanly.
6. Write the negative case before the happy path. Authorization, validation and isolation failures are the expensive ones.

## 2. Layer matrix

| Layer | Real in the test | Proves | Does not prove |
|---|---|---|---|
| Unit | Pure function, no framework | Validation, mapping, permission predicate, formatting | Serialization, request handling, rendering |
| Client component | DOM environment plus providers | Labels, events, pending/error state, focus within the component | Real routing, server authorization, streaming |
| Server Component (sync) | Renderer with resolved props | Markup, conditional branches, accessible structure | Async data, request APIs, streaming |
| Async Server Component | Browser and real server | Data fetch, streaming shell, final content, error boundary | Nothing beyond the rendered journey; internals stay opaque |
| Data access integration | Real database or container | Query filters, tenant scope, constraints, DTO shape | HTTP status, UI, cache semantics |
| Route Handler | Handler export plus `Request` | Parsing, status, headers, cookies, auth failure, body | Middleware/proxy coverage, browser navigation |
| Server Function | Action export plus `FormData` | Validation, authorization, side effects, revalidation calls, redirect flow | Form wiring, hydration, cache outcome unless integration |
| Cache integration | Real server plus cache layer | Cold/warm reads, tag invalidation, per-user isolation | Multi-instance coordination unless deployed |
| Browser E2E | Production build, browser, database | Streaming, hydration, redirects, cookies, navigation, focus | Every branch of pure logic cheaply |
| Visual/load | Browser or load generator | Layout regression, capacity | Functional correctness or authorization |

## 3. Behaviour-to-layer examples

| Behaviour | Primary layer | Supporting layer |
|---|---|---|
| Email format validation | Unit | Action test that the invalid form is rejected |
| Invoice ownership check | Data access plus action/handler | E2E with two tenants |
| Unauthenticated action call | Direct action invocation | Browser redirect to sign-in |
| Forbidden route handler | Direct handler invocation | Browser permission-denied journey |
| Streamed dashboard | Browser E2E | Data-function integration for the query |
| Cache tag invalidation after edit | Integration or E2E | Unit assertion on the revalidation call only if it is the contract |
| Redirect after save | Action test for the thrown redirect | Browser journey for the final URL and content |
| Hydration mismatch | Browser console assertion | Component test for the same markup where possible |
| Pagination links | Component test | Browser navigation and back/forward |
| 404 for a missing record | Action/handler or data test | Browser not-found page and status |

## 4. Async Server Components

The official Next.js testing guide states that some tools do not fully support async Server Components and recommends E2E over unit testing for them. Treat that as a harness limit, not an invitation to mock everything.

Three legitimate techniques:

1. **Data seam.** Extract the server-only data function. Test it against a real database with tenant and authorization inputs. This proves the query and its rules.
2. **Presentation seam.** Extract the pure rendering or mapping into a synchronous component or function. Test it with resolved props using component testing.
3. **Browser proof.** Render the real async page in a browser. Assert the shell, streamed content, error boundary and final interactive state.

What not to do:

- Mock `next/headers`, `next/navigation`, the data module and the child components together, then claim the page is tested.
- Convert the page to a Client Component only for testability. That changes the production behaviour.
- Assert a promise resolved or a function was called instead of asserting the user-visible result.

If the page fetches several resources, test one slow and one failing resource. A page that only works when every request succeeds is unfinished.

## 5. Route Handler and Server Function boundaries

| Contract element | Handler | Server Function |
|---|---|---|
| Input | `Request` with method, URL, headers, body | `FormData` or typed arguments |
| Auth | Session cookie or bearer token from headers | Session from cookies or injected auth context |
| Validation | Parse and reject with 400 | Parse and reject with a returned error or throw |
| Authorization | 401/403 and no side effect | Error or redirect, no side effect |
| Success | Status, headers, JSON or stream | Return value plus revalidation |
| Framework control flow | `Response.redirect`, cookies | `redirect()`, `notFound()`, cookie writes |
| Cache | `GET` not cached by default in 15+ | Revalidation APIs; `updateTag` is action-only in 16 |

The same domain rule should be tested once at the data layer and once through the entry point that can bypass the UI. A handler test does not need to repeat every query branch; it needs to prove the HTTP contract and the deny path.

## 6. Pages Router equivalents

| App Router | Pages Router test |
|---|---|
| Route Handler | Call the API route with mock `req`/`res` or the project's helper |
| Server Function | No equivalent; test the API route or the shared server function |
| Async Server Component | Test `getServerSideProps` as a function with request-like input |
| App page component | Pages are Client Components; component testing works with router mocks |
| `next/navigation` | `next/router`: mock `useRouter` only where the component calls it |
| Metadata export | Assert `next/head` output or the rendered document |

For a Pages Router app, do not introduce App Router assumptions, async `params` or Server Action patterns. Mock `next/router` per test with the methods the component uses, and restore it afterwards.

## 7. Risk register template

| Risk | Harm | Layer | Case | Evidence |
|---|---|---|---|---|
| Cross-tenant read | Critical | Data + E2E | Tenant A requests B's invoice | Test name and result |
| Forbidden mutation | Critical | Action/handler | Wrong role submits update | Test name and result |
| Auth redirect loop | High | E2E | Expired session hits protected route | Trace |
| Streaming stall | High | E2E | Slow data shows shell then content | Trace and assertion |
| Cache leak | High | Integration/E2E | User A sees user B's cached page | Test name |
| Hydration mismatch | Medium | E2E | Console error on load | Captured console log |
| Broken 404 | Medium | E2E | Missing record status and page | Test name |
| Validation gap | Medium | Unit + action | Invalid input rejected | Test name |

A risk with no layer is a gap. A risk with two authoritative layers is duplication; choose one and keep the other as a smoke check.

## 8. Completion checklist

- [ ] Every high-harm risk names a layer that can observe it.
- [ ] Async Server Components use E2E or extracted seams, not framework-heavy mocks.
- [ ] Deny paths exist at the action, handler and data boundary that can be reached without the UI.
- [ ] Streaming and hydration have a browser test.
- [ ] Pages Router tests do not assume App Router APIs.
- [ ] Each rule has one authoritative layer, with deliberate smoke checks elsewhere.
- [ ] The risk register records evidence and remaining gaps.

## Sources

- Next.js, *Testing* (page last updated 2026-02-03; async Server Component guidance; checked 2026-12-07): https://nextjs.org/docs/app/guides/testing
- Next.js, *Route Handlers* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js, *Mutating Data* (page last updated 2026-10-14; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/mutating-data
- Next.js, *Authentication* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/authentication
- Playwright, *Best Practices* (checked 2026-12-07): https://playwright.dev/docs/best-practices
