# Trust assumptions, races and unsafe validation

## When to load this reference

Load when a design depends on the internal network, a service mesh, a queue, a shared cache or a CI runner being trustworthy; when authorization, quota or ownership is checked before a separate write; or when someone proposes validating a failure path by changing production. Each section gives the signal, the failure and the recovery.

## Trust assumption register

Record each assumption as a testable statement, not a belief.

| Assumed trusted | False if | Required control | Verification |
|---|---|---|---|
| Internal network | A workload is compromised, an SSRF exists, or a rogue pod joins the segment | Authenticate and authorize every service call; default-deny egress; segment the data plane | Call from an unlisted workload is denied |
| Service mesh | A sidecar is bypassed, misconfigured or absent for a protocol | Identity at the application layer; do not rely on mTLS alone for authorization | Direct pod call without a valid workload identity fails |
| Queue or broker | Any producer can publish, a message is replayed, or a consumer trusts the payload | Producer identity, message signing where needed, schema validation, idempotency, replay window | Forged or replayed message is rejected or deduplicated |
| Database | A shared credential is used, a read replica is exposed, or an admin role is reachable | Least-privilege roles, tenant policy, network restriction, audited admin path | Cross-tenant query fails; admin role is not reachable from the app |
| Metadata or instance service | A workload can reach link-local addresses or the control-plane API | Block metadata access where unnecessary; short-lived workload identity; egress policy | Request to the metadata endpoint is denied and logged |
| CI runner | Untrusted pull-request code runs with write credentials or a shared cache | Ephemeral runners, read-only default token, no secrets on fork PRs, isolated cache | Fork PR cannot read secrets or publish |
| Sidecar or proxy | It is bypassed, its config drifts, or it fails open | Application-level checks; fail-closed proxy policy; config verification | Bypassing the proxy does not grant access |
| Shared cache | A key omits tenant, a serializer is unsafe, or one tenant can evict another | Tenant-scoped keys, safe serialization, quotas, no secrets in cache | Cross-tenant probe misses; poisoned entry is rejected |
| Third-party webhook | The sender is spoofed, a signature is not verified, or replay is possible | Signature verification, timestamp and replay window, event idempotency | Unsigned and replayed events are rejected |

For every row, state whether the assumption is **verified in this deployment**, **assumed**, or **known false but accepted**. A register that lists only "trusted" is incomplete.

## Race and validation boundaries

| Pattern | Failure | Design fix | Test |
|---|---|---|---|
| Check-then-act on ownership | Two requests pass the owner check, then one writes another tenant's row | Conditional write (`WHERE owner = ?`), row lock, transaction, or policy at the data layer | Concurrent requests from two tenants; only the owner's write succeeds |
| Quota check then insert | Both requests see capacity and both insert | Atomic counter, unique constraint, reservation with expiry | Parallel requests at the boundary; count never exceeds the cap |
| Double spend or balance | Read balance, then write a new balance | Transaction with isolation or a conditional decrement; idempotency key | Concurrent debits cannot overdraw |
| Invitation acceptance | Two acceptances consume one invitation or create two memberships | Unique constraint on invite and membership; single-use token; transaction | Parallel acceptance yields one membership |
| Replay of a signed request | A valid request is reused outside its window | Nonce or event id, timestamp window, idempotency store | Replay is rejected or returns the original result |
| Duplicate job delivery | At-least-once delivery runs a side effect twice | Idempotency key, deduplication store, upsert semantics | Deliver the same message twice; one side effect |
| Cached authorization | A role change is not reflected before the cache expires | Short TTL, invalidation on change, no caching of privilege escalation | Revoke a role and retest within the documented window |
| Eventual consistency | A write is authorized against a stale read | Read-your-writes for the decision, or a version/conditional check | Write then immediately act; stale state cannot bypass policy |
| Transaction boundary | A multi-step write commits partially | One unit of work at the application boundary; compensation for external steps | Force a failure between steps; no partial state |
| TOCTOU on files | A file is validated, then replaced before use | Open by descriptor, validate the opened object, restrict the path | Swap the file between check and use; rejection |

Validation must happen at the boundary where the data changes trust level. Validating only in the UI, only at the gateway, or only on the first request in a chain leaves the later path exposed.

## Over-isolation and design in a vacuum

| Failure | Signal | Correction |
|---|---|---|
| Isolation stronger than the impact requires | Per-tenant clusters, keys and pipelines for low-sensitivity data; patching lags | Consolidate to scoped credentials and policy; keep isolation where the data class requires it |
| Security architecture ignores operability | No rollback, no on-call path, latency budget exceeded, teams bypass the control | Include cost, rollout, monitoring and a kill switch in the decision |
| Control duplicated in three places | Gateway, service and database each implement a different policy | One authoritative decision, with defense-in-depth checks that agree |

## Unsafe validation

Never test a fail-closed path by:

- disabling the production policy service, identity provider or key store;
- removing a production role or tenant claim to "see what happens";
- injecting a fault into shared staging used by another team without approval;
- using real customer data or production credentials in a reproduction;
- weakening a guard so a test or deployment can pass.

Use a non-production environment, synthetic identities and data, and a controlled fault injection with the owner's approval. Record the exact action, the environment, the expected result and the rollback. If the only way to test is production, the design is not testable enough; mark it unverified and state the risk.

## Recovery order

1. **Contain.** Remove the unverified trust path or deny the affected operation; do not leave a fail-open control active.
2. **Preserve.** Capture configuration, messages, audit records and the exact revision before changing anything.
3. **Repair the boundary.** Authenticate the caller, scope the credential, add the conditional write or verify the signature.
4. **Reproduce safely.** Re-run the race or trust test in a non-production environment with the same concurrency or forged input.
5. **Record.** Name the assumption that failed, the tenants or data affected, the residual risk and the owner.

## Checklist

- [ ] Every trust assumption has a "false if", a control and a verification.
- [ ] Service calls are authenticated and authorized, not trusted by network location.
- [ ] Queue messages have producer identity, schema validation and replay protection.
- [ ] Metadata and control-plane endpoints are unreachable from workloads that do not need them.
- [ ] CI treats fork code as untrusted: no write token, no secrets, isolated cache.
- [ ] Ownership, quota, invitation and balance decisions use an atomic boundary.
- [ ] Replay and duplicate delivery are idempotent.
- [ ] Cached or eventually consistent authorization has a bounded staleness and no privilege escalation.
- [ ] Isolation and operational cost are proportionate and stated.
- [ ] No production fault injection or guard weakening occurred.

## Sources

- NIST SP 800-207, *Zero Trust Architecture*, August 2020 — <https://csrc.nist.gov/pubs/sp/800/207/final>. Accessed 2026-12-07.
- NIST SP 800-160 Vol. 1 Rev. 1, *Engineering Trustworthy Secure Systems*, November 2022 — <https://csrc.nist.gov/pubs/sp/800/160/v1/r1/final>. Accessed 2026-12-07.
- OWASP ASVS 5.0.0, published 2025-05-30 — <https://owasp.org/www-project-application-security-verification-standard/>. Accessed 2026-12-07.
- OWASP Top 10:2025 — <https://owasp.org/Top10/>. Accessed 2026-12-07.
- GitHub Docs, *Secure use reference* for GitHub Actions, current — <https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions>. Accessed 2026-12-07.
- CWE-636, *Not Failing Securely*, CWE 5.0, updated 2026-10-28 — <https://cwe.mitre.org/data/definitions/636.html>. Accessed 2026-12-07.
