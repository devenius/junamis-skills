---
name: rust-web-api
description: "Use when designing or reviewing the HTTP surface of a Rust web service: axum or actix-web routing, extractors, typed responses, error mapping with IntoResponse or ResponseError, request validation, Tower/actix middleware, and the OpenAPI boundary. Independently selectable from the rust-web family; does not own persistence, runtime operations or the Rust language itself."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rust-web
  category: backend
  kind: capability
---

# Rust web API

The HTTP surface is where Rust's type system either helps or gets in the way. A handler signature
is an implicit contract: extractor order decides what can consume the body, the return type decides
the response, and the error type decides what a client sees when anything fails. In axum that
contract is expressed with `FromRequestParts`, `FromRequest` and `IntoResponse`; in actix-web with
`FromRequest`, `Responder` and `ResponseError`. This skill keeps the contract explicit and uses the
installed framework's model rather than a remembered one.

## Purpose and activation

The outcome is an HTTP layer whose routes, extractors, responses, errors, validation and
middleware are deliberate, typed and covered by a test that exercises the router without a live
socket where possible. Version-dependent advice is gated on the discovered framework and major.

Activate when:

- adding or reviewing routes, handlers, path/query/body extraction, or response types;
- designing an application error type and its mapping to status codes and bodies;
- validating input and deciding where validation belongs;
- ordering middleware or Tower layers, or debugging why a layer does not see a request;
- defining or reconciling an OpenAPI document with the handlers;
- a rejection or 500 exposes the wrong information, or an extractor fails mysteriously.

## When not to use

- **Pool sizing, transactions, migrations or database errors:** use `rust-web-data`.
- **Runtime, shutdown, tracing, timeouts, health, containers:** use `rust-web-operations`.
- **Framework choice or overall service layout:** use `rust-web`.
- **Ownership, traits, generics or error-enum design in isolation:** use `rust-language`.
- **Cancellation, `Send`/`'static`, blocking or backpressure:** use `rust-async`.
- **Generic HTTP semantics, pagination or error envelopes:** use `backend-http-api` or
  `api-design-rest`.
- **Authentication protocol or authorization policy:** use `authentication` or
  `authentication-authorization`; this skill only wires the result into extractors.
- **A live incident:** use `reliability-incident-response` first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Framework | `Cargo.lock`: `axum` (0.8.9 current on 2026-12-08), `actix-web` (4.22.0 current), or another. Major changes APIs. |
| Router shape | `Router::new().route/nest/merge/fallback` or `App::new().service/scope`; how state is attached (`with_state`, `app_data`). |
| Extractors | Every extractor in use, including custom ones; which consume the body; what rejection type each returns. |
| Responses | Return types per handler: `Json<T>`, `(StatusCode, Json<T>)`, `impl IntoResponse`, `Result<T, E>`, actix `impl Responder`. |
| Errors | The application error enum, its `IntoResponse`/`ResponseError`, the status mapping, and whether internal detail leaks. |
| Validation | serde attributes (`deny_unknown_fields`, `rename_all`), validator/garde, manual checks, and whether errors are structured. |
| Middleware | Layers in order: tracing, timeout, body limit, compression, CORS, auth, rate limit; `from_fn` vs Tower vs actix `wrap`. |
| OpenAPI | Generator (utoipa, aide, paperclip or hand-written), where schemas live, and whether routes are registered in one place. |
| Tests | `oneshot`/`actix_web::test`, fixtures, rejection tests, error-shape tests, and whether a socket is needed. |

```bash
rg -n "Router::new|\.route\(|\.nest\(|\.merge\(|App::new|\.service\(|\.scope\(" src/
rg -n "FromRequest|FromRequestParts|IntoResponse|ResponseError|impl Responder" src/
rg -n "Json<|Query<|Path<|Form<|State<|web::Json|web::Path|web::Data" src/
rg -n "ServiceBuilder|\.layer\(|middleware::from_fn|\.wrap\(" src/
rg -n "utoipa|aide|paperclip|openapi" Cargo.toml src/
```

## Workflow

1. **Inventory the surface.** Record framework and major, router shape, extractors, response and error types, middleware, and the test harness.
2. **Trace one request.** For the affected route, list every extractor in order, the handler, the service call, the response conversion and the error path.
3. **Bound the task.** Decide whether it is routing/extraction, response/error, validation, middleware, or OpenAPI. Name the sibling or cross-domain skill for anything else.
4. **Choose the smallest change.** Add a route, a typed error variant, a validation step or one layer at the owning scope. Do not change global behaviour to fix one handler.
5. **Preserve the contract.** Keep existing status codes, field names and error shapes unless the task changes them. Treat a response type as public API.
6. **Implement and test.** Add a router-level test for success, a rejection and an error mapping. Run `cargo check`, the focused test and `cargo clippy`.
7. **Report.** State the framework and versions, the changed contract, the evidence and what was not covered.

## Correctness, security and operations

**Extractor order.** In axum, only one extractor may consume the body and it must be last; `FromRequestParts` extractors can precede it in any order. A second body extractor is a compile error or a confusing runtime rejection. In actix-web every handler argument is a `FromRequest`; order still matters for what has already consumed the payload.

**Typed responses.** Return a concrete type where the contract matters (`Json<T>`, `(StatusCode, Json<ErrorBody>)`) rather than `impl IntoResponse` that hides it. `Result<T, E>` is a response when `E: IntoResponse` (axum) or `E: ResponseError` (actix). Use it so `?` maps errors once.

**Error mapping.** One application error enum. Client errors carry a stable code and message; internal errors log the cause and return a generic body. Never put SQL, IO paths, backtraces or panic text in a response. Map database unique/foreign-key violations to 409/422 in the API layer, not by string-matching in the handler.

**Validation.** Deserialize first, then validate. `deny_unknown_fields` when extra fields are a risk. Return a structured error listing field paths, not a single string. Validation belongs in a reusable function or extractor that the handler and tests share.

**Middleware.** Layers are an onion. Record the intended order and verify it with a request that must hit one before another. Typically tracing and request IDs are outermost, then limits and timeouts, then auth, then routing. Body-limit layers must be positioned so they can actually reject an oversized body; a timeout that never sees the response is false assurance. CORS preflight must be answered before auth.

**OpenAPI.** Generate the document from the same types the handlers use, or keep the hand-written document next to the routes and test it. Drift between the router and the spec is the normal failure. Register routes and their schemas in one place; a test that lists the router's paths and compares them with the document catches missing entries.

Version-dependent advice: axum 0.8 uses `{id}` path syntax where 0.7 used `:id`, and several handler/layer APIs differ. actix-web 4 differs from 3. Confirm the installed major and its changelog.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Body extractor not last | Compile error or 415/400 at runtime | Move the body extractor to the end |
| Extractor rejection leaks internals | 400/422 body contains framework debug text | Custom rejection with a stable error shape |
| 500 exposes SQL or panic | Response body contains query or backtrace | Public error enum; log the cause |
| Layer order wrong | Oversized body accepted; timeout never fires | Reorder; assert 413/408 in a test |
| Auth after CORS preflight | Preflight returns 401 | Handle `OPTIONS` before auth, or configure CORS outermost |
| State missing at runtime | 500 from `Extension`/`Data` extraction | Register state before routes; prefer typed `State` |
| Route shadowing | A wildcard or nested route consumes a specific path | Order specific routes first; test the paths |
| OpenAPI drift | Document lists a path or field the router does not serve | Generate from types; add a path-comparison test |
| Validation too late | Invalid data reaches the service or database | Validate at the boundary and test the rejection |

When the framework major cannot be determined, stop and report it rather than guessing an API.

## Verification and completion criteria

```bash
cargo check --workspace --all-targets
cargo test --workspace api::
cargo clippy --workspace --all-targets -- -D warnings
```

Complete when:

- the framework and major are recorded and the APIs used exist in that version;
- the route, extractor order, response type and error mapping are shown for the changed path;
- a router-level test covers success, a rejection and an error mapping;
- no internal detail appears in a client-visible error;
- middleware order is stated and the relevant limit/timeout is asserted;
- OpenAPI changes, if any, match the router;
- clippy and the focused tests pass, or failures are reported;
- remaining risk is listed and no unrun check is claimed as passed.

## Related first-party skills

- `rust-web` — the family entry; framework and layout discovery.
- `rust-web-data` — persistence behind the handler; map its errors here.
- `rust-web-operations` — layers that belong to operations: timeout, tracing, body limit, shutdown.
- `rust-language`, `rust-async` — trait/error design and async runtime semantics.
- `backend-http-api`, `api-design-rest` — generic HTTP and resource design.
- `authentication`, `authentication-authorization` — auth protocol and policy.
- `testing`, `testing-integration`, `testing-contract` — test strategy and contract tests.

## External recommendations

None. No verified Rust web entry exists in `catalog/external-skills.yaml` as of 2026-12-08. Use the
official axum or actix-web documentation for the installed version.

## Sources

- axum 0.8.9 crate docs: routing, handlers, extractors, responses, error handling, middleware. Accessed 2026-12-08. https://docs.rs/axum/latest/axum/
- axum `IntoResponse` and `FromRequest` API pages. Accessed 2026-12-08. https://docs.rs/axum/latest/axum/response/trait.IntoResponse.html
- actix-web 4.22.0 crate docs: `FromRequest`, `Responder`, `ResponseError`, middleware. Accessed 2026-12-08. https://docs.rs/actix-web/latest/actix_web/
- tower-http 0.7.1 docs for layer behaviour. Accessed 2026-12-08. https://docs.rs/tower-http/latest/tower_http/
- crates.io metadata for versions above. Accessed 2026-12-08. https://crates.io/crates/axum

Version caveat: versions are those current on 2026-12-08; resolve the project's actual versions
from `Cargo.lock` before relying on a signature.

## Reference map

| File | Load when |
|---|---|
| [Routing and extractors](references/routing-and-extractors.md) | Designing routes, handler signatures, extractor order or custom extractors |
| [Responses, errors and middleware](references/responses-errors-middleware.md) | Choosing response types, mapping errors, validating input or ordering layers |
| [Failure modes](references/failure-modes.md) | Diagnosing a rejection, leak, layer-order bug or route-shadowing problem |
| [Sources](references/sources.md) | Checking which version or page supports an API claim |
