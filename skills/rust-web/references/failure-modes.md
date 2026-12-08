# Failure modes

Load this when a Rust web failure is not yet classified, or when a fix must be bounded rather
than a rewrite.

## Diagnostic table

| Symptom | Likely cause | First check | Recovery |
|---|---|---|---|
| Compiles in a tutorial, not here | API from another framework major | `Cargo.lock` version; crate docs for that version | Translate the concept; do not force the example |
| `the trait bound ... is not satisfied` on a handler | Extractor does not implement the required trait, or wrong order | Which extractor consumes the body; is it last? | Reorder; implement `FromRequestParts` if it does not need the body |
| Body extractor rejected with a terse 400/422 | Framework default rejection | The rejection type and its `IntoResponse` | Add a custom rejection that returns a stable error shape |
| 500 with SQL or panic text | Error passed through with `Display`/`Debug` | The error-to-response mapping | Public error enum; log the cause; return a generic body |
| Requests queue then time out | Pool exhaustion or a lock held across `.await` | Pool settings; acquisition scope; awaits inside a transaction | Narrow the scope; add timeouts; move network calls out |
| All routes slow, not one | Blocking work on a runtime worker | `spawn_blocking` use; sync DB driver; CPU work | Move to `spawn_blocking`/thread pool |
| Deploy cuts in-flight requests | No graceful shutdown or no drain deadline | `main`'s shutdown path | Wire shutdown; flip readiness; add a drain deadline |
| Duplicate work after retry | Non-idempotent handler behind a retrying client | Idempotency key; unique constraint | Make the write idempotent; see `rust-web-data` |
| Tests pass alone, fail together | Shared database, global state, or port reuse | Test isolation; `--test-threads`; fixtures | Per-test transaction/database; no fixed ports |
| `future is not Send` when serving | Non-`Send` value held across `.await` | The offending value's scope | Scope it or replace it; do not reach for `spawn_local` without reason |

## Version-boundary failures

- axum 0.7 and 0.8 differ in path syntax and several handler/layer APIs. Code from one major can
  fail to compile or, worse, route differently on the other.
- actix-web 3 and 4 differ in runtime and middleware APIs; 4.x is the current line.
- Tokio features are additive: enabling `full` in one crate can change behaviour elsewhere.
  Inspect `cargo tree -e features`.

## When to stop

Stop and report a blocker when:

- the framework or major cannot be determined from the lockfile;
- the required database, target, linker or service is unavailable;
- the change would require touching a shared environment or production data;
- two frameworks are mixed and the intended one is not clear from the code.

State the exact command attempted, the error, and what would unblock it. Never report a check as
passed when it was not run.
