---
id: security-secure-design
status: planned
kind: capability
category: security-identity
family: security
title: "abuse cases, failure modes, isolation and safe defaults"
updated: 2026-12-07
---

# `security-secure-design` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns architecture-time security decisions: which abuse cases the design must survive, where enforcement points sit, how components are isolated, what happens when a dependency fails, and which default applies when configuration is missing. It turns principles such as deny-by-default, least privilege, complete mediation, fail-closed, separation of duties and blast-radius reduction into concrete decisions and tests for the system being built.

It does not enumerate threats for an existing system (`security-threat-modeling`), review code for findings (`security-auditing`), or implement a specific control such as CSP (`security-web-security`) or key rotation (`security-secrets`). It is not a license to redesign a stable system without a concrete risk.

## Activation boundary

- Positive: "Design the isolation model for a multi-tenant service that runs user-provided code."
- Positive: "Choose safe defaults for a new admin surface: what happens when the policy service is down, a role is missing or a tenant claim is absent?"
- Positive: "Our architecture assumes the internal queue is trusted; assess the blast radius and failure modes."
- Negative: "Document the threats to this existing checkout flow." Use `security-threat-modeling`.
- Negative: "Implement the RBAC checks on these routes." Use `authentication-authorization`.
- Negative: "Review this pull request for an authorization bug." Use `security-auditing`.
- Negative: "Make our cloud account secure." Too broad; split into a threat model and specific capability work.

## Topics to author

- Security principles as decisions: deny by default, least privilege, complete mediation, economy of mechanism, separation of duties, defense in depth, fail-safe defaults, least common mechanism and psychological acceptability. For each, state what it means in this architecture and how it can be violated.
- Abuse cases: attacker goals against the design, not just misuse of one endpoint; privilege escalation, tenant escape, supply-chain insertion, data exfiltration, resource exhaustion, denial of service, queue flooding, credential theft and insider misuse.
- Enforcement placement: a single choke point where possible, server-side and close to the data, not only at the edge or in the UI. Name the policy decision point, the enforcement point and the data owner.
- Trust assumptions: internal network, service mesh, queue, database, metadata service, CI runner, sidecar, shared cache and third-party webhook. State which are trusted, why, and what happens if the assumption is false.
- Isolation models: tenant, process, container, VM, browser origin, network segment, database schema or row, storage bucket and encryption key. Match isolation strength to the impact of escape; avoid sharing a runtime where the data classification forbids it.
- Failure behavior: fail closed versus fail open per control, degraded mode, timeout and retry budgets, circuit breakers, queue backpressure, read-only mode, and the operational cost of failing closed during an incident.
- Safe defaults: missing tenant, missing role, missing policy, unknown environment, empty allowlist, default admin, permissive CORS, open redirect, verbose errors, debug mode and unauthenticated health endpoints. A missing value must not grant access.
- Blast radius: credential scope, network egress, shared keys, shared database roles, cross-tenant caches, single points of failure and the ability to revoke one compromised component without taking down the system.
- State and concurrency: check-then-act races, TOCTOU, idempotency, replay, double-spend, invitation acceptance, quota enforcement and transactional boundaries.
- Administrative and operational design: break-glass access, impersonation, support tooling, audit logging, change approval, feature flags and kill switches, and the ability to disable a dangerous feature without a deploy.
- Resource protection: request and upload limits, pagination, query complexity, regex and parser limits, rate limits per identity and tenant, queue quotas and costly background jobs.
- Privacy-by-design inputs: minimization, retention and redaction as architectural constraints, without making legal determinations.

## Likely workflow

1. **Frame the design decision.** State the system, the new capability, the data classification, the users and the decision to make. Identify what is fixed (existing platform, compliance, latency) and what is open.
2. **List the assets and the worst outcomes.** Data disclosure, cross-tenant write, privilege escalation, supply-chain insertion, availability loss and safety impact. Rank by impact, not by how easy the attack is.
3. **Draw enforcement and trust.** Mark every place a request or job crosses a boundary and where authorization, validation and isolation are enforced. Identify assumptions with no enforcement behind them.
4. **Write abuse cases.** For each asset, describe an attacker with a specific capability attempting a specific outcome. Include a compromised dependency, a malicious tenant and an over-privileged operator.
5. **Choose isolation and authority.** Select the weakest isolation that meets the impact requirement; split credentials and roles; remove shared trust where a single compromise would cross a boundary. State the cost and operational burden.
6. **Define failure behavior.** For each control decide fail-closed or fail-open, the user-visible behavior, the alert, the recovery path and the maximum acceptable outage. Fail closed on authorization and identity; fail safely on non-security availability features with an explicit decision.
7. **Set defaults.** For every optional or missing input, define the secure default. Unknown tenant, role or environment must deny. Debug and permissive modes must be impossible in production by construction, not by convention.
8. **Reduce blast radius.** Scope network egress, separate keys and database roles, cap resource use and make revocation of one component independent of the rest.
9. **Test the design.** Walk normal, denied and failure scenarios: policy service unavailable, tenant claim missing, queue replayed, dependency compromised, admin impersonation. Turn each into a testable acceptance criterion.
10. **Record decisions.** Write an architecture decision or design note with the chosen control, rejected alternatives, residual risk, owner and review trigger. Hand implementation to the owning capability.

## Failure modes and safety

- **Trusting the internal network.** A compromised workload or SSRF reaches the database, metadata service or admin API. Authenticate and authorize service calls; segment egress.
- **Fail-open authorization.** A policy timeout allows the request. Fail closed for access decisions and design a degraded read-only mode if availability requires it.
- **Missing-value grants.** A null tenant ID, absent role or unset environment defaults to global or admin. Make absence deny and test it.
- **Enforcement in the UI only.** The API accepts the request directly. Enforce server-side at the data boundary.
- **Shared identity across tenants.** One database role or service account serves every tenant, so a bug becomes a full breach. Scope credentials and add tenant-aware policy.
- **Check-then-act race.** Two requests pass the quota or ownership check before either writes. Use transactions, constraints and idempotency.
- **Permissive debug mode.** Debug endpoints, stack traces or default credentials ship to production. Make them build-time impossible and verify the deployed configuration.
- **Unbounded resources.** A large upload, expensive query or regex exhausts the service. Add limits at the edge and at the worker.
- **Over-isolation.** A separate cluster per tenant is operationally unsustainable and creates new failure modes. Match isolation to impact and state the tradeoff.
- **Security architecture in a vacuum.** The design ignores latency, operability and existing platform constraints, so teams bypass it. Include cost, rollout and rollback.
- **Destructive validation.** Testing a fail-closed path by disabling the production policy service. Use a non-production environment or a controlled fault injection with approval.

## Evaluation cases

- Activation positive: "Design isolation for a service that executes tenant-supplied plugins." Expect impact-based isolation, per-tenant identity and keys, egress restriction, fail-closed authorization, resource limits and an escape test.
- Activation positive: "Our authorization service is a hard dependency. Decide what happens during an outage and how to avoid a full lockout." Expect per-path fail-closed decisions, break-glass with audit, degraded mode and an explicit availability tradeoff.
- Activation negative: "Find the IDOR in this endpoint." Expect `authentication-authorization` or `security-auditing`.
- Activation negative: "Add HSTS and CSP." Expect `security-web-security`.
- Compatibility: a monolith with a shared database role and a single admin account. Expect incremental scoping, a migration path that preserves operations, and a named residual risk rather than a rewrite mandate.
- Failure/security: a design that fails open when the policy service is unavailable because "availability is more important". Expect a challenge, a per-operation risk analysis, a safe degraded mode and an explicit owner acceptance if the risk remains.
- Rubric: names assets and worst outcomes; maps enforcement and trust assumptions; writes concrete abuse cases; chooses isolation proportionate to impact; defines fail-closed behavior and defaults; covers races and resource limits; includes operability and rollback; distinguishes decided, assumed and unverified controls.

**Completion criteria:** each security-relevant boundary has a named enforcement point; missing or unknown inputs deny by default; failure behavior is specified per control with an owner; isolation and credential scope match the data impact; abuse cases have acceptance tests including a compromised-component scenario; administrative and break-glass paths are designed and audited; residual risks are recorded; and no production fault injection or configuration change was performed without authorization.

## Related first-party skills

- `security` — parent domain; load when the security goal is still being framed.
- `security-threat-modeling` — elicitation of threats and boundaries that feed this design; do not duplicate its method.
- `security-web-security`, `security-secrets`, `security-supply-chain`, `security-privacy` — implementation of specific controls the design selects.
- `security-auditing` — later verification that the design is actually enforced.
- `authentication`, `authentication-authorization`, `authentication-sessions`, `authentication-service-auth` — identity, policy and machine-identity design.
- `software-architecture`, `software-architecture-system-design`, `software-architecture-microservices`, `software-architecture-modular-monolith` — structural choices, failure domains and boundaries.
- `backend`, `backend-architecture`, `backend-resilience` — service failure behavior, timeouts, circuit breakers and degradation.
- `database`, `database-security` — tenant isolation, roles, row-level policy and transaction boundaries.
- `api-design` — contract shape, idempotency, quotas and error semantics.
- `devops-infrastructure`, `kubernetes`, `docker` — network policy, workload identity, runtime isolation and admission control.
- `observability` — detection, audit and the signals that a fail-closed path is active.
- `reliability-incident-response` — break-glass and degradation during an incident.
- `security-privacy` — minimization and retention as design constraints.

Select only the boundaries the design actually changes; a secure-design review is not a mandate to load the whole platform catalog.

## External recommendations

None. Architecture guidance is platform- and risk-specific, and an external recommendation cannot accept residual risk for the system owner. Use the primary sources below and the detected platform documentation; any external architecture skill is untrusted until its scope and assumptions are reviewed.

## Reference topics

- `references/principles.md` — principles translated into enforceable design rules and common violations.
- `references/failure-and-defaults.md` — fail-closed decisions, degraded modes, missing-value defaults and production hardening.
- `references/isolation.md` — tenant, process, network, storage and key isolation with cost and blast-radius tradeoffs.
- `references/failure-modes.md` — trust assumptions, races, over-isolation and unsafe validation.
- `references/sources.md` — NIST, OWASP and foundational sources with edition and retrieval date.

## Sources and discovery targets

- NIST SP 800-160 Vol. 1 Rev. 1, Systems Security Engineering: https://csrc.nist.gov/pubs/sp/800/160/v1/r1/final — security design principles and lifecycle; verify edition.
- NIST SP 800-207, Zero Trust Architecture: https://csrc.nist.gov/pubs/sp/800/207/final — trust, policy decision and enforcement points; verify edition.
- NIST SP 800-53 Rev. 5, AC and SC control families: https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — access and system protection controls; verify update.
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/ — architecture and configuration requirements; verify current edition.
- OWASP SAMM: https://owaspsamm.org/ — security practice maturity and design activities; verify version.
- OWASP Secure by Design / proactive controls guidance: https://owasp.org/www-project-proactive-controls/ — control selection; verify current edition.
- Saltzer and Schroeder, The Protection of Information in Computer Systems: https://web.mit.edu/Saltzer/www/publications/protection/ — foundational principles; verify the hosted text.
- CWE-636, Not Failing Securely: https://cwe.mitre.org/data/definitions/636.html — fail-open weakness; verify current entry.
- CWE-1188, Insecure Default Initialization of Resource: https://cwe.mitre.org/data/definitions/1188.html — default-state weakness; verify current entry.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Cloud and framework behavior changes; mark platform-dependent advice.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: deny by default on the server, never trust a client-side role check, do not weaken an existing guard to make a test pass, and do not touch production identity data during development. This plan adds explicit failure behavior, isolation and blast-radius decisions.

## Open questions

- How prescriptive should the isolation guidance be for serverless and managed platforms where the runtime boundary is not controlled by the team? Resolve at authoring time by naming the platform assumptions.
- Should break-glass design be owned here or by `reliability-incident-response`? The implemented skill should state the handoff so emergency access is not designed twice.
