# Failure behavior and secure defaults

## When to load this reference

Load when a control depends on another service, when you must choose between failing closed and staying available, when configuration or a claim is missing, or when production hardening must be made structural rather than conventional. Each section gives the decision, the degraded mode and the evidence that the behavior holds.

## Classify the control first

| Control class | Default on error | Reason |
|---|---|---|
| Identity resolution | Deny or refuse the request | An unresolved principal has no rights. |
| Authorization or policy decision | Deny | A timeout is not evidence that the action is allowed. |
| Tenant or ownership resolution | Deny | Falling back to a global or default tenant crosses a boundary. |
| Signature, digest or provenance verification | Deny promotion or admission | Unverified code must not run. |
| Input validation and schema check | Reject | Partial parsing invites parser differentials. |
| Cryptography or key retrieval | Refuse the operation | Do not downgrade to plaintext or a weaker algorithm. |
| Audit or security logging | Stop privileged actions if no durable record exists | A privileged action without evidence is unauditable. |
| Availability feature (recommendations, search, preview) | Fail safe, often with an empty or read-only result | Degradation is acceptable if the security decision is unchanged. |
| Telemetry, metrics, tracing | Buffer or drop with local alerting | Losing a metric must not disable a control. |

## Fail-closed and fail-safe decisions

| Operation | Acceptable failure | Unacceptable failure | Minimum evidence |
|---|---|---|---|
| Login or session validation | Deny new sessions; keep existing sessions until expiry with an alert | Anonymous or default-user fallback | IdP outage test shows denial, not impersonation |
| Authorization | Deny; optionally allow read-only for already-authorized sessions for a bounded window | Allow the requested write because policy is down | Fault injection shows the write is denied and the read mode expires |
| Admin or destructive action | Deny | Cached "allow" with no expiry | Break-glass is the only override, and it is audited |
| Artifact promotion | Hold the artifact; manual review with two people | Deploy because signature verification is unavailable | Denied artifact test and exception record |
| Tenant routing | Reject the request | Route to a default tenant or the first tenant | Missing-claim test returns an error, not data |
| Rate limiting or quota | Apply a local conservative cap | Disable limits because the shared counter is down | Load test shows a finite cap per instance |
| Key management | Refuse encryption or decryption; no plaintext fallback | Write plaintext or use a hard-coded key | KMS-unavailable test leaves data unreadable, not exposed |
| Audit sink | Buffer durably; block privileged actions if the buffer is not durable | Continue privileged actions with no record | Sink-down test shows privileged action blocked or durably queued |

### Degraded modes that are defensible

- **Read-only:** existing authorized sessions may read; writes, privilege changes and new grants are denied.
- **Bounded staleness:** a cached policy decision may be used only with a maximum age, a signed cache entry and an alert; never for a privilege increase.
- **Queue and defer:** accept the request only if it is durably recorded, idempotent and processed after the dependency returns; the user sees a pending state.
- **Break-glass:** a separate, short-lived, loudly audited credential path; it is not a shared admin password and it expires.

A degraded mode that grants more access than the normal mode is not degradation; it is a bypass.

## Missing-value defaults

| Missing or unknown input | Secure default | Test |
|---|---|---|
| Tenant identifier | Reject; never use a global or default tenant | Request without a tenant claim returns an error |
| Role or group claim | Deny; do not infer from email domain or display name | Token without the role claim cannot perform the action |
| Policy response | Deny; do not cache "allow" on error | Policy timeout returns a denial and an alert |
| Environment name | Refuse to start; do not default to development or production | Startup with an unset environment fails |
| Allowlist or scope | Empty means deny; do not treat empty as "all" | Empty allowlist blocks the operation |
| Signing or verification key | Refuse; do not skip verification | Missing key blocks promotion |
| Feature flag | Off for dangerous features; on only for safe, reviewed defaults | Unset flag leaves the dangerous path disabled |
| Retention or deletion policy | Shortest defensible retention with an explicit owner | No policy means no indefinite storage |
| Clock or sequence | Fail the operation that depends on freshness; do not assume zero | Skewed clock does not make an expired token valid |
| Debug or verbose flag | Off; make it impossible to enable in production by construction | Production build has no debug route or stack trace |

Absence must not be represented by a sentinel that is also a valid value (`0`, `-1`, `"default"`, `"*"`). Use an explicit "unknown" state.

## Production hardening

- **Debug and admin endpoints:** compile them out or bind them to a separate, authenticated plane. Verify the deployed route list, not the source.
- **Default credentials:** refuse to start with a default password, or generate a random one and force a change. Never ship a documented default.
- **Error detail:** return a correlation identifier to the user; keep stack traces, SQL and internal hostnames in protected logs.
- **Health and metrics endpoints:** unauthenticated liveness may reveal only liveness. Readiness detail, dependency names and version strings need protection or minimization.
- **Permissive CORS, open redirects and trusted proxy headers:** treat as security decisions, not framework defaults. Confirm the deployed configuration.
- **TLS and cookie flags:** verify in the target environment; framework and proxy defaults change by version.

## Timeouts, retries and circuit breakers

1. Set a deadline for every dependency call; the caller's deadline must be shorter than the user-facing budget.
2. Retry only idempotent operations, with a bounded count and jitter; do not retry an authorization denial.
3. Open the circuit on sustained failure and route to the documented degraded mode, not to an allow.
4. Cap queued work and reject when the queue is full; an unbounded queue turns an outage into data loss and memory exhaustion.
5. Alert on the deny path and the degraded mode, or operators will discover the control only when users complain.

## Recovery order

1. **Stop the unsafe path.** If the control is failing open, deny the operation or take the feature out of service.
2. **Preserve evidence.** Capture the configuration, the dependency state and the audit records before changing anything.
3. **Restore the secure default.** Fix the missing value, key or policy dependency; do not weaken the check to restore availability.
4. **Prove the behavior.** Re-run the outage, missing-value and allowed-path tests in a non-production environment.
5. **Record the residual risk.** If a degraded mode remains, name its owner, maximum window, alert and review date.

## Checklist

- [ ] Every control is classified and has a stated default on error.
- [ ] No identity, tenant or policy failure results in broader access.
- [ ] Degraded modes are bounded, observable and cannot grant new privilege.
- [ ] Missing values are explicit and tested, not sentinels.
- [ ] Debug, default credentials and verbose errors are impossible or verified off in production.
- [ ] Timeouts, retries, circuit breakers and queue caps are defined.
- [ ] Break-glass exists for operations that fail closed, and it is audited and time-limited.
- [ ] The failure test ran in a non-production environment or approved fault injection.

## Sources

- NIST SP 800-160 Vol. 1 Rev. 1, *Engineering Trustworthy Secure Systems*, November 2022 — <https://csrc.nist.gov/pubs/sp/800/160/v1/r1/final>. Accessed 2026-12-07.
- NIST SP 800-207, *Zero Trust Architecture*, August 2020 — <https://csrc.nist.gov/pubs/sp/800/207/final>. Accessed 2026-12-07.
- OWASP ASVS 5.0.0, published 2025-05-30 — <https://owasp.org/www-project-application-security-verification-standard/>. Accessed 2026-12-07.
- OWASP Top 10:2025, A10 Mishandling of Exceptional Conditions — <https://owasp.org/Top10/>. Accessed 2026-12-07.
- CWE-636, *Not Failing Securely*, CWE 5.0, updated 2026-10-28 — <https://cwe.mitre.org/data/definitions/636.html>. Accessed 2026-12-07.
- CWE-1188, *Initialization of a Resource with an Insecure Default*, CWE 5.0, updated 2026-10-28 — <https://cwe.mitre.org/data/definitions/1188.html>. Accessed 2026-12-07.
