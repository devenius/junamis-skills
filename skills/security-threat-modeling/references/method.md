# Threat modeling method

## When to load this reference

Load this reference when you are running the modeling session itself: framing the decision, drawing the data flow, choosing elicitation prompts, ranking the output or facilitating the review. Load [trust boundaries](boundaries.md) when the hard part is deciding where trust changes, and [failure modes](failure-modes.md) when the model already exists but may be misleading.

## 1. Scope sheet

Write this before drawing; the discipline is in refusing to skip fields.

| Field | Prompt | Good example |
|---|---|---|
| Decision | What will change because of this model? | "Approve guest sharing, or require per-recipient accounts." |
| Boundary | What is inside the model? | "Share creation, redemption, preview rendering and revocation. Billing and sign-up are out." |
| Actors | Who can act, with what capability? | "Link holder; tenant member; tenant admin; support operator." |
| Assets | What is worth protecting? | "Document content, metadata, share tokens, audit trail." |
| Topology | Where does it run? | "CDN → app → document service → object store; one region." |
| Assumptions | What must stay true for the model to hold? | "The CDN does not cache authenticated previews; tokens are 128-bit random." |
| Invalidators | What forces a re-review? | "Documents become public, a second region is added, previews render HTML." |
| Owner and date | Who maintains this and when is it reviewed? | "Document platform team; at GA and after any data-class change." |

If a field is unknown, record `UNKNOWN — owner to confirm by <date>` rather than inventing an answer.

## 2. Data-flow notation

Use five element types and one crossing marker. Any notation is acceptable if a reviewer can read it without the tool.

| Element | Draw as | Must carry |
|---|---|---|
| External entity | Rectangle outside the system boundary | Identity, capability and whether it is authenticated. |
| Process | Circle or rounded box | Trust level, owner and the authorization decision it makes. |
| Data store | Open-ended cylinder or parallel lines | Data class, retention and read/write principals. |
| Data flow | Arrow | Protocol, direction, authentication and data class. |
| Trust boundary | Dashed line across arrows | What assumption changes and which component enforces the new rule. |

Rules that keep the diagram useful:

1. Draw the production path, including CDN, proxy, queue, worker and object store. A diagram that stops at the application server hides the crossings that fail.
2. Put the trust boundary on the arrow, not around a whole box. One process can sit on both sides of a boundary for different flows.
3. Label the enforcement point. "Authenticated" is not a control unless a named component checks it.
4. Show human and machine paths: admin console, support impersonation, CI deployment, cron export.
5. Keep it under roughly fifteen elements. Split by user journey or deployment zone when it grows.
6. Store the source (Mermaid, Graphviz, a table) next to the model so it can be diffed.

## 3. Trust boundary identification

A boundary exists wherever one of these changes:

- **Identity:** anonymous to authenticated, user to service, service to operator.
- **Tenancy:** one tenant's data to another's, or tenant data to shared infrastructure.
- **Privilege:** read to write, user to admin, application role to database owner.
- **Network:** internet to private network, private network to management plane or cloud metadata.
- **Data class:** public to internal, internal to regulated personal data, ciphertext to plaintext.
- **Process:** synchronous request to queue, retry to replay, deploy to runtime.
- **Ownership:** first party to processor, region to region, environment to environment.

For each boundary, write four lines: who is on each side, what authenticates the sender, what authorizes the action, and what the receiver assumes it does not need to re-check. The last line is where most threats live.

## 4. Elicitation prompts

STRIDE is a prompt set, not a deliverable. Use it to generate candidate abuse cases, then rewrite each candidate in the threat-statement grammar.

| Letter | Prompt | Concrete follow-up |
|---|---|---|
| S | Spoofing | Can a caller claim another identity, tenant, service or webhook sender? What verifies the claim at this hop? |
| T | Tampering | Which fields does the receiver trust that the sender can change: tenant ID, price, role, filename, redirect target? |
| R | Repudiation | If this action is disputed tomorrow, what record ties it to an actor and a request? |
| I | Information disclosure | What appears in errors, logs, previews, URLs, caches, timing or third-party callbacks? |
| D | Denial of service | What input is unbounded: size, depth, regex, fan-out, retries, queue depth, export rows? |
| E | Elevation of privilege | Where does the receiver infer rights from the channel (internal network, queue, admin UI) instead of checking them? |

Additional elicitation moves:

- **Attacker goal tree.** Start from "read another tenant's document", then list paths: guess an ID, steal a token, replay a link, abuse support, compromise a worker, read a backup.
- **Misuse case.** Describe a legitimate feature used for an illegitimate goal: invite flow for account enumeration, export for mass exfiltration, recovery for existence confirmation.

## 5. Ranking rubric

Rank plausibility and impact independently. Do not collapse them into a single score until the rationale is written.

| Impact | Anchor |
|---|---|
| Critical | Platform compromise, mass cross-tenant disclosure, destructive integrity loss, or safety impact. |
| High | Significant disclosure, modification or outage for many users; tenant or privilege escape with a normal account. |
| Medium | Limited disclosure or modification; bypass of one defence layer; impact confined to a role, feature or short window. |
| Low | Small information leak, hygiene gap, or impact only in combination with another flaw. |

| Plausibility | Anchor |
|---|---|
| Almost certain | No prerequisite beyond reaching the surface; a script or ordinary client can do it. |
| Likely | One normal account, common configuration or ordinary user action. |
| Possible | Specific role, race, feature flag, legacy client or chained condition. |
| Unlikely | Requires insider access, a rare deployment, or multiple independent failures. |

Decision rules:

1. A verified preventive control lowers plausibility; it does not lower impact.
2. An assumed or unverified control lowers nothing. Record the claim and the check that would confirm it.
3. Merge rows that share the same actor, asset and path. Split rows that differ in precondition or impact.
4. Drop a row only with a written reason: no credible actor, unreachable path, no meaningful impact, or already accepted under a named decision.
5. Cap the retained list at what the team can own; twelve owned threats beat eighty rows with none. When two ranks are defensible, choose the lower one and state the assumption that would raise it.

## 6. Workshop facilitation

A 90-minute session is enough for one bounded change.

| Time | Activity | Output |
|---|---|---|
| 0–10 min | State the decision, boundary, assumptions and out-of-scope list. | Agreed scope sheet. |
| 10–25 min | Walk the data flow end to end; correct it on the spot. | Diagram that matches the engineers' understanding. |
| 25–55 min | Elicit per boundary with STRIDE and abuse-case prompts. | Candidate rows in threat-statement form. |
| 55–70 min | Rank, merge and drop with reasons. | Short ranked list. |
| 70–85 min | Assign control, evidence method and owner per row. | Actionable mitigations. |
| 85–90 min | Record unknowns, disagreements and the re-review trigger. | Honest residual-risk section. |

Attendees: an engineer who owns the code path, someone who can accept the risk, and an operator for human paths. Security facilitates; it does not invent the architecture.

## 7. Residual risk and maintenance

Record residual risk in a table with these columns: threat ID, remaining exposure, why the control is insufficient, acceptance owner, acceptance date, review date, re-review trigger. "Accepted" without a named owner is not acceptance.

Refresh the model on a new data class, internet exposure, region or processor, a major framework or identity upgrade, an ownership change, a production incident, or a control found not to work. A diagram that no longer matches deployment is a finding; date the drift.

## Sources

- OWASP, *Threat Modeling Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html — accessed 2026-12-07.
- Threat Modeling Manifesto, https://www.threatmodelingmanifesto.org/ — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, published 2025-05-30 — accessed 2026-12-07.
- NIST, *SP 800-30 Rev. 1*, September 2012 — risk framing and assessment vocabulary; accessed 2026-12-07.
