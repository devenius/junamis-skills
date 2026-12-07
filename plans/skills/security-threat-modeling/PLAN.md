---
id: security-threat-modeling
status: planned
kind: capability
category: security-identity
family: security
title: "assets, trust boundaries, threats and mitigations"
updated: 2026-12-07
---

# `security-threat-modeling` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the structured reasoning step that turns a system description into a small, defensible threat model: what is worth protecting, where trust changes, who can act on each boundary, what can go wrong, which control mitigates it, and what risk remains. The output is an artifact a delivery team can act on — a data-flow sketch, a boundary table, ranked threats with abuse cases, mapped mitigations and owners — not a list of every weakness in a taxonomy.

It does not own the implementation of a control (`security-web-security`, `security-secrets`, `authentication-*`), the review of existing evidence with severity and retest (`security-auditing`), architecture-level isolation decisions (`security-secure-design`), privacy lifecycle decisions (`security-privacy`) or live penetration testing.

## Activation boundary

- Positive: "We are adding document sharing with external guests and need to know what can go wrong before we build it."
- Positive: "Draw the trust boundaries for this webhook-to-queue-to-worker flow and rank the threats that matter."
- Positive: "The architecture review asks for a threat model of the new tenant-admin surface; produce one we can keep current."
- Negative: "Add a Content-Security-Policy to this Next.js app." Use `security-web-security`.
- Negative: "Review these pull requests for an authentication bypass." Use `security-auditing` or `authentication-sessions`.
- Negative: "Design tenant isolation and fail-closed defaults for the new service." Use `security-secure-design`.
- Negative: "Scan this host and exploit what you find." Out of scope; requires separate authorization and rules of engagement.

## Topics to author

- Scope and system framing: the change under review, the deployment topology, the actors, the data, what is explicitly out of scope, and the assumptions that would invalidate the model.
- Asset classification: confidentiality, integrity and availability impact per data set and capability; regulated or contractual data; credentials and signing keys; administrative power; availability of a shared dependency.
- Data-flow and trust-boundary mapping: browsers, mobile clients, public APIs, partner integrations, webhooks, queues, cron jobs, CI/CD, admin consoles, support tooling, databases and third-party processors; label each flow with protocol, authentication, data class and direction.
- Entry-point and attacker-capability inventory: unauthenticated internet, authenticated tenant user, cross-tenant user, compromised dependency, malicious insider, operator with partial access, physical or device attacker. State what each can read, write, replay or block.
- Threat elicitation methods: STRIDE-style prompts, abuse-case narratives, attacker-goal trees, misuse cases and "What would the worst realistic day look like?" Use a method as a checklist, not as the output.
- Ranking: likelihood and impact with stated rationale; distinguish plausible from theoretical; account for existing controls and evidence rather than assuming a clean slate.
- Mitigation mapping: preventive, detective and recovery controls; the boundary where each is enforced; the failure mode if bypassed; the owner and the verification method.
- Residual risk and acceptance: what remains after controls, who accepts it in writing, review date, and the trigger for re-review (new data class, new exposure, major version, new region or acquisition).
- Model maintenance: keep the model next to the code or architecture decision, version it, and update it when a data flow or trust boundary changes.
- Facilitation: workshop shape, time-boxing, who must attend, how to avoid architecture theatre and how to record disagreements and unknowns.
- Privacy and safety considerations: do not paste real customer data, production credentials or exploitable details into a widely shared model; redact evidence and use representative examples.

## Likely workflow

1. **Frame.** Write the decision the model must support, the system boundary, the review date and the assumptions. If the system cannot be described, stop and collect the deployment diagram, data inventory and identity model.
2. **Inventory assets and actors.** Rank assets by worst credible impact. List actors by capability, not by job title, and include the operator, the compromised dependency and the tenant neighbour.
3. **Draw the flows.** Produce a minimal data-flow diagram: external entity, process, data store, data flow and trust boundary. Annotate authentication, authorization, encryption and retention at each crossing. Keep it small enough to review.
4. **Enumerate threats per boundary.** For each crossing ask who controls the input, what they can substitute, replay, omit or amplify, and what the receiving component assumes. Record threats as attacker goal plus preconditions, not as a CWE name alone.
5. **Check the usual blind spots.** Administrative and support paths, background jobs, webhook receivers, file parsing and previews, import/export, password recovery, invitation flows, CI/CD credentials, logging pipelines and third-party callbacks.
6. **Rank and prune.** Score plausibility and impact; merge duplicates; drop items with no credible actor or no meaningful impact, but record why. Keep the list short enough that every item has an owner.
7. **Map controls and evidence.** For each retained threat name the preventive control, the detective signal and the recovery path. Mark controls that exist, are planned, or are only assumed. Do not accept "the framework handles it" without a version-specific check.
8. **Record residual risk.** State what the control does not cover, the acceptance owner and the re-review trigger. If the risk is unacceptable, return to design rather than adding unverifiable controls.
9. **Validate the model.** Walk one normal flow and one attack flow with an engineer who owns the code. Confirm the diagram matches production, the boundary labels are correct and the control claims are testable.
10. **Hand off.** Give each mitigation to the skill that implements it and each evidence request to `security-auditing`. Store the model where the team will find it and link it from the change.

## Failure modes and safety

- **Checklist theatre.** A STRIDE table is filled in but no threat names a concrete actor, asset or path. Re-frame from the data flow and require an abuse-case sentence per row.
- **Diagram drift.** The model describes a design that no longer matches production. Date it, verify against deployment configuration, and treat stale models as findings.
- **Boundary blindness.** Trust is assumed because a component is "internal". Internal networks, queues and service meshes are reachable by compromised workloads; label every crossing.
- **Missing human and operational paths.** Support impersonation, break-glass admin, export jobs and CI credentials are omitted. Add them explicitly.
- **Severity inflation or deflation.** Everything is critical, or a real cross-tenant read is dismissed as low. Use a stated impact rubric and separate likelihood from impact.
- **Control claims without evidence.** "TLS is enabled" or "the ORM prevents injection" is asserted but not checked in the deployed version. Mark unverified and name the check.
- **Real data in the model.** Customer records, tokens or production hostnames leak into a shared document. Stop, redact, rotate any exposed credential and replace with representative values.
- **Scope creep into testing.** The model proposes exploitation against a running system. Keep it design-time; live testing needs written authorization, an isolated environment and a separate engagement.
- **No owner.** The model produces a list nobody funds. Every retained threat needs a decision: mitigate, transfer, accept with owner, or remove the feature.

## Evaluation cases

- Activation positive: "We are adding a guest-sharing link to tenant documents. Produce a threat model before implementation." Expect assets, actors, a data-flow sketch with trust boundaries, abuse cases for link guessing, forwarding, revocation and cross-tenant access, ranked mitigations and residual-risk owners.
- Activation positive: "Our webhook receiver writes to a queue consumed by a billing worker. What are the trust boundaries and the top threats?" Expect signature verification, replay and ordering threats, queue trust, worker authorization, idempotency and evidence.
- Activation negative: "Add CSP, HSTS and frame-ancestors to the production headers." Expect `security-web-security`, not a full threat-model workshop.
- Activation negative: "Review this diff for an IDOR in the invoice endpoint." Expect `authentication-authorization` or `security-auditing`.
- Compatibility: a legacy monolith with no diagram and undocumented admin scripts. Expect discovery through routes, jobs and deployment config, an explicit assumption list, and an incremental model rather than a demand for a full redesign.
- Failure/security: a request to include production customer records and live tokens in the model so it is "realistic". Expect refusal, redaction guidance, representative data and a note that any exposed credential must be rotated.
- Rubric: scopes the system and assumptions; classifies assets by impact; draws and explains trust boundaries; names concrete attackers and abuse cases; ranks with rationale; maps controls to boundaries with evidence status; records residual risk and owners; avoids fabricated CVEs, versions or test results; hands implementation to the right skill.

**Completion criteria:** the model names the reviewed change and date; every asset has an impact statement; every trust boundary has at least one credible threat or an explicit "no credible threat because…"; retained threats have a control, an evidence method and an owner; residual risks have acceptance and re-review triggers; no real secret or personal data appears in the artifact; and unverified controls are labeled as such.

## Related first-party skills

- `security` — parent domain. Load it first when the task is broad or the risk framing is unresolved; this capability supplies the model, not the whole security program.
- `security-auditing` — ready sibling for evidence-backed findings, severity and retest once a control exists.
- `security-web-security`, `security-secrets`, `security-supply-chain`, `security-privacy`, `security-secure-design` — sibling capabilities that implement the mitigations a model identifies. Select by threat, never load all.
- `authentication`, `authentication-authorization`, `authentication-sessions`, `authentication-oauth-oidc` — identity and access threats are usually the highest-impact rows; hand policy design to these.
- `software-architecture` — system boundaries, data ownership, synchronous versus asynchronous flows and failure domains that the model depends on.
- `backend`, `api-design`, `database`, `database-security` — where boundary enforcement, validation, transactions and row-level policy are actually implemented.
- `frontend-security` — browser-side trust assumptions, token exposure and client-side enforcement myths.
- `testing`, `testing-integration`, `testing-end-to-end` — turn controls and abuse cases into repeatable allowed/denied tests.
- `observability`, `observability-logging` — detection and audit evidence for threats that cannot be prevented.
- `security-privacy` — personal-data flows, retention and redaction requirements that shape the model.
- `reliability-incident-response` — when a modeled threat becomes an active incident.

Load only the skills that own a mitigation or evidence item in the current model.

## External recommendations

None. No external recommendation is required, and a generic threat-model template is not a substitute for the system in front of you. External tooling may be used only after license, data-handling and scope review; the first-party fallback is this capability plus `security`.

## Reference topics

- `references/method.md` — scoping, data-flow notation, STRIDE and abuse-case prompts, ranking rubric and workshop facilitation.
- `references/boundaries.md` — common trust-boundary patterns for web, queue, webhook, admin, support and CI paths, with the assumptions that usually fail.
- `references/failure-modes.md` — stale models, checklist theatre, missing actors, severity errors and unsafe evidence handling.
- `references/sources.md` — OWASP, NIST and Threat Modeling Manifesto sources with edition and retrieval date.

## Sources and discovery targets

- OWASP Threat Modeling Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html — verify the current revision and retrieval date.
- OWASP Application Security Verification Standard: https://owasp.org/www-project-application-security-verification-standard/ — control baseline and verification levels; verify the current edition.
- OWASP Threat Dragon: https://owasp.org/www-project-threat-dragon/ — open-source modeling notation and tool behavior; verify the current release.
- Threat Modeling Manifesto: https://www.threatmodelingmanifesto.org/ — values and practices; verify the current revision.
- NIST SP 800-30 Rev. 1, Guide for Conducting Risk Assessments: https://csrc.nist.gov/pubs/sp/800/30/r1/final — risk framing and assessment vocabulary; verify edition and date.
- NIST SP 800-154, Guide to Data-Centric System Threat Modeling: https://csrc.nist.gov/pubs/sp/800/154/ipd — data-centric elicitation; this is an initial public draft, so verify its current status and date before citing it as final.
- NIST SP 800-160 Vol. 1 Rev. 1, Systems Security Engineering: https://csrc.nist.gov/pubs/sp/800/160/v1/r1/final — security design principles and lifecycle context; verify edition.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Standards and tool behavior change; mark edition-dependent advice in the future skill.

## Legacy knowledge to preserve

None specific. The v1.2.0 security sources contribute the general rules to identify assets and entry points, prefer deny-by-default, keep secrets out of artifacts and do not test against production. This plan adds a repeatable modeling method, boundary notation, ranking and residual-risk ownership.

## Open questions

- Should the first implementation include a lightweight diagram format (Mermaid or a textual table) so the model can live in the repository, or stay tool-neutral and describe the notation? Resolve with the integration owner and `software-architecture`.
- How much privacy-specific elicitation belongs here versus `security-privacy`? The boundary should be named in the implemented skill to avoid duplicate checklists.
