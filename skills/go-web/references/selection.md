# Selecting a go-web capability

Load this when a request mixes routing, data and operations, or when it is unclear whether the family entry point is enough.

## Decision order

1. **Is the concern HTTP surface?** Route patterns, middleware, decoding, status mapping, request context, server timeouts, shutdown. Select `go-web-api`.
2. **Is the concern persistence?** Query shape, row lifecycle, pool settings, transactions, migrations, driver errors. Select `go-web-data`; add `database-transactions` when isolation or retry policy is the question.
3. **Is the concern the running service?** Health, readiness, metrics, logs, traces, pprof, configuration, image, rollout, rollback. Select `go-web-operations`; add `devops-deployment` or `observability-logging` when platform detail dominates.
4. **Is the concern the language or its runtime?** Type design, version gating, goroutine lifetime, races, build artefacts. Select `go-language`, `go-concurrency` or `go-operations` instead of stretching a web child.
5. **Is the concern the contract?** Resource shape, pagination, status vocabulary, versioning scheme, deprecation. Select `api-design-rest`; the Go child enforces the decision.

## Common combinations

| Task | Primary | Add only if needed |
|---|---|---|
| Add `POST /v1/tickets` with validation and 409 on duplicate | `go-web-api` | `go-web-data` for the unique-violation mapping; `api-design-rest` for the contract |
| Two concurrent refunds read the same balance | `go-web-data` | `database-transactions` for isolation; `go-web-api` only if the status contract changes |
| Service returns 502s during every deploy | `go-web-operations` | `go-web-api` for `Shutdown` and in-flight requests; `reliability-rollback` for the release |
| Handler leaks rows on a scan error | `go-web-data` | `go-web-api` for the handler's error boundary |
| Choose between `ServeMux`, Chi, Gin and Echo | `go-web` | `go-web-api` once the stack is fixed |
| `/debug/pprof` is reachable from the internet | `go-web-operations` | `security-secrets` if data was exposed; incident skills if abused |

## Rules

- Load one child unless the evidence spans two. A Go repository is not a reason to load all three.
- Do not use a child for a problem it explicitly excludes: a transaction that wraps an HTTP call is a data-layer defect, not a middleware defect.
- Keep cross-domain skills narrow. A navigation handler does not need deployment skills; a health endpoint does not need API-design skills.
- When a named skill is unavailable, apply the family method, say which guidance is missing, and record the gap. Do not present the fallback as equivalent.
- Related links are advisory, not transitive. Selecting `go-web-api` does not automatically load `go`, `backend` or `testing`.

## Anti-patterns

- Loading `go-web`, `go-web-api`, `go-web-data` and `go-web-operations` for one handler change.
- Treating `backend` as a substitute for Go-specific HTTP behaviour, or `go` as a substitute for web routing.
- Solving a database lock wait in middleware.
- Solving a goroutine leak with a longer server timeout.
- Adding a router because the standard library is "too simple" without naming the requirement it cannot meet.
