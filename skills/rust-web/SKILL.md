---
name: rust-web
description: "Use when a Rust web task is broad or the framework is not yet pinned: discovering axum, actix-web, warp or rocket plus the Tokio runtime, establishing project layout and the extractor/service model, and selecting rust-web-api, rust-web-data or rust-web-operations instead of loading all three. Does not own the Rust language, generic API design, databases or deployment platforms."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rust-web
  category: backend
  kind: framework
---

# Rust web

Rust has no single web framework. axum is a Tower service built directly on Tokio and hyper;
actix-web carries its own actor-influenced runtime (`actix-rt`) and a different extractor and
responder model; warp composes filters; rocket uses a request-guard and fairing model. The same
sentence ("add middleware", "return an error", "share a pool") maps to different types in each.
This family exists so a broad request is first turned into a discovered stack, then routed to one
capability, instead of being answered from memory of a different framework.

## Purpose and activation

The outcome is a scoped decision or change that names the detected framework and major, the Tokio
and hyper versions, the project layout, the extractor/service model in use, the selected child
capability and the evidence that verifies the result. Version-dependent claims are gated on
discovery, never on a remembered default.

Activate when:

- the task names Rust and a web service but not a specific concern ("review this API", "why is
  this handler slow", "add a route and a database call");
- a new Rust web service needs a baseline for layout, routing, state, errors, persistence and
  operations;
- several concerns interact — an extractor rejection that hides a database error, a middleware
  layer that changes shutdown behaviour, a pool timeout behind a slow handler;
- an existing repository's framework, major or runtime must be established before advice;
- a migration or upgrade question starts with "which axum/actix/Tokio version are we on?".

Deactivate once the work resolves to one capability; load that child directly. Do not load all
three because the repository is written in Rust.

## When not to use

- **Axum/Actix handlers, extractors, routing, error mapping, middleware or OpenAPI:** use
  `rust-web-api`.
- **SQLx/Diesel/SeaORM, pools, transactions or migrations:** use `rust-web-data`, with
  `database`, `database-transactions` or `database-migrations` for the data decision itself.
- **Tokio runtime, shutdown, timeouts, tracing, health, configuration, containers or rollout:**
  use `rust-web-operations`, with `devops-*` and `observability-*` for platform mechanics.
- **Ownership, lifetimes, traits, error enums or generics:** use `rust-language`.
- **Futures, cancellation, `Send`/`'static`, channels or backpressure:** use `rust-async`.
- **Cargo features, profiles, clippy, MSRV or cross-compilation:** use `rust-tooling`.
- **Generic HTTP semantics, resource naming, pagination or error envelopes:** use
  `backend-http-api` or `api-design-rest`.
- **Choosing a database, auth provider, broker or host:** use `database`, `authentication` or
  `devops`.
- **A live production incident:** stabilise and roll back with `reliability-incident-response`.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| Framework | `Cargo.lock` and `Cargo.toml`: `axum`, `actix-web`, `warp`, `rocket` and their resolved majors. axum 0.8.9 and actix-web 4.22.0 were current on 2026-12-08; the project may use another. |
| Runtime | Tokio version and features (`rt-multi-thread`, `macros`, `time`, `signal`, `net`); for actix-web, `actix-rt` and worker count. Tokio 1.54.1 was current on 2026-12-08. |
| HTTP stack | `hyper`, `http`, `tower`, `tower-http` versions; whether the service is `axum::serve`, `actix_web::HttpServer`, or a custom hyper loop. |
| Layout | `src/main.rs` vs `src/lib.rs`, module tree, `routes/`, `handlers/`, `services/`, `repositories/`, `error.rs`, `state.rs`, `tests/`, `migrations/`, `build.rs`. |
| State | How shared state is passed: axum `State<T>`/`Extension`, actix `web::Data<T>`, globals, task-locals; whether the state holds a pool or clients. |
| Extractors | Which extractors are used (`Path`, `Query`, `Json`, `Form`, `State`, `Data`, custom `FromRequest`); how rejections are rendered. |
| Data | `sqlx`/`diesel`/`sea-orm`, the pool constructor, `DATABASE_URL` presence (never print its value), migration directory. |
| Errors | The application error type, its `IntoResponse`/`ResponseError` implementation, and whether internal detail can reach the client. |
| Tests | Unit vs integration, `tower::ServiceExt::oneshot`, `actix_web::test`, a live database, `#[sqlx::test]`, test fixtures. |
| Commands | Exact `cargo check`, `test`, `clippy`, `fmt --check`, feature sets and CI toolchain; the current result on an unmodified tree. |
| Deployment | Container entrypoint, probes, signal handling, replicas, and where the service runs. |

Read-only discovery commands:

```bash
cargo tree -e features -i axum
cargo tree -e features -i actix-web
cargo tree -i tokio
rg -n "axum|actix-web|warp|rocket|tokio|hyper|tower" Cargo.toml
rg -n "Router::new|HttpServer|web::Data|State<|IntoResponse|ResponseError" src/
rg -n "PgPool|MySqlPool|SqlitePool|Pool<|begin\(" src/
ls migrations tests 2>/dev/null
```

If `Cargo.toml` and `Cargo.lock` disagree, treat the lockfile as the installed truth and say so.

## Workflow

1. **Restate the outcome.** What must be true for the user or operator, and how it will be observed. "A 422 for an invalid order body that does not leak the SQL error" is an outcome.
2. **Inventory the stack.** Complete the discovery table. Capture a baseline `cargo check` and the focused test result with the project's own commands before editing.
3. **Classify the task.** Use the child-selection table. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest child.** Load one child unless the evidence genuinely spans two. Name the cross-domain skill that owns any underlying decision.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep routing, data and operations changes separate where possible so each can be verified.
6. **Verify at the real edge.** Run the project's check, focused tests and clippy; add a framework-level test for the changed route or layer; name what was not covered.
7. **Report.** State the framework and versions, the selected child (or fallback), the change, the evidence produced and what remains unverified.

### Child selection

| Primary question | Child | Select when |
|---|---|---|
| How is the request parsed, routed and turned into a response? | `rust-web-api` | Extractors, handlers, routing, typed responses, `IntoResponse`/`ResponseError`, validation, middleware/Tower layers, OpenAPI drift |
| Where does data come from and how is it held? | `rust-web-data` | Pool sizing, acquisition scope, transactions, SQLx/Diesel/SeaORM, migrations, database error mapping |
| Why is the service hard to run or deploy? | `rust-web-operations` | Runtime choice, graceful shutdown, timeouts, tracing, health, configuration, containers, panic policy, rollout |

Cross-domain composition, only as required: `rust`, `rust-async`, `rust-language`, `rust-tooling`;
`database`, `database-transactions`, `database-migrations`; `devops`, `devops-deployment`,
`docker`, `kubernetes`; `observability`, `observability-tracing`; `security`,
`security-web-security`, `testing`, `testing-integration`. Do not load all of them for one route.

### Baseline review

A production-ready baseline has:

- one framework and runtime choice, documented, with no second HTTP stack in the tree;
- a `lib.rs` that exposes the router so integration tests can build it without binding a socket;
- typed shared state behind `Arc`, passed with `State`/`Data` rather than globals;
- one application error type that implements `IntoResponse`/`ResponseError` and separates client
  errors from internal ones;
- extractors whose rejection bodies are deliberate, not framework debug text;
- a bounded connection pool with acquisition and statement timeouts;
- graceful shutdown with a drain deadline and readiness flip, plus tracing with request IDs;
- integration tests for success, a rejection and a persistence path.

## Correctness, security and operations

**Correctness.** The framework's model is the first fact. In axum, handler arguments implement `FromRequestParts` (anywhere) or `FromRequest` (consumes the body, so at most one and last). In actix-web, extractors implement `FromRequest` and the return type implements `Responder`. Mixing patterns from another framework compiles in a tutorial and fails here.

**Security.** Never let a database, IO or panic message reach the client. Map errors to a stable public shape and log the cause with a correlation ID. Treat `Path`, `Query`, `Json` and headers as untrusted; validate at the boundary. Keep authorization policy out of extractors that only parse, and never log tokens, cookies or personal data.

**Operations.** Choose the runtime deliberately: multi-thread Tokio for a normal HTTP service, `spawn_blocking` for CPU or blocking IO. Set body, header, request and pool timeouts from the deployment topology. Drain on `SIGTERM`, and separate liveness from readiness.

Version-dependent advice: axum 0.8 changed path syntax and several APIs relative to 0.7;
actix-web 4 is not actix-web 3; Tokio 1.x is stable but features and MSRV move. Confirm the
installed major and its changelog before applying an example.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Two HTTP stacks or runtimes in the tree | `cargo tree` shows hyper plus an old framework, or Tokio plus `actix-rt` unexpectedly | Pick one deliberately; remove or isolate the other |
| Extractor order error | Body extractor not last, or a second body consumer | Reorder; move body parsing to one owner |
| Version mismatch with a tutorial | API does not exist or has a different signature | Read the installed version's docs and changelog |
| Error detail leaks | SQL text or panic message in a 500 body | Add a public error type; log the cause instead |
| Pool exhaustion | Requests wait, then time out, under load | Narrow acquisition scope, add timeouts, keep awaits outside the transaction |
| Blocking on the runtime | Latency spikes across unrelated tasks | Move work to `spawn_blocking` or a dedicated thread |
| Shutdown drops requests | In-flight request is cut on deploy | Wire graceful shutdown with a drain deadline |
| Planned child is unavailable | The needed sibling does not exist yet | Apply family rules, name the missing guidance, do not present a fallback as equivalent |

When the framework, version, dependency or environment cannot be established, stop and report
the blocker with the exact command attempted. Never claim a build, test or benchmark passed when
it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
cargo check --workspace --all-targets
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo fmt --all -- --check
cargo tree -d            # duplicated major versions
```

Complete when:

- the framework, major, runtime and HTTP stack versions are recorded;
- the task is classified and the selected child (or fallback) is justified;
- the change is bounded and the public error/response shape is shown;
- the project's check, focused tests and clippy pass with the recorded toolchain, or failures are
  reported;
- a framework-level test covers the changed route, extractor or layer;
- version-gated advice cites the installed major that supports it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are independently selectable; never require all of them. The family entry is advisory,
not a transitive dependency.

- `rust-web-api` — routing, extractors, typed responses, error mapping, validation, middleware
  and OpenAPI boundaries.
- `rust-web-data` — SQLx/Diesel/SeaORM, pools, transactions, migrations and database errors.
- `rust-web-operations` — Tokio lifecycle, shutdown, timeouts, tracing, health, configuration,
  containers, panic policy and deployment.
- `rust`, `rust-async`, `rust-language`, `rust-tooling` — the language and runtime this family
  adapts.
- `backend`, `backend-http-api`, `api-design-rest` — generic service and HTTP design.
- `database`, `database-transactions`, `database-migrations` — the data decisions behind the
  repository layer.
- `devops`, `devops-deployment`, `docker`, `kubernetes`; `observability`,
  `observability-tracing`; `security`, `security-web-security`; `testing`, `testing-integration`.
- `reliability-incident-response`, `reliability-rollback` — when a change is a live incident.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Rust web entry as of 2026-12-08. Official
framework, Tokio, Tower, SQLx, Diesel and SeaORM documentation are the authorities. No external
skill is required, bundled or silently applied.

## Sources

- axum 0.8.9 (2026-04-14; rust-version 1.80), crate docs. Accessed 2026-12-08. https://docs.rs/axum/latest/axum/
- actix-web 4.22.0 (2026-12-08), crate docs. Accessed 2026-12-08. https://docs.rs/actix-web/latest/actix_web/
- Tokio 1.54.1 (2026-10-21), docs and tutorial. Accessed 2026-12-08. https://docs.rs/tokio/latest/tokio/ and https://tokio.rs/
- tower-http 0.7.1 (2026-08-31), middleware docs. Accessed 2026-12-08. https://docs.rs/tower-http/latest/tower_http/
- SQLx 0.9.1 (2026-11-18), crate docs. Accessed 2026-12-08. https://docs.rs/sqlx/latest/sqlx/
- Diesel 2.4.1 (2026-12-04; rust-version 1.88), guides. Accessed 2026-12-08. https://diesel.rs/guides/
- SeaORM 2.0.4 (2026-09-27), docs. Accessed 2026-12-08. https://docs.rs/sea-orm/latest/sea_orm/
- crates.io metadata for the versions above. Accessed 2026-12-08. https://crates.io/crates/axum

Version caveat: these are the crates current on 2026-12-08, not what a given project uses.
Resolve the actual versions from `Cargo.lock` before repeating a number or an API.

## Reference map

| File | Load when |
|---|---|
| [Framework selection](references/framework-selection.md) | Deciding between axum, actix-web, warp and rocket, or mapping one framework's model onto another |
| [Project layout and runtime](references/project-layout-and-runtime.md) | Establishing module boundaries, state, the Tokio runtime and the child split before editing |
| [Failure modes](references/failure-modes.md) | Diagnosing a framework, extractor, pool, runtime or shutdown failure and deciding whether to recover or report a blocker |
| [Sources](references/sources.md) | Checking which version, page or changelog supports a claim, or recording discovery evidence |
