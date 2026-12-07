---
name: security-secure-design
description: "Make architecture-time security decisions for a system or change: enforcement points, fail-closed defaults, degraded modes, tenant/process/network/storage/key isolation, trust assumptions, races and validation boundaries. Use when designing a new service, tenant model, admin surface or privileged workflow, or when a design assumes a boundary that has no control behind it. Excludes threat enumeration, code audit, HTTP sink controls and identity policy implementation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: security
  category: security-identity
  kind: capability
---

# Security secure design

## Purpose and activation

Turn security principles into decisions that can be enforced, tested and operated. The deliverable is a small design record: the asset at risk, the boundary crossed, the enforcement point, the failure behavior, the secure default, the isolation and credential scope, the abuse cases with acceptance tests, and the residual risk with an owner.

This skill decides architecture; it does not enumerate every threat in an existing system, review code for findings, or implement a specific control. A design decision without an enforcement point and a test is an intention, not a control.

Activate when:

- A new service, tenant model, admin surface, plugin runtime or privileged workflow is being designed.
- Two components with different trust levels will share a network, database role, cache, queue, key or runtime.
- A control has a hard dependency — policy service, identity provider, KMS, queue — and nobody has decided what happens during its outage.
- A request crosses a boundary through a background job, webhook, CLI, support tool or CI path that the normal middleware does not cover.
- The team is about to rely on "the internal network is trusted", "the gateway checks it" or "the UI hides it".
- A privileged action needs break-glass access, impersonation, approval or a kill switch.
- You need to reduce blast radius or make one compromised component revocable without a full outage.

## When not to use

- **Enumerating threats, data flows and trust boundaries for an existing system.** Use `security-threat-modeling`; this skill consumes its output.
- **Reviewing code or configuration for defects.** Use `security-auditing`; this skill chooses the control, not the finding.
- **Implementing authentication, sessions or authorization policy.** Use `authentication`, `authentication-authorization` and `authentication-sessions`; this skill names where the decision must be enforced.
- **HTTP-facing sinks, CSP, CORS, cookies, uploads or SSRF.** Use `security-web-security`.
- **Secret storage, rotation and redaction mechanics.** Use `security-secrets`.
- **Dependency inventory, SBOM, provenance and artifact verification.** Use `security-supply-chain`.
- **Personal-data minimization, retention and deletion mechanics.** Use `security-privacy`; this skill treats them as design constraints only.
- **A live incident or emergency access during one.** Use `reliability-incident-response` and `reliability-rollback`; design the permanent break-glass path here.
- **Broad mandates such as "make our cloud account secure".** Split into a threat model and specific capability work.
- **Redesigning a stable system without a concrete risk.** Record the concern and stop; architecture churn is its own risk.
- **Penetration testing, red-teaming or production fault injection.** Out of scope without written authorization, an isolated target and rules of engagement.

## Project discovery

Collect evidence before drawing a boundary. A diagram you have not checked is a guess.

| Area | Evidence to collect |
|---|---|
| Decision | The new capability, the data it touches, and what would count as "secure enough" for this release. |
| Assets and impact | Worst credible disclosure, cross-tenant write, privilege escalation, supply-chain insertion, availability loss and safety impact. |
| Data classification | Sensitivity, volume, tenancy, region, retention and whether the data crosses a processor boundary. |
| Architecture | Entry points, background jobs, queues, webhooks, admin paths, support tooling and the deployed artifact. |
| Identity and policy | Principal types, tenant claim source, policy decision point, enforcement points, service credentials and current gaps. |
| Trust assumptions | Which network, queue, database, metadata service, CI runner, sidecar, cache and webhook are treated as trusted, and why. |
| Isolation primitives | What the platform actually provides: namespaces, containers, VMs, network policy, per-tenant roles, separate keys, bucket policies. |
| Failure dependencies | What happens today when policy, identity, KMS, database, cache or queue is slow, unavailable or returns an error. |
| Operations | Latency budget, SLO, on-call runbooks, rollout and rollback, break-glass expectations and audit retention. |
| Existing risk | Prior findings, accepted risks, owners and review dates; do not re-open a decision that still holds. |

Stop and report the gap if the tenant model, data classification, environment separation or platform isolation boundary cannot be established. Do not design around an unverified assumption.

## Workflow

1. **Frame the decision.** Name the change, the fixed constraints (platform, compliance, latency), the open choices and the owner who accepts residual risk.
2. **Rank assets by impact.** Start from the worst outcome, not the easiest attack. Include a compromised dependency, a malicious tenant and an over-privileged operator.
3. **Map enforcement and trust.** For each boundary, name the subject, the action, the resource, the policy decision point (PDP), the enforcement point (PEP) and the data owner. Mark every assumption with no PEP behind it.
4. **Write abuse cases.** Give each attacker a capability and a target: tenant escape, privilege escalation, queue flooding, replay, data exfiltration, denial of service, supply-chain insertion, insider misuse.
5. **Choose isolation proportionate to impact.** Select the weakest isolation that meets the data classification; record what it does not stop and what it costs to operate.
6. **Decide failure behavior per control.** Fail closed for identity and authorization; fail safe only with an explicit, owned decision. Define the user-visible behavior, degraded mode, alert, recovery and maximum acceptable outage.
7. **Set secure defaults for absence.** A missing tenant, role, policy answer, allowlist entry, environment or key must deny or refuse to start, never broaden access.
8. **Reduce blast radius.** Scope credentials per workload and tenant, restrict egress, separate keys and database roles, cap resources, and make revocation of one component independent.
9. **Design the privileged path.** Specify break-glass, impersonation, support access, approval, audit logging, feature flags and kill switches that work without a deploy.
10. **Draw the concurrency boundary.** Replace check-then-act with a transaction, constraint, lease or idempotency key; define replay and double-spend behavior.
11. **Test the design, not just the happy path.** Turn each abuse case and failure decision into an acceptance test, including one denied artifact, one missing claim and one unavailable dependency.
12. **Record and hand off.** Write the decision, rejected alternatives, residual risk, owner, review trigger and which capability implements each control.

### Enforcement map

| Boundary | Decision | Enforcement point | Data owner | Evidence |
|---|---|---|---|---|
| User to API | May this principal act on this resource? | Server-side policy check at the application edge, repeated at the data query | Owning service | Allowed and denied tests per role and tenant |
| Service to service | Is the caller the expected workload? | Workload identity plus authorization on every call; not network location | Receiving service | Denied call from an unlisted workload |
| Tenant to tenant | Is the tenant claim present and correct? | Tenant-scoped credential or row policy at the data layer | Data platform | Missing claim and cross-tenant read both fail |
| Admin to system | Is this action approved and audited? | Separate admin plane, approval, short-lived elevation | Platform owner | Break-glass produces an audit record |
| Build to runtime | Is this artifact the reviewed one? | Signature and provenance verification before promotion | Release owner | Unsigned or mismatched artifact denied |

### Failure and default decisions

| Control | Default on error | Degraded mode | Explicit owner decision |
|---|---|---|---|
| Identity resolution | Deny | Re-authenticate; no anonymous fallback | Never fail open |
| Authorization policy | Deny | Read-only for already-authorized sessions, bounded in time | Required if availability demands it |
| Tenant resolution | Deny | None; reject the request | Never default to a global tenant |
| Signature or provenance check | Deny promotion | Hold artifact, manual review | Time-boxed with compensating review |
| Rate limiter or quota store | Deny new work above a local cap | Local conservative limit | Required if the shared store is unavailable |
| Audit sink | Keep serving only if local buffering is durable | Buffer with alert; stop privileged actions if not durable | Required |

A "fail open for availability" decision is a risk acceptance, not a default. Name the operations affected, the maximum window, the detection signal and the person who accepts it.

## Correctness, security, performance and operability

- **Both paths matter.** A control that denies an attacker but also denies the legitimate owner is a defect. Test allow and deny for every changed boundary.
- **Complete mediation.** Jobs, webhooks, CLI tools, support consoles and admin APIs bypass middleware. Enumerate them and enforce at the data boundary.
- **Deny by default.** Unknown principal, missing claim, empty allowlist and unset environment resolve to deny or startup failure.
- **Isolation has a cost.** Per-tenant clusters, cells or keys reduce blast radius and add operational load. Match strength to impact and state the trade-off.
- **Races are design defects.** A quota, ownership or invitation check followed by a separate write is not enforcement. Use a transaction, unique constraint, conditional write, lease or idempotency key.
- **Limits belong at two layers.** Cap request size, pagination, query complexity, regex work, upload size and queue depth at the edge and at the worker.
- **Operability is a security property.** A fail-closed control that locks out on-call during an incident will be bypassed. Design break-glass, alerting and rollback before rollout.
- **Platform-dependent.** Managed runtimes, serverless isolation and network policy differ by provider and version. State the assumption and verify it in the deployed environment.
- **No destructive validation.** Test fail-closed behavior in a non-production environment or with approved fault injection; never disable a production policy service to see what happens.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Trusted internal network | A compromised workload or SSRF reaches the database, metadata service or admin API | Authenticate and authorize service calls; segment egress; remove implicit network trust |
| Fail-open authorization | A policy timeout allows the request | Deny by default; add a bounded degraded mode; alert on the deny path |
| Missing-value grant | A null tenant, absent role or unset environment becomes global or admin | Make absence deny or fail startup; add a regression test for each missing value |
| UI-only enforcement | The API accepts the request directly | Move the decision to the server and the data boundary; test with the UI bypassed |
| Shared tenant identity | One database role or service account serves every tenant | Scope credentials and policy per tenant; add a cross-tenant denial test |
| Check-then-act race | Two requests pass the quota or ownership check before either writes | Use a transaction, constraint, conditional write or idempotency key; retest concurrently |
| Debug mode in production | Stack traces, default credentials or permissive CORS ship | Make debug build-time impossible; verify the deployed configuration |
| Unbounded resources | A large upload, expensive query or regex exhausts the service | Add limits at the edge and the worker; test the limit and the rejection path |
| Over-isolation | A cluster per tenant is unoperable and creates new failure modes | Match isolation to impact; consolidate with scoped credentials and policy |
| Design in a vacuum | The model ignores latency, cost or rollback, so teams bypass it | Include operability and rollout; choose the smallest enforceable change |
| Unsafe validation | Production policy or identity data is changed to test a failure | Revert, record the incident, and use a controlled non-production fault injection |

When blocked, report what could not be inspected, which assumption remains unverified, the risk it carries and what access or decision would unblock the design. Do not present an unrun test or an unverified platform behavior as confirmed.

## Verification and completion criteria

Evidence must come from this system, not from the principle:

- **Authorization:** allowed and denied tests for each role, tenant and resource, including a missing claim and a direct API call that bypasses the UI.
- **Failure behavior:** a non-production test or approved fault injection showing the policy, identity, KMS or queue outage produces the documented mode.
- **Isolation:** a test that a tenant, workload or key cannot read or write across its boundary, including the shared cache and queue.
- **Concurrency:** a parallel test for quota, ownership, invitation, replay and double-spend paths.
- **Resources:** oversized input, deep pagination, expensive query and queue-flood rejection.
- **Privileged access:** break-glass, impersonation and support access produce audit records and expire automatically.
- **Configuration:** the effective deployed setting, not only the source file.

Complete when:

1. Every security-relevant boundary has a named enforcement point and data owner.
2. Missing or unknown inputs deny by default, with a test for each.
3. Each control has a specified failure behavior, degraded mode and owner.
4. Isolation strength and credential scope match the data impact, with the residual gap stated.
5. Abuse cases include a compromised dependency and an over-privileged operator, each with an acceptance test.
6. Break-glass, impersonation, audit and kill switches are designed and their handoff is named.
7. Residual risks, rejected alternatives and the review trigger are recorded.
8. No production fault injection or configuration change was performed without authorization.

## Related first-party skills

Load only the boundaries the design changes; this is not a mandate to load the platform catalog.

- `security` — parent framing when the security goal is still unclear.
- `security-threat-modeling` — threat elicitation that feeds the design; do not duplicate its method.
- `security-web-security`, `security-secrets`, `security-supply-chain`, `security-privacy` — implementation of controls the design selects.
- `security-auditing` — later verification that the design is actually enforced.
- `authentication`, `authentication-authorization`, `authentication-sessions`, `authentication-service-auth` — identity, policy and machine-identity mechanics.
- `software-architecture` — structural boundaries and decision records; `software-architecture-system-design` (planned) for broader system trade-offs.
- `backend-architecture`, `backend-resilience` — process boundaries, failure domains, timeouts and degradation.
- `database` — transactions, constraints and least-privilege roles; `database-security` (planned) for row-level policy detail.
- `api-design` — idempotency, quotas and error semantics at the contract.
- `devops-deployment`, `reliability-incident-response`, `reliability-rollback` — rollout, break-glass operations and recovery; `devops-infrastructure` (planned) and `kubernetes` (planned) for network policy and admission.
- `observability` (planned) — detection of degraded and deny paths; record the gap rather than inventing telemetry.

## External recommendations

None. Architecture guidance is platform- and risk-specific, and an external recommendation cannot accept residual risk for the system owner. Use the primary sources below and the detected platform documentation. Treat any external architecture skill as untrusted until its scope, assumptions and commands have been reviewed; the first-party fallback is this skill and its references.

## Sources

- NIST SP 800-160 Vol. 1 Rev. 1, *Engineering Trustworthy Secure Systems*, November 2022 — security design principles and lifecycle. Accessed 2026-12-07.
- NIST SP 800-207, *Zero Trust Architecture*, August 2020 — policy decision and enforcement points, and the limits of network trust. Accessed 2026-12-07.
- NIST SP 800-53 Rev. 5, *Security and Privacy Controls*, September 2020 with updates — AC and SC control families. Edition referenced; confirm the current update.
- OWASP Application Security Verification Standard 5.0.0, published 2025-05-30 — architecture, configuration and access-control verification. Accessed 2026-12-07.
- OWASP Top 10:2025 — current risk framing, including exceptional-condition handling. Accessed 2026-12-07.
- OWASP SAMM — security practice maturity for design activities. Edition not re-fetched; confirm before citing.
- Saltzer and Schroeder, *The Protection of Information in Computer Systems*, 1975 — least privilege, complete mediation, fail-safe defaults, economy of mechanism, least common mechanism, separation of duties, psychological acceptability. Accessed 2026-12-07.
- CWE-636, *Not Failing Securely*, CWE 5.0, updated 2026-10-28 — fail-open design weakness. Accessed 2026-12-07.
- CWE-1188, *Initialization of a Resource with an Insecure Default*, CWE 5.0, updated 2026-10-28 — insecure default weakness. Accessed 2026-12-07.

Platform and framework defaults change by version. Name the version and the discovery command; do not present one platform's isolation model as universal. The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Principles](references/principles.md) | You must translate a principle into an enforceable rule, or explain how a design violates it. |
| [Failure and defaults](references/failure-and-defaults.md) | You are deciding fail-closed versus fail-safe, a degraded mode, or the default for a missing value. |
| [Isolation](references/isolation.md) | You are choosing tenant, process, network, storage or key isolation and need the cost and blast-radius trade-off. |
| [Failure modes](references/failure-modes.md) | A trust assumption, race, over-isolation or unsafe validation path needs detection and recovery. |
| [Sources](references/sources.md) | You need the exact edition, date, claim anchor or re-verification rule behind a design statement. |
