# ADR template

## When to load this reference

Load when the project has no decision-record template, or when a minimal but complete record is needed. Follow the project's existing template first; this one is a fallback, not a standard to impose.

## Minimal record

```markdown
# 0001. Use a modular monolith for the initial product

- Status: Proposed
- Date: 2026-01-15
- Deciders: <accountable owner>
- Consulted: <teams or specialists>
- Supersedes: none
- Superseded by: none
- Review trigger: first paying tenant, or 10x projected request rate

## Context and problem

What forces led to this decision? State the constraints, the affected users,
the current structure and the consequence of not deciding. Two to five short
paragraphs are usually enough.

## Decision drivers

- <ranked driver or must-have requirement>
- <quality attribute scenario with a measure>
- <constraint: team, budget, platform, compliance>

## Considered options

1. **<Option A>** — summary.
2. **<Option B>** — summary.
3. **<Option C>** — summary, including status quo when viable.

## Decision

<One or two sentences. Name what is chosen, for which scope.>

## Consequences

### Positive

- <what becomes easier>

### Negative

- <what becomes harder, slower or more expensive; what is ruled out>

### Neutral

- <changes that are neither a benefit nor a cost>

## Risks and assumptions

- <risk, likelihood and impact; assumption and how it will be tested>

## Follow-up

- <migration step, owner, date>
- <fitness function or check that detects drift>

## Links

- <design doc, benchmark, incident, ticket, related decision>
```

## Frontmatter variant

Some projects use YAML frontmatter instead of the bullet block. Keep the same information; do not omit the status, date and links.

```markdown
---
id: 0001
status: Proposed
date: 2026-01-15
deciders:
  - <owner>
supersedes: null
superseded_by: null
review_trigger: first paying tenant
---

# 0001. <Title>
```

## Field guidance

| Field | Rule |
|---|---|
| Title | Imperative and specific: "Use X for Y", not "Database discussion". |
| ID | Four digits by default; never reuse or renumber. |
| Status | One of the project's states; `Proposed` until an accountable owner accepts. |
| Date | The date the record was written or decided, in ISO `YYYY-MM-DD`. State which if the project distinguishes them. |
| Deciders | The accountable owner, not everyone in the room. |
| Consulted / Informed | Optional; use only when the project's convention needs it. |
| Context | Forces and constraints, not a sales pitch. |
| Drivers | Ranked, traceable to a requirement or measurement. |
| Options | At least two viable options, including status quo where meaningful. |
| Decision | What is chosen and the scope; one or two sentences. |
| Consequences | Positive, negative and neutral; include operational and migration cost. |
| Risks | Explicit assumptions and what would falsify them. |
| Follow-up | Owner and date for migration, documentation and checks. |
| Review trigger | A date, threshold, failed check, incident or organizational change. |
| Links | Evidence, related decisions, design docs and code paths. |

## Naming and storage

- File: `docs/decisions/NNNN-kebab-case-title.md` unless the project uses another convention.
- One decision per file.
- Keep an index that lists ID, title, status, date and owner.
- Store rejected and superseded records; do not delete history.

## Worked example, abbreviated

The following is illustrative, not a record of a real project:

```markdown
# 0007. Keep checkout in the monolith for the first release

- Status: Accepted
- Date: 2026-02-03
- Deciders: Payments lead
- Review trigger: checkout p95 above 600 ms at peak, or a second team owning checkout

## Context and problem

Checkout shares inventory, order and payment state with the rest of the
application. The team is four engineers and the domain is still changing
weekly. A separate service would add a network boundary and a distributed
transaction before the invariant is stable.

## Decision drivers

- Checkout must remain atomic across order and inventory writes.
- One team must be able to deploy and debug the flow.
- Time to first release is six weeks.

## Considered options

1. Keep checkout in the monolith behind a module boundary — chosen.
2. Extract a checkout service now — rejected: adds distributed consistency
   before the domain is stable.
3. Use a third-party checkout — rejected: pricing and data residency do not fit.

## Decision

Keep checkout as a module inside the monolith, with an explicit interface and
no imports from checkout internals by other modules.

## Consequences

### Positive

- One deployable and one transaction for order and inventory.
- Faster first release with the current team.

### Negative

- Checkout scales with the whole application.
- A future extraction will require untangling shared tables.

### Neutral

- Checkout gets its own module owner and dependency rule.

## Risks and assumptions

- Assumption: peak traffic stays under 50 requests per second for the first
  year. Test with a load test before the second tenant.

## Follow-up

- Add a dependency rule that blocks cross-module imports.
- Revisit when the review trigger is met.

## Links

- Design note for the order flow
- Load-test baseline from 2026-01-28
```

## Anti-patterns

- A template with no status or date, so records cannot be ordered.
- A "Decision" section that describes a design rather than a choice.
- Consequences that list only benefits.
- An owner field filled with a team name and no accountable person.
- A review trigger of "never" or a date already in the past.
- Copying the template's example text into a real record.

## Sources

- Nygard, "Documenting Architecture Decisions", 2011.
- MADR template, adr.github.io/madr, accessed 2026-12-07.
- Tyree and Akerman, "Architecture Decisions: Demystifying Architecture", *IEEE Software*, 2005.
