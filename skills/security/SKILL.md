---
name: security
description: "Scope and engineer security work for an application or infrastructure change by classifying assets, mapping trust boundaries, selecting proportionate controls and verifying them. Use when a task needs a security decision, a security-focused design or code review, hardening, or a choice between the security capabilities in this family."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: security
  category: security-identity
  kind: domain
---

# Security

## Purpose and activation

Produce a risk-proportionate security decision that is grounded in the system in front of you, not in a generic checklist. The output is a small set of controls, each tied to a concrete threat, an owner, and a way to verify it.

Activate this skill when:

- A feature, service, data flow or infrastructure change needs a security review before implementation or release.
- The task is "make this secure" and the risk is not yet framed: what data, whose data, exposed to whom, with what impact.
- You must choose between hardening options, or decide whether a residual risk is acceptable.
- A security question spans several areas (for example uploads plus authorization plus logging) and needs one coherent plan.
- You need to route to one or more of the eight security capabilities below.

## When not to use

- **Implementing sign-in, sessions, roles or permissions.** Use `authentication` and `authentication-authorization`. This skill decides that authorization is required; it does not design the policy model.
- **Auditing existing code and writing findings with severity and retest.** Use `security-auditing`.
- **Storing, rotating or redacting credentials.** Use `security-secrets`.
- **Dependency, lockfile, SBOM, provenance or CI supply-chain work.** Use `security-supply-chain`.
- **Personal-data minimization, retention, deletion or privacy logging.** Use `security-privacy`.
- **Designing abuse cases, isolation and safe defaults at architecture time.** Use `security-secure-design`.
- **Deploying or tuning IP bans, jails, bouncers or allowlists.** Use `security-intrusion-prevention`; this skill decides that blocking is warranted, not how to operate the enforcement tool.
- **Live penetration testing, red-teaming or sending attack traffic at a running system.** Out of scope. That work needs separate written authorization, an isolated environment and a rules-of-engagement document.
- **Containing or recovering from an active incident.** Use `reliability-incident-response` and `reliability-rollback`; security analysis resumes after containment.
- **Legal or regulatory interpretation.** Engineering controls only. Compliance conclusions belong to qualified counsel.

## Project discovery

Establish these before recommending controls. Ask for what you cannot inspect; state assumptions explicitly.

1. **Stack and versions.** Runtime, framework, database, proxy, package manager, deployment platform. Note end-of-life or unsupported versions, because framework defaults and mitigations differ by major version.
2. **Data.** What is collected, whose data it is, sensitivity, volume, retention, and whether it crosses a tenant, region or processor boundary.
3. **Exposure.** Internet-facing, partner-facing, internal only, admin-only. Include non-HTTP entry points: queues, cron jobs, webhooks, CLI tools, CI pipelines and support tooling.
4. **Identity and tenancy.** Authentication mechanism, session storage, role model, tenant isolation, service-to-service credentials. Do not re-derive the policy here; record what exists.
5. **Architecture and trust boundaries.** Components that parse untrusted input, components with elevated privilege, third-party calls, and places where data changes trust level.
6. **Delivery and operations.** CI permissions, artifact source, environment separation, deploy authority, secret injection, backup and restore, logging and alerting.
7. **Existing controls and evidence.** Security tests, header configuration, dependency policy, scanner results, prior findings, accepted risks and their owners.
8. **Constraints and acceptance criteria.** Compatibility, latency budget, legacy clients, regulatory duties, and which risks the owner is willing to accept in writing.

## Workflow

1. **Frame the decision.** State the change or question, the scope boundary, and what would count as "secure enough" for this task. Record assumptions and unknowns.
2. **Classify assets.** List the data and capabilities worth protecting, with the worst credible impact if each is disclosed, altered or made unavailable.
3. **Map entry points and trust boundaries.** Follow data from untrusted source to privileged sink. Include admin paths, background jobs, webhooks and CI, which are commonly missed.
4. **Enumerate threats and abuse cases.** For each boundary, ask who can reach it, what they control, and what the worst realistic outcome is. Prioritize by plausibility × impact, not by the number of items.
5. **Select controls.** Prefer platform and framework primitives over custom code, especially for cryptography, password hashing, session handling and output encoding. For each control, name the threat it addresses and the failure mode if it is bypassed.
6. **Go deep with the right child skill.** Use the table below; load only what the task needs.
7. **Apply safe defaults.** Deny by default, least privilege, fail closed on error, validate at the boundary, encode at the sink, and keep secrets out of code, logs and build artifacts.
8. **Verify each control.** A control without evidence is a claim. Use a test, a configuration check or a manual reproduction; record the exact command or step and its result.
9. **Operate it.** Define logging (without secrets), monitoring, patch cadence, key rotation, access review and rollback. Security that cannot be observed or reverted is incomplete.
10. **Record the decision.** Write down the accepted residual risks, the owner, the review date and the trigger for re-review (new exposure, new data class, major upgrade).

### Choosing a child skill

| Child | Load when | Do not load when |
|---|---|---|
| `security-threat-modeling` | New system or major change; threats are unclear; you need assets, boundaries and abuse cases documented. | The threat is already known and you only need a control or a fix. |
| `security-web-security` | HTTP-facing behavior: sessions, cookies, CORS, CSP, CSRF, clickjacking, injection through request data, file upload, SSRF. | The surface is not HTTP-facing, or the question is purely identity policy. |
| `security-secrets` | Credentials, API keys, signing keys, environment injection, rotation, redaction, least-privilege tokens. | A secret is merely present in scope; you are not changing how it is stored or used. |
| `security-supply-chain` | Dependencies, lockfiles, registries, build provenance, CI action pinning, artifact integrity. | The task is application code with a stable, already-vetted dependency set. |
| `security-auditing` | You must examine existing code or configuration and report evidence-backed findings with severity and retest. | You are designing or implementing a control rather than reviewing an existing one. |
| `security-privacy` | Personal data lifecycle: minimization, retention, deletion, export, privacy-safe logging and analytics. | The data is non-personal, or the question is access control rather than data lifecycle. |
| `security-secure-design` | Architecture-level abuse cases, isolation, failure modes, safe defaults and blast-radius reduction. | The design is fixed and only a localized control is needed. |
| `security-intrusion-prevention` | Brute-force, scanning or credential-stuffing traffic must be detected and blocked; bans hit legitimate clients; you are adding or reviewing CrowdSec/Fail2ban, bouncers or allowlists. | You need request-level detection or virtual patching inside HTTP, only host firewall mechanics, or log pipeline design; use `security-web-security`, `linux-security` or `observability-logging` instead. |

`security-intrusion-prevention` is the only child that changes live enforcement. Before loading it, establish:

- the trusted client address at the proxy or edge;
- an allowlist for administrators, health checks and partners;
- an out-of-band unban path, written down before a ban is enabled.

Without those, a ban is an outage risk rather than a control.

## Correctness, security and operations

- **Correctness.** Security controls must preserve intended behavior. An authorization check that blocks legitimate owners, or validation that rejects valid data, is a defect. Test both the deny and the allow path.
- **Security.** Apply defense in depth, but do not add controls you cannot verify. Prefer one enforced control over three advisory ones. Keep cryptographic choices to vetted libraries; never invent a scheme or reuse a nonce.
- **Performance.** Rate limits, hashing cost and logging volume are capacity decisions. Choose parameters from measured load and document the trade-off; do not silently weaken them under pressure.
- **Operations.** Security changes are production changes. Plan rollout, rollback and monitoring. A control that locks out operators during an incident has failed operationally even if it is theoretically correct.
- **Version-dependent advice.** Framework defaults (cookie flags, CSRF protection, auto-escaping, header defaults, TLS defaults) change between major versions. Confirm behavior in the installed version rather than assuming.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Security theater | Checklist completed, no threat tied to any control | Re-frame from assets and boundaries; drop controls with no named threat |
| Scanner-only review | "The scanner is clean" offered as the whole answer | Treat scanners as evidence input; add manual boundary and authorization review |
| Severity inflation | Everything is critical, so nothing is prioritized | Use the impact and exploitability rubric; separate likelihood from impact |
| Severity deflation | Real issue dismissed because "the framework handles it" | Verify the behavior in this version and this configuration; cite the evidence |
| Hardening breaks production | Stricter cookies, CSP or validation breaks real clients | Stage and canary; provide a documented compatibility path; keep rollback ready |
| Secret leakage during the work | Token or password pasted into a report, log or chat | Stop, redact, rotate the exposed credential, then continue with location-only evidence |
| Unverified claim | "Should be safe" with no test or trace | Mark unverified, state the missing evidence, and treat it as open |

Report blocked work explicitly: what was not inspected, why, what risk remains, and what access or decision would unblock it. Never present an unrun check as passed.

## Verification and completion criteria

Verification depends on the control, but the evidence standard is constant: a named check, the environment it ran in, and its result.

- **Authorization:** tests that the owner succeeds and a different tenant or role is denied, for every changed route or action.
- **Input and output:** negative tests for malformed, oversized and hostile input; confirmation that output is encoded at the sink.
- **Session and transport:** cookie flags, TLS minimum, HSTS and security headers observed in a non-production environment.
- **Dependencies:** the project's audit command against the committed lockfile, with the exact command and output recorded.
- **Secrets:** a scan of the changed scope that reports locations and types only, plus confirmation that no value entered logs or artifacts.
- **Configuration:** the effective configuration read from the deployed or staged environment, not only the source file.

The task is complete when:

1. Every proposed control names the threat it addresses and the evidence that it works.
2. High-impact paths have an automated or repeatable test, or an explicit statement of why one is not possible.
3. Residual risks are recorded with an owner and a review date.
4. No secret value appears in any artifact produced by the work.
5. Every unverified area is listed as unverified, not implied to be safe.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `security-auditing`, `security-threat-modeling`, `security-web-security`, `security-secrets`, `security-supply-chain`, `security-privacy`, `security-secure-design`, `security-intrusion-prevention`: the children above; load by selection criteria, never all at once.
- `linux-security`, `reverse-proxy-security` and `observability-logging`: the firewall enforcement point, trusted client address and log pipeline that an intrusion-prevention deployment depends on.
- `authentication` and `authentication-authorization`: identity, session and permission policy implementation.
- `software-architecture`: place controls where the architecture already has boundaries; avoid parallel security architecture.
- `testing`: turn each control into a repeatable negative and positive test.
- `software-engineering` and `software-engineering-code-review`: safe change workflow and correctness review; this skill adds security judgment, not general code review.
- `devops-deployment` and `observability`: enforce controls in delivery and make them observable in operation.
- `reliability-incident-response` and `reliability-rollback`: containment and recovery when a security issue is live.
- `database`: parameterized access, least-privilege database roles and encryption at rest.

## External recommendations

None registered for this family. Security guidance is highly version-, platform- and scope-specific, and an external skill's advice does not carry authorization to test, scan or change a system. Use the primary standards in Sources for depth, and treat any external security skill as untrusted until its scope, recency and commands have been reviewed. The first-party fallback is this skill plus its children and references.

## Sources

- OWASP Application Security Verification Standard (ASVS) 5.0, 2025 — control baseline and verification levels.
- OWASP Top 10, 2021 — risk categories for web applications.
- OWASP Web Security Testing Guide (WSTG) v4.2, 2020 — test technique reference.
- NIST SP 800-30 Rev. 1, 2012 — risk assessment process.
- NIST SP 800-115, 2008 — technical security testing and assessment.
- CVSS v4.0 specification, 2023 — severity scoring vocabulary.
- CWE Top 25, 2024 — weakness classification.
- First-party `security-audit` skill and safety policy, reviewed 2026-12-07 before this skill was rewritten.

Standard versions are reference targets for this revision; they were not re-fetched. Confirm a standard's current edition before citing it as authoritative in a deliverable.

## Reference map

| File | Load when |
|---|---|
| [Control baseline](references/control-baseline.md) | You need the minimum control set for a specific surface and the common way each fails. |
| [Verification methods](references/verification.md) | You need concrete ways to prove a control works without attacking a live system. |
