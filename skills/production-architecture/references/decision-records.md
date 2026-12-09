# Decision records

Use this reference when you write or review an architecture decision record (ADR). The record is how a future operator learns why the system looks the way it does.

## 1. When to write one

Write an ADR when a decision is:

- **architecturally significant:** it changes topology, trust boundaries, data ownership, availability or cost in a lasting way;
- **hard to reverse:** migrations, data formats, network exposure, provider commitments;
- **contested:** reasonable people disagreed, so the rejected reasons matter;
- **repeated:** the same question will come back, and the answer should not be rediscovered each time.

Do not write one for a routine configuration tweak. Do write one before the change, and update it after.

## 2. Template

```markdown
# ADR-NNN: <short decision title>

- Status: proposed | accepted | rejected | superseded by ADR-MMM | deprecated
- Date: YYYY-MM-DD
- Deciders: <roles, not only names>
- Related: <skills, systems, tickets>

## Context

The requirement and constraints: outcome, load, failure tolerance, budget,
compliance, team and skills. What is true today, with evidence labels.

## Decision

What we will do, in one or two sentences, in the active voice.

## Alternatives considered

For each: description, why it was plausible, and why it lost.

## Consequences

- Positive: what improves.
- Negative: what becomes harder, slower or more expensive.
- Risks: what may fail and how it will be detected.

## Non-use cases

Where this decision is wrong and what should be used instead.

## Redesign trigger

The observable condition that reopens this decision.

## Follow-up

Actions with an owner and a date.
```

## 3. Qualities of a good record

- **One decision per record.** A record that decides three things cannot be superseded cleanly.
- **Context is factual.** State what exists and what is required; keep preferences out of it.
- **Alternatives are real.** At least three options, including "keep the current shape" or "do nothing". A straw-man alternative is worse than none.
- **Consequences include the bad ones.** A record with only benefits is advocacy, not a decision.
- **Non-use cases are explicit.** They prevent the pattern from spreading to where it fails.
- **The trigger is observable.** "When load grows" is not a trigger; "when p95 latency exceeds the budget at 70% CPU" is.
- **It is dated and owned.** An anonymous, undated record cannot be trusted.

## 4. Lifecycle

| Status | Meaning | What to do |
|---|---|---|
| proposed | Under discussion. | Do not treat it as decided. |
| accepted | In force. | Implement and reference it. |
| rejected | Considered and declined. | Keep it; the reason prevents repetition. |
| superseded | Replaced by a newer record. | Link both directions; do not delete. |
| deprecated | No longer relevant. | Keep for history. |

Never rewrite an accepted record to hide a reversal. Write a new one and mark the old as superseded. History is the point.

## 5. Review checklist

- Does the context state the requirement before the solution?
- Is the decision one sentence and unambiguous?
- Are there at least three real alternatives, with the current shape included?
- Are trust boundaries, data ownership and credentials addressed when they change?
- Are negative consequences and risks written down?
- Are non-use cases and a measurable redesign trigger present?
- Is there a rollback or supersession path?
- Does the record match the system that was actually built? If not, mark the drift.

## 6. Common mistakes

- **Solution-first record:** context written to justify a decision already made.
- **Missing alternatives:** "we chose X" with no comparison.
- **No trigger:** the record never gets revisited, even when its assumptions fail.
- **Laundry list:** many small decisions in one record.
- **Orphaned record:** stored where the team does not look, with no link from the system.
- **Stale record:** the system moved and the record was not superseded, so it now misleads.

A decision record is successful when someone who was not in the room can reconstruct the choice and know when to revisit it.
