# Framework selection

Load this when the framework is not yet chosen, when a reviewer suspects two frameworks are
mixed, or when advice written for one framework is being applied to another.

## The four common choices

| Framework | Core model | Runtime | Extractor model | Middleware |
|---|---|---|---|---|
| axum | `Router` mapping paths to Tower services; handlers are async functions | Tokio + hyper directly | `FromRequestParts` (any position) and `FromRequest` (body, last only) | Tower/`tower-http` layers via `layer`/`route_layer` |
| actix-web | `App` with resources, guards and `ServiceFactory`; actor heritage | `actix-rt` (Tokio-based, per-worker arbiters) | `FromRequest`; handler returns `impl Responder` | `wrap` with its own middleware traits |
| warp | Filters composed with `and`/`or`/`map` | Tokio + hyper | Filters parse and reject | `Filter` composition and `warp::service` |
| rocket | Route attributes, request guards, fairings, managed state | Tokio (multi-threaded by default) | `FromRequest` guards | Fairings (`on_request`, `on_response`, ...) |

Versions current on 2026-12-08: axum 0.8.9, actix-web 4.22.0. warp and rocket versions were not
verified for this skill; resolve them from `Cargo.lock` before naming an API.

## How to choose

1. **Match the existing stack.** In a brownfield repository the framework is already chosen;
   selection means identifying it, not replacing it.
2. **Match the runtime need.** axum and warp share the Tokio/hyper/Tower ecosystem. actix-web
   brings `actix-rt` and its own worker model, which is fine but must not be mixed with an
   independent Tokio runtime by accident.
3. **Match the team's testing model.** axum tests build a router and call
   `tower::ServiceExt::oneshot`; actix-web tests use `actix_web::test::init_service` and
   `call_service`. Choose the harness the team can run.
4. **Prefer the smallest dependency surface** that satisfies the requirement. Do not add a second
   framework for one endpoint.
5. **Record the decision.** Framework, major, runtime, and the reason. Future advice inherits it.

## Concept mapping

When porting an example between frameworks, translate the concept, not the syntax:

| Concept | axum | actix-web |
|---|---|---|
| Shared state | `State<T>` (`Arc` for cheap clone) or `Extension` | `web::Data<T>` (an `Arc` internally) |
| Path params | `Path<T>`; 0.8 syntax is `{id}` | `web::Path<T>`; syntax is `{id}` |
| JSON body | `Json<T>` (body extractor, last) | `web::Json<T>` |
| Query | `Query<T>` | `web::Query<T>` |
| Custom rejection | Implement `IntoResponse` for the rejection type | Implement `ResponseError` |
| Handler error | Return `Result<T, E>` where `E: IntoResponse` | Return `Result<T, E>` where `E: ResponseError` |
| Layer | `tower`/`tower-http` via `layer` | `wrap` with actix middleware |

Do not copy a `main` function, extractor order or error type across frameworks without this
translation.

## Warning signs of a mixed stack

- `Cargo.toml` lists both `axum` and `actix-web` in the same binary.
- A handler takes `web::Json` in an axum router, or `State` in an actix resource.
- Two graceful-shutdown paths, or a second runtime started inside `main`.
- A middleware from one ecosystem wrapped around the other.

Recovery: identify the intended framework from the entrypoint and the majority of routes, keep
it, and port or delete the rest deliberately. Report the decision; do not silently rewrite.
