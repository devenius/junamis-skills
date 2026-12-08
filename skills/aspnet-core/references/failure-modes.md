# Failure modes

## Captive dependency

**Symptom:** stale data, state leaking between requests, `InvalidOperationException` about a disposed context, or "A second operation was started on this context instance".

**Detect:** enable `ValidateScopes`/`ValidateOnBuild`; look for a singleton that injects a scoped service; check for `Task.WhenAll` over one `DbContext`.

**Recover:** create a scope per unit of work (`IServiceScopeFactory`), or make the consumer scoped. Never store `HttpContext` in a singleton.

## Pipeline order defect

**Symptom:** 401 without a challenge or redirect, CORS headers missing on `OPTIONS`, error responses truncated, response written twice.

**Detect:** write the effective order; reproduce with an unauthenticated request, a preflight request and a throwing endpoint.

**Recover:** reorder (`UseCors` after routing and before auth; authentication before authorization), then add integration tests for allowed and denied paths.

## Sync-over-async

**Symptom:** latency spikes with idle CPU, thread-pool starvation under load, deadlocks in UI or legacy contexts.

**Detect:** search for `.Result`, `.Wait()`, `GetAwaiter().GetResult()`; observe thread-pool counters under load.

**Recover:** make the call chain asynchronous, propagate `CancellationToken`, and re-measure.

## Configuration drift

**Symptom:** a value from an unexpected provider wins; a variable with the right name but wrong separator is ignored; a change only takes effect after restart.

**Detect:** enumerate providers and keys, compare expected key names, run with the target environment and sanitised values.

**Recover:** align key names, add options validation with `ValidateOnStart`, document precedence, and never dump secret values.

## SDK or target-framework mismatch

**Symptom:** builds on one machine and fails on another; APIs unavailable at runtime; `global.json` roll-forward surprises.

**Detect:** `dotnet --info`, `global.json`, TFM in every project.

**Recover:** pin the SDK band, record the TFM, and decide explicitly between upgrading and writing compatible code.

## Security regression

**Symptom:** permissive CORS with credentials, developer exception page in production, HTTPS redirection disabled, missing antiforgery on cookie flows, secrets in `appsettings`.

**Detect:** review environment gates, CORS policy, cookie settings and repository history; treat as a release blocker.

**Recover:** explicit origins, HTTPS/HSTS restored, environment-gated diagnostics, antiforgery enabled, secrets rotated and moved to a secret store.

## Boundary violation

**Symptom:** the family skill grows endpoint, query or policy detail that belongs to a child.

**Recover:** stop, name the child, and move the work rather than duplicating it.

## Reporting blocked work

State the command that could not run, the environment or SDK missing, the assumption left unproven, and what evidence would resolve it. Never present an unrun test or an unobserved header as verified.
