# Failure modes in threat modeling

## When to load this reference

Load this reference when a model already exists and you are reviewing it, when a review meeting is producing more heat than decision, or when someone proposes putting production evidence into the model. It covers stale models, checklist theatre, missing actors, severity disputes, unsafe evidence and models with no owner.

## Failure table

| Failure | Symptom | Why it happens | Recovery |
|---|---|---|---|
| Checklist theatre | Every STRIDE letter has a row, but no row names an actor, asset and path. | The team optimizes for completing a template. | Reject rows that cannot become a threat sentence; re-elicit from the data flow. |
| Diagram drift | The model describes a design that production abandoned. | The model was written once and never linked to change. | Date every model; compare with the route table and deployment config; treat drift as a finding. |
| Boundary blindness | "Internal", "private subnet" or "service mesh" is used as a trust argument. | Network location is confused with authorization. | Label every crossing; ask what a compromised low-privilege workload can reach. |
| Missing human paths | Support impersonation, break-glass admin, exports and CI credentials are absent. | The diagram models only customer requests. | Add operator, support, finance, legal and pipeline actors explicitly. |
| Missing dependency path | A third-party widget, queue or identity provider is drawn as a plain box. | Dependencies are treated as infrastructure, not attackers. | Model the dependency as an external entity with its own compromise scenario. |
| Severity inflation | Most rows are critical; owners stop reading. | No shared impact rubric; fear substitutes for analysis. | Rank impact and plausibility separately; require a one-sentence rationale. |
| Severity deflation | A real cross-tenant read is called low because it "needs an account". | The reviewer anchors on exploit difficulty, not impact. | State worst credible impact; let the owner accept risk in writing. |
| Control claim without evidence | "TLS is on", "the ORM parameterizes", "the framework escapes". | Framework defaults are assumed across versions and configurations. | Mark assumed; name the version-specific check; assign an evidence owner. |
| Control duplication | Three controls are listed for one threat, none verified. | Defense in depth is used to avoid choosing an enforcement point. | Name the primary control and its enforcing component; list the rest as detection or recovery. |
| Real data in the model | Customer records, tokens, production hostnames or live payloads appear. | "Realistic" is confused with "useful". | Stop, redact, rotate exposed credentials, substitute representative values. |
| Scope creep into testing | The model proposes sending exploit traffic at a shared environment. | Design review drifts into penetration testing. | Keep it design-time; require written authorization and an isolated target for any test. |
| No owner | Threats are ranked and then never funded or revisited. | The model has no decision owner. | Require mitigate, transfer, accept or remove for every retained row, with a name. |
| Orphaned artifact | The model lives in a wiki nobody opens or a ticket that closed. | No link from code or architecture decision. | Store beside the design or service, link from the change and add a review date. |
| Single-reviewer bias | One person's mental model becomes the system of record. | No engineer who owns the code attended. | Walk one normal and one attack flow with the code owner; record disagreements. |
| Tool-driven completeness | The tool exports fifty threats, but none are ranked or owned. | Automation is mistaken for judgment. | Treat tool output as candidate input; prune with the rubric. |
| Premature solutioning | The session designs controls before agreeing on the threat. | Engineers are more comfortable fixing than framing. | Finish elicitation and ranking before mitigation design. |

## Stale-model triage

Run this when inheriting a model or reviewing one older than the last major change.

1. **Date and revision.** Does the model name the commit, release or architecture version it describes?
2. **Topology.** Compare the diagram with the current deployment configuration, CDN rules and service list. Any missing component is drift.
3. **Actors.** Has a new role, tenant type, partner, region or acquisition appeared since the model was written?
4. **Data.** Has a new data class, retention rule or processor been added?
5. **Controls.** Were any controls removed, replaced or newly enabled? Re-check the evidence status, not just the claim.
6. **Incidents.** Has an incident since then invalidated an assumption? Add the incident as evidence.
7. **Ownership.** Does the named owner still exist? If not, the model is unowned.

If more than one of these fails, do not patch the old document silently. Either refresh it with a dated revision or mark it superseded and build a smaller model for the current change.

## Severity disputes

When two reviewers disagree, make the disagreement explicit rather than averaging scores.

- Write the impact sentence each reviewer believes: who loses what, how much and for how long.
- Write the reachability each assumes: anonymous, normal account, admin, insider, or chained condition.
- Identify the factual disagreement. If it is about framework behavior, configuration or reachability, assign a check instead of debating.
- If the disagreement is about risk appetite, escalate to the owner who can accept the risk.
- Record the resolved rank and the dissenting assumption in the model.

Do not use CVSS to settle a design argument. A vector is a communication aid; it does not encode the value of the asset or the credibility of the actor.

## Unsafe evidence handling

Models are often shared more widely than incident reports. Treat them as semi-public.

| Data | Do not include | Use instead |
|---|---|---|
| Customer data | Names, emails, account numbers, document text. | Data class, approximate volume, representative field names. |
| Credentials | Passwords, API keys, session tokens, private keys, connection strings. | Credential type, storage location, rotation owner. |
| Production topology | Internal hostnames, IP addresses, account IDs, bucket names. | Logical component names and trust zones. |
| Exploit detail | Working payloads against a live system. | Precondition and impact, with the test deferred to an authorized engagement. |
| Third-party secrets | Provider tokens, webhook signing secrets. | Provider role and verification mechanism. |

If a real secret enters the artifact: stop editing, remove it from the shared copy and history where possible, notify the owner, rotate the credential, and record only the location and type. Deleting the line is not remediation if the value was already synced or cached.

## Reporting a blocked model

When the model cannot be completed, say so explicitly:

- What could not be inspected: the service, environment, configuration or owner.
- Why: missing access, no diagram, undocumented admin script, conflicting sources.
- What risk remains unknown and which decision depends on it.
- What access or decision would unblock the work.
- What smaller model was completed in the meantime.

An honest partial model with named gaps is more useful than a complete-looking model built on guesses.

## Sources

- Threat Modeling Manifesto, https://www.threatmodelingmanifesto.org/ — values and anti-patterns; accessed 2026-12-07.
- OWASP, *Threat Modeling Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, published 2025-05-30 — accessed 2026-12-07.
- NIST, *SP 800-30 Rev. 1*, September 2012 — risk communication and assessment; accessed 2026-12-07.
- NIST, *SP 800-154 (Initial Public Draft)* — draft status as of 2026-12-07; confirm before citing as final.
