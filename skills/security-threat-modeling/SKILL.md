---
name: security-threat-modeling
description: "Produce a small, defensible threat model for a system or change: frame the decision, classify assets, draw data flows and trust boundaries, elicit STRIDE and abuse cases, rank threats by plausibility and impact, map preventive, detective and recovery controls, and record residual risk with owners and re-review triggers. Use before building a new flow, when a design review asks for threats and boundaries, or when an existing model may be stale."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: security
  category: security-identity
  kind: capability
---

# Security threat modeling

## Purpose and activation

Turn a system description into an artifact a delivery team can act on: a scoped decision, classified assets, a data-flow sketch with labelled trust boundaries, ranked threats written as abuse cases, controls with evidence status and owners, and residual risk that someone accepts in writing.

The model is design-time reasoning, not a vulnerability scan and not a taxonomy dump. Keep it small enough to review, current enough to trust, and specific enough that every retained threat names a concrete actor, path and asset.

Activate this skill when:

- A new feature, service, integration, data flow or exposure is being designed and the team needs to know what can go wrong before building it.
- An architecture or security review asks for assets, trust boundaries, abuse cases or ranked threats.
- An existing model must be refreshed after a new data class, exposure, region, acquisition, major version or incident.
- A team disagrees about risk and needs a shared written basis for a funding or design decision.
- You must choose which mitigation to fund first, or decide whether a residual risk is acceptable.

## When not to use

- **Implementing a browser or HTTP control.** Adding CSP, HSTS, cookie flags, CORS, CSRF defence, SSRF controls or output encoding belongs to `security-web-security`.
- **Reviewing existing code or configuration for defects.** Evidence-backed findings, severity and retest belong to `security-auditing`; object-level permission defects usually need `authentication-authorization`.
- **Designing architecture-level isolation, fail-closed defaults or blast-radius reduction.** Use `security-secure-design`; this skill identifies the need, not the isolation mechanism.
- **Personal-data minimization, retention, deletion or privacy-safe analytics.** Use `security-privacy`; name the privacy dependency in the model instead of duplicating its checklist.
- **Secret storage, injection, rotation or redaction.** Use `security-secrets`.
- **Dependency, lockfile, SBOM or build-provenance work.** Use `security-supply-chain`.
- **Live penetration testing, red-teaming, scanning or exploitation.** Out of scope. That work needs separate written authorization, an isolated target and rules of engagement.
- **Containing an active incident.** Use `reliability-incident-response`; resume modeling after containment.
- **Legal or regulatory interpretation.** Engineering risk only; compliance conclusions belong to qualified counsel.

## Project discovery

Establish these before drawing anything. Ask for what you cannot inspect, and write every unresolved item as an assumption with an invalidation trigger.

| Area | Evidence to collect |
|---|---|
| Decision | The design, release or funding decision the model must support; the deadline and the reviewer. |
| Boundary | The change under review, the system around it, and what is explicitly out of scope. |
| Topology | Deployment diagram, infrastructure-as-code, route table, runtime and framework versions; the production path, not only the design document. |
| Actors | Identity model, tenant model, service identities, administrators, support staff, CI jobs and third-party callers. Describe capability, not job title. |
| Assets | Data classes, volume, retention, regulated or contractual data, credentials and signing keys, administrative power, shared dependencies. |
| Flows | Browser, mobile, API, partner, webhook, queue, cron, import/export, file preview, admin console, support tooling, CI/CD and logging paths. |
| Crossings | Where authentication, authorization, network policy, encryption, tenancy or data ownership changes. |
| Human paths | Impersonation, break-glass access, manual exports, bulk operations, on-call runbooks and vendor support. |
| Existing controls | Preventive, detective and recovery controls with the evidence that they work in this deployment; distinguish existing, planned and assumed. |
| Constraints | Legacy clients, availability, latency, compatibility, contractual duties and risks the owner will accept in writing. |
| Artifact | Where the model will live, who owns it, who reviews it and when it is re-reviewed. |

If the system cannot be described at all, stop and collect the diagram, data inventory and identity model. A model built on guesses is a source of false confidence.

## Workflow

1. **Frame the decision.** Write the change, the system boundary, the review date and the assumptions. State what would invalidate the model: a new data class, a new exposure, a major upgrade, a new region or an acquisition.
2. **Inventory assets.** Rank each data set and capability by the worst credible confidentiality, integrity and availability impact. Include credentials, signing keys, administrative power and availability of a shared dependency.
3. **Inventory actors by capability.** List unauthenticated internet, authenticated tenant user, cross-tenant user, compromised dependency, malicious insider, operator with partial access and physical or device attacker. Say what each can read, write, replay or block.
4. **Draw the flows.** Produce one minimal data-flow diagram with external entities, processes, data stores, flows and trust boundaries. Annotate every crossing with protocol, authentication, authorization, data class and direction.
5. **Enumerate threats per boundary.** For each crossing ask who controls the input, what they can substitute, replay, omit or amplify, and what the receiving component assumes. Record an attacker goal and preconditions, not a CWE name alone.
6. **Check the blind spots.** Administrative and support paths, background jobs, webhook receivers, file parsing and previews, import/export, password recovery, invitations, CI/CD credentials, logging pipelines and third-party callbacks.
7. **Rank and prune.** Separate plausibility from impact, merge duplicates, and drop items with no credible actor or no meaningful impact. Record why an item was dropped rather than silently deleting it.
8. **Map controls and evidence.** For each retained threat name the preventive control, the detective signal and the recovery path, the boundary where each is enforced and the failure mode if it is bypassed. Mark each control as existing, planned or assumed, and give the check that would prove it.
9. **Record residual risk.** State what the controls do not cover, who accepts the remainder, the review date and the trigger for re-review. If the risk is unacceptable, return to design instead of stacking unverifiable controls.
10. **Validate and hand off.** Walk one normal flow and one attack flow with an engineer who owns the code. Give each mitigation to the skill that implements it and each evidence request to `security-auditing`.

### Data-flow notation

| Element | Meaning | Required label |
|---|---|---|
| External entity | A person, client, partner or system outside your control. | Identity and capability. |
| Process | Code that transforms, authorizes or forwards data. | Trust level and owner. |
| Data store | Database, object store, queue, cache, log or backup. | Data class, retention and who can read it. |
| Data flow | A request, event, file or replication stream. | Protocol, direction, authentication and data class. |
| Trust boundary | A place where the assumptions about the sender change. | What changes and who enforces it. |

Prefer a textual table or a checked-in diagram over a proprietary drawing nobody can diff. Keep the diagram under roughly fifteen elements; split the model when it grows beyond that.

### Threat statement grammar

Write every row as one sentence:

> An attacker with `<capability>` can `<action>` against `<asset>` through `<path>` because `<assumption>`, causing `<impact>`.

Example: "An authenticated tenant user can read another tenant's exported invoice by guessing a sequential export identifier because the download handler authorizes the session but not the export's tenant, causing cross-tenant disclosure of billing data."

A row that cannot fill every slot is not ready to rank. Keep it as an open question with the missing evidence named.

### Elicitation prompts

| Prompt | Question to ask | Example abuse case |
|---|---|---|
| Spoofing | Can the sender prove who it is at this crossing? | A partner webhook is accepted without signature verification; anyone who learns the URL can post billing events. |
| Tampering | What can the sender change without detection? | A hidden tenant field in a form is trusted by the server and reassigns ownership. |
| Repudiation | Can an actor deny an action later? | An admin export has no actor-attributed audit record. |
| Information disclosure | What leaks through data, errors, timing or metadata? | A preview service returns internal object-store URLs in an error body. |
| Denial of service | What can be amplified or made expensive? | An unauthenticated search endpoint allows unbounded regex input. |
| Elevation of privilege | What does the receiver assume about the caller's rights? | A worker trusts a queue message's `tenant_id` without checking the producer. |

Also ask: "What would the worst realistic day look like?", "What does the operator assume that the tenant can influence?", "What happens after a dependency is compromised?", and "Which flow has no owner?"

### Ranking rubric

| Level | Impact anchor | Plausibility anchor |
|---|---|---|
| Critical | Full platform compromise, mass cross-tenant disclosure, safety impact. | Anonymous or one normal account, no meaningful prerequisite. |
| High | Significant disclosure, modification or outage; tenant or privilege escape. | Normal account plus a common configuration or user action. |
| Medium | Limited disclosure or modification; one defence layer bypassed. | Specific role, race, feature flag or chained condition. |
| Low | Small leak, hygiene gap, or impact only with another flaw. | Difficult precondition or narrow deployment. |

Rank plausibility and impact separately, then combine. Existing controls may lower plausibility only when their evidence is verified; they rarely lower impact. A theoretical threat with no credible actor and no path is recorded as dropped with its reason, not inflated to fill a row.

## Model quality and evidence handling

- **Accuracy.** The diagram must match deployment evidence, not only the intended design. Check route registration, infrastructure configuration and the actual identity provider before trusting a control claim.
- **Evidence status.** Label each control existing, planned or assumed. "The framework handles it" is not evidence until the installed version and active configuration are checked.
- **Safety.** Never paste real customer records, production tokens, private hostnames or live exploit payloads into a widely shared model. Replace them with representative values; if a credential was exposed, stop and rotate it.
- **Facilitation.** Time-box the workshop, start from the diagram rather than a blank page, and record disagreements and unknowns instead of forcing consensus. The model is a decision aid, not architecture theatre.
- **Accessibility.** Keep the artifact text-first, use real table headers, do not encode risk by colour alone, and add alt text or a textual equivalent for any diagram.
- **Maintenance.** Version the model beside the code or architecture decision. Treat a model that no longer matches production as a finding, not as documentation debt.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Checklist theatre | A STRIDE table is filled in, but no row names a concrete actor, asset or path. | Re-frame from the data flow; require an abuse-case sentence per retained row. |
| Diagram drift | The model describes a design that production no longer uses. | Date the model, compare it with deployment configuration, and schedule a refresh. |
| Boundary blindness | Trust is assumed because a component is "internal". | Label every crossing; treat queues, service meshes and internal APIs as reachable by compromised workloads. |
| Missing human paths | Support impersonation, break-glass admin, exports and CI credentials are absent. | Add them explicitly and ask who reviews each action. |
| Severity inflation | Everything is critical, so nothing is funded. | Apply the impact and plausibility rubric; separate precondition from outcome. |
| Severity deflation | A real cross-tenant read is dismissed as low because it needs an account. | State the worst credible impact and let the owner accept it in writing. |
| Control claim without evidence | "TLS is enabled" or "the ORM prevents injection" is asserted, not checked. | Mark it assumed, name the check and assign the evidence request. |
| Real data in the artifact | Customer records, tokens or production hostnames appear in a shared document. | Stop, redact, rotate any exposed credential and replace with representative values. |
| Scope creep into testing | The model proposes exploitation against a running system. | Keep it design-time; live testing needs written authorization and a separate engagement. |
| No owner | The model produces a list nobody funds or revisits. | Give every retained threat a decision: mitigate, transfer, accept with owner, or remove the feature. |
| Analysis paralysis | The model grows without producing a decision. | Cap the retained list, time-box the workshop and escalate the unresolved risk to the decision owner. |

## Verification and completion criteria

A model is complete when all of these are true:

1. The reviewed change, system boundary, review date and assumptions are named.
2. Every asset has a confidentiality, integrity and availability impact statement.
3. Every trust boundary has at least one credible threat or an explicit "no credible threat because…".
4. Every retained threat has a control, an evidence method and an owner.
5. Every residual risk has an acceptance owner, a review date and a re-review trigger.
6. One normal flow and one attack flow were walked with an engineer who owns the code.
7. No real secret, personal record or live exploit payload appears in the artifact.
8. Unverified controls and unexamined paths are labelled, not implied safe.
9. The model is stored where the team will find it and linked from the change.

Verification methods: compare the diagram with the deployed route table and infrastructure configuration; re-read each control claim against a version-specific check; ask a second reviewer to trace one threat from source to sink without your explanation; and confirm the owner accepts each residual risk.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `security` | The task is broad, the risk framing is unresolved, or you need the family method. | This skill supplies the model, not the whole programme. |
| `security-auditing` | A control now exists and needs evidence, severity and retest. | Auditing reviews artifacts; this skill reasons about design. |
| `security-web-security` | A retained threat is XSS, CSRF, SSRF, injection or a browser header. | Web security owns the control implementation. |
| `security-secure-design` | The model needs isolation, fail-closed defaults or blast-radius design. | This skill identifies the boundary; secure design chooses the mechanism. |
| `security-privacy` | Personal-data flows, retention or deletion shape the risk. | Privacy owns the lifecycle; this skill names the dependency. |
| `security-secrets` | Credentials, signing keys or rotation appear in a flow. | Secrets owns storage, injection and retirement. |
| `security-supply-chain` | A dependency, build step or artifact is part of the attack path. | Supply chain owns provenance and dependency controls. |
| `authentication` / `authentication-authorization` | Identity, session or permission policy is the mitigation. | These own the policy model; this skill ranks the threat. |
| `authentication-sessions` / `authentication-oauth-oidc` | Session lifetime, revocation or redirect flow is the control. | They own session and OIDC mechanics. |
| `software-architecture` | System boundaries, ownership or synchronous versus asynchronous flow is unclear. | It supplies the architecture facts the model depends on. |
| `backend`, `api-design`, `database` | The control is enforced in a handler, contract or query layer. | These own the implementation. |
| `frontend-security` (planned) | Browser-side rendering and client trust assumptions dominate. | It owns the frontend control depth. |
| `testing` (planned), `observability` (planned) | A threat needs a regression test or a detection signal. | They own the test harness and telemetry. |
| `reliability-incident-response` | A modeled threat has become an active incident. | Incident response contains it; modeling resumes later. |

Load only the skills that own a mitigation or evidence item in the current model.

## External recommendations

None. No external recommendation is required for this capability. A generic threat-model template is not a substitute for the system in front of you, and external tooling may be used only after licence, data-handling and scope review. The first-party fallback is this skill plus `security` and the sources below.

## Sources

- OWASP, *Threat Modeling Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html — living document; accessed 2026-12-07.
- Threat Modeling Manifesto, https://www.threatmodelingmanifesto.org/ — values, practices and anti-patterns; accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, published 2025-05-30 — threat-modeling and design requirements; accessed 2026-12-07.
- OWASP, *Top 10:2025*, https://owasp.org/Top10/2025/ — current risk categories; accessed 2026-12-07.
- NIST, *SP 800-30 Rev. 1, Guide for Conducting Risk Assessments*, September 2012 — risk framing and assessment vocabulary; accessed 2026-12-07.
- NIST, *SP 800-154 (Initial Public Draft), Guide to Data-Centric System Threat Modeling* — draft status not confirmed at 2026-12-07; verify before citing it as final.
- NIST, *SP 800-160 Vol. 1 Rev. 1, Engineering Trustworthy Secure Systems*, November 2022 — security design principles and lifecycle context; accessed 2026-12-07.
- OWASP Threat Dragon, https://owasp.org/www-project-threat-dragon/ — open-source modeling notation; confirm the current release before naming tool behaviour.

Standards and tool behaviour change. Re-check the edition and date before quoting a requirement as authoritative in a deliverable, and never present an unverified control as tested.

## Reference map

| File | Load when |
|---|---|
| [Method](references/method.md) | You need the scope sheet, data-flow notation, STRIDE and abuse-case prompts, ranking rubric or a workshop plan. |
| [Trust boundaries](references/boundaries.md) | You are labeling a web, queue, webhook, admin, support, CI/CD or third-party crossing and need the assumptions that usually fail. |
| [Failure modes](references/failure-modes.md) | The model looks complete but may be stale, theatrical, unsafe or unowned; or a review disagrees about severity. |
| [Sources](references/sources.md) | You are choosing a standard, checking an edition, or recording source evidence for the model. |
