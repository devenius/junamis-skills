---
name: software-architecture-architecture-decisions
description: "Use when an architectural or technology decision must be recorded, reviewed, superseded or checked against existing records: choosing between alternatives, documenting consequences, maintaining an ADR log, or resolving a request that conflicts with an accepted decision. Covers the lifecycle from proposed to accepted, rejected, deprecated or superseded, and enforces immutable history, accountable approval and explicit review triggers."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-architecture
  category: foundation
  kind: capability
---

# Architecture decisions

## Purpose and activation

Make significant decisions durable, reviewable and safe to change. A decision record explains why a structure exists, which alternatives were rejected, what the choice makes harder, and when it should be revisited. The record is not a design document and not a meeting note.

Activate when:

- a user states a binding decision: "we are using X", "never do Y here", "we are going with Z";
- a choice constrains structure, interfaces, data ownership, deployment, a quality attribute or cost, and is expensive to reverse;
- a request may contradict an accepted record and work must not silently override it;
- an existing decision needs review, deprecation or replacement;
- an ADR log needs structure, an index or a missing rationale;
- a design review produces a decision that must be findable later.

Do not activate for a reversible local implementation choice, an unresolved question, or a suggestion nobody has accepted.

## When not to use

- Reversible code-level choices (naming, a helper, a local pattern): use `software-engineering`.
- Open questions, options still being explored, or a proposal without an accountable owner: keep it in the design discussion; record only when a decision exists or is explicitly `Proposed` for review.
- Requirements, acceptance criteria or scope: use `project-discovery`.
- A full design document, API reference or runbook: use `technical-documentation`.
- Threat modeling or security control design: use `security`; the ADR may link to the result.
- Incident response or rollback execution: use `reliability-incident-response`.
- Legal, contractual or HR decisions: use the owning process; this skill records only the architectural consequence.

## Project discovery

Find the existing convention before creating a new one.

| Area | Evidence to collect |
|---|---|
| Location | Existing log: `docs/decisions/`, `docs/adr/`, `adr/`, `architecture/decisions/`, or a linked wiki. Search for "ADR", "decision record" and supersession links. |
| Identifier | Numbering width, prefix, directory or database convention, and the highest existing ID. |
| Template | Required headings, frontmatter, status vocabulary and date format already in use. |
| Authority | Who can move a record to `Accepted`; who must be consulted; whether a review forum or architecture owner exists. |
| Lifecycle | Existing states, supersession wording, deprecation practice, and whether rejected records are kept. |
| Context | The architecture, constraints and prior decisions the new record must be consistent with. |
| Governance | Retention, confidentiality, regulated data, public versus restricted records, and review cadence. |
| Links | Design docs, tickets, incidents, benchmarks and code paths that the record should reference. |

If no log exists, use `docs/decisions/` with `NNNN-slug.md` as the default and state the assumption. Create the directory only when writing the record is in scope. Do not introduce a second log alongside an existing one.

## Workflow

1. **Classify significance.** Record only choices that are architectural by the test in `references/adr-lifecycle.md`. Split unrelated choices; one record holds one decision.
2. **Locate and read the existing records.** Search for a conflicting or related decision, including superseded ones. A superseded record still explains history.
3. **Check for conflict before acting.** If the request contradicts an accepted record, stop. State the record ID, the conflict and the options: follow the record, narrow an exception, or supersede it. Do not proceed silently.
4. **Establish authority and status.** The accountable owner accepts. An agent may draft `Proposed`; it must not mark its own proposal `Accepted`. A user's stated decision may be recorded as accepted only when that user is the decision owner for this scope.
5. **Frame the problem.** Context, forces, constraints and the consequence of not deciding. Keep it short enough to read.
6. **List real alternatives.** At least two viable options, including the status quo or "do nothing" where meaningful. Give the reason each was rejected.
7. **State the decision and consequences.** Decision in one or two sentences. Consequences must include what becomes harder, what is ruled out, new risks and follow-up work.
8. **Write and number the record.** Use the project's template and next free ID. If the project has none, use the template in `references/adr-template.md`.
9. **Review before acceptance.** Check evidence, alternatives, negative consequences, affected owners and the review trigger using `references/decision-review.md`.
10. **Transition and communicate.** Set status through the allowed lifecycle, link both directions on supersession, update the index, and report the file path with a one-line decision.
11. **Revisit on a trigger.** Review when a stated threshold, date, failed fitness function, incident or organizational change occurs. Supersede rather than rewrite.

### Conflict handling

When a new request conflicts with an accepted record:

1. Quote the record ID and the specific clause.
2. Explain the concrete risk of overriding it.
3. Offer: follow the record, record a time-bounded exception with the owner's approval, or write a superseding record with new evidence.
4. Wait for the owner's choice. Do not edit the old record to fit the request.

A conflict is not a style disagreement. If the request is merely different and does not contradict an accepted decision, proceed and mention the related record.

## Correctness, security and operations

### Correctness

- One decision per record. Three decisions in one message become three records.
- An accepted record's body is immutable. Change status and add `Superseded by`; write a new record for a new decision. History is the point.
- IDs are unique and never reused. The next ID is the highest existing ID plus one, preserving the project's width.
- Status must match reality: `Proposed` is not `Accepted`, and `Superseded` names its successor. Both records link to each other.
- Consequences include negative and neutral effects. A record with only benefits is advocacy, not a decision.
- Link the evidence: benchmark, spike, incident, contract or measurement. Label assumptions and projections.

### Security

- Never put credentials, tokens, private keys, customer data or exploitable vulnerability details in a decision record.
- Security-sensitive decisions may need restricted distribution with a shareable summary. Follow the project's classification; do not create a public record that leaks an unremediated weakness.
- Name the security review or threat model that informed the decision, and its date. An unperformed review is an open risk, not an approval.
- Access to the log follows the sensitivity of its contents; do not widen access to make linking easier.

### Operations

- Every accepted record names an owner and a review trigger: date, load or cost threshold, failed check, version end-of-life, incident or organizational change.
- Keep an index or generated listing so records remain discoverable. Update it when status changes.
- Retention is deliberate: keep rejected and superseded records unless policy requires otherwise. Deleting history makes the same debate recur.
- A decision record does not authorize deployment or a destructive change. Operational approvals remain separate.

Performance is not a separate concern here; performance decisions are recorded with their measured evidence and target, not asserted.

## Failure modes and recovery

- **ADR theater.** Writing a record after the fact to justify a choice already made. Mark the timing honestly; include the alternatives that were actually considered.
- **Single-option record.** No real alternative, so the rationale cannot be tested. Add the status quo and the strongest rejected option.
- **Sales-pitch consequences.** Only benefits listed. Add costs, risks, affected teams and what the decision rules out.
- **Status inflation.** An agent or author marks a proposal accepted without authority. Reset to `Proposed` and name the missing approver.
- **Rewriting history.** Editing an accepted body to match new work. Restore the original and supersede it.
- **Mega-ADR.** Several decisions or an entire design document in one file. Split by decision; link the design.
- **Duplicate or reused IDs.** Colliding filenames or overwritten records. Detect the highest ID first; never reuse a retired number.
- **Stale accepted decisions.** The context changed but the record still binds work. Add a review trigger or supersede with current evidence.
- **Secret leakage.** Credentials or vulnerability detail in the record. Remove and rotate the secret; do not rely on deleting the file.
- **Silent override.** A request contradicts a record and the work proceeds. Stop, surface the conflict and require an owner decision.
- **Orphan record.** No owner, no links, no review trigger. Add them or mark it deprecated.

Recovery: when the record cannot be completed, leave it `Proposed`, state exactly what is missing, and do not present it as binding. When authority is unclear, ask the owner rather than inferring it from seniority or urgency. When the record contains sensitive material, stop and escalate to the security owner.

## Verification and completion criteria

A completed record satisfies all of these:

- the file is at the project's convention path, or the default was stated;
- the ID is unique and follows the existing width and numbering;
- the template fields are present: status, date, context, drivers, options, decision, consequences, owner or deciders, and review trigger;
- at least two viable options appear, including the status quo where meaningful;
- consequences include negative effects and affected owners;
- the status matches the authority that approved it, and the date is real;
- supersession links exist in both records and the old status is updated without rewriting its body;
- the index or listing is updated;
- links to evidence and related records resolve;
- no secret or restricted detail is exposed;
- no check is reported as passed unless it was actually run.

Verification methods: re-read the record against `references/decision-review.md`, search the log for the ID and title to prove uniqueness, follow every link, compare status with the approval message, and run the repository's link or docs check when one exists. Report the path and the one-line decision.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

Load on demand; none is mandatory.

- `software-architecture`: frame the choice, compare styles and establish the drivers the record must cite. Load it when the decision itself is still open.
- `project-discovery`: establish versions, constraints, conventions and evidence before recording.
- `technical-documentation`: maintain documentation structure, indexes and provenance around the decision log.
- `software-engineering`: confirm that a proposed change is safe to implement after the decision.
- `security`: obtain the threat model or control review that a security-relevant decision depends on.

## External recommendations

None. The lifecycle, template and review checklist here are complete for first-party use. A general documentation or engineering skill may help with prose or implementation, but it is not required and must not override the record's authority, status or immutability rules.

## Sources

- Michael Nygard, "Documenting Architecture Decisions" (2011), the original ADR format and rationale.
- Jeff Tyree and Art Akerman, "Architecture Decisions: Demystifying Architecture", *IEEE Software* 22(2), 2005, for decision forces and consequences.
- ISO/IEC/IEEE 42010:2022, *Software, systems and enterprise — Architecture description*, for architecture rationale and stakeholders.
- MADR (Markdown Any Decision Records) template, adr.github.io/madr (accessed 2026-12-07).
- ADR community resources, adr.github.io (accessed 2026-12-07), for supersession and tooling conventions.
- Sources checked 2026-12-07; project conventions take precedence over any template detail.

## Reference map

- [ADR lifecycle and storage](references/adr-lifecycle.md): load when creating the log, changing status, superseding, or deciding what counts as architectural.
- [Decision review checklist](references/decision-review.md): load before accepting, reviewing or challenging a record.
- [ADR template](references/adr-template.md): load when the project has no template or when a minimal, complete record is needed.
