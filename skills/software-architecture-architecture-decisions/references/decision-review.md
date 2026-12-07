# Decision review checklist

## When to load this reference

Load before accepting a record, challenging a proposal, or reviewing an existing decision log for quality. Use it as a review aid, not as a score to rubber-stamp.

## 1. Problem and context

- Is the problem stated in terms of forces and constraints, not the preferred solution?
- Is the scope clear, including what is out of scope?
- Is the consequence of not deciding stated?
- Are the affected users, teams, systems and data named?
- Is the timing honest? Was the record written before, during or after the choice?

Red flags: a solution in search of a problem; context that only supports the chosen option; a scope so broad that no alternative could satisfy it.

## 2. Drivers and evidence

- Are the decision drivers ranked or at least separated into must, should and preference?
- Does each driver trace to a requirement, quality attribute scenario, constraint or measured problem?
- Is the evidence real and cited: benchmark, load test, spike, incident, contract, cost estimate?
- Are projections labeled as projections, with their assumptions?
- Is a version-dependent or provider-specific claim checked against the target version?

Red flags: "industry best practice" as the only reason; unmeasured scale claims; a vendor benchmark used as if it were the project's workload.

## 3. Alternatives

- Are there at least two viable options?
- Is the status quo or "do nothing" included where it is genuinely viable?
- Is the strongest rejected option represented fairly, not as a straw man?
- Does each rejection name the driver it fails and the condition under which it would win?
- Was a reversible experiment considered before a large commitment?

Red flags: one option; alternatives that differ only in naming; rejection by preference without a driver.

## 4. Decision

- Is the decision stated in one or two sentences?
- Does it say what is chosen, for which scope, and what is explicitly not chosen?
- Is the accountable owner named?
- Is the status supported by an actual approval, not inferred from urgency or seniority?
- Does the decision avoid hiding an unresolved question inside an assertion?

Red flags: "we will evaluate later" inside an accepted decision; a decision that cannot be implemented because no owner accepted it; status inflation.

## 5. Consequences

- Are positive, negative and neutral consequences listed?
- What becomes harder, slower or more expensive?
- What is ruled out or made irreversible?
- Which teams must change their work?
- What new failure modes, security exposure or operational burden appear?
- Are follow-up actions, migrations and documentation named with owners?
- Are assumptions and open risks explicit?

Red flags: only benefits; no operational cost; no migration cost; "no negative consequences" for a structural change.

## 6. Lifecycle and links

- Is the ID unique and in the project's numbering sequence?
- Is the status one of the project's defined states?
- If superseding, does the new record link the old one and did the old record's status change without rewriting its body?
- Is there a review trigger and an owner for the review?
- Does the index list the record with the correct status?
- Do links to evidence, design docs, tickets and related decisions resolve?
- Does the record contain any secret, personal data or exploitable detail?

## 7. Review questions for the owner

Use these to expose disagreement without turning the review into a debate about taste:

1. Which driver would have to change for this decision to be wrong?
2. What is the cheapest experiment that could falsify the main assumption?
3. What will we observe that tells us the decision is failing?
4. Who is on call for the new component or boundary?
5. What is the rollback or containment path, and has it been rehearsed?
6. Which accepted record does this replace or constrain?
7. If we are wrong in six months, what will we wish we had written down now?

A review is complete when the record answers these or explicitly records them as open with an owner.

## 8. Verdicts

Use one of:

- **Accept**: complete and supported; the owner may move it to `Accepted`.
- **Accept with conditions**: list the conditions, owner and deadline; keep `Proposed` until they are met if they are material.
- **Revise**: name the missing section and the evidence required.
- **Reject**: record why, and keep the record as `Rejected` if the proposal is worth remembering.
- **Supersede**: the decision is no longer valid; write the successor and link both ways.

Do not use a numeric score to replace the verdict. If a score is required by the organization, keep the reasoning visible and do not let the number hide a failed must-have.

## Sources

- Tyree and Akerman, "Architecture Decisions: Demystifying Architecture", *IEEE Software*, 2005.
- Nygard, "Documenting Architecture Decisions", 2011.
- Bass, Clements and Kazman, *Software Architecture in Practice*, 4th ed., 2021, for quality-attribute-driven review.
- ISO/IEC/IEEE 42010:2022, architecture rationale and stakeholder concerns.
- MADR template review guidance, adr.github.io/madr, accessed 2026-12-07.
