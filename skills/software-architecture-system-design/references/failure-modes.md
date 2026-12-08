# Failure modes

## When to load this reference

Load when a design effort is stalling, over-engineering, missing failure behaviour, or about to be approved without enough evidence.

## 1. Design failure modes

| Failure | Symptom | Recovery |
|---|---|---|
| Diagram without ownership | Boxes and arrows, no team, data owner or contract | Annotate each element with owner, interface and failure behaviour |
| Mixed abstraction levels | Users, containers and classes in one picture | Split by C4 level and audience |
| Single-option design | No alternative, so the rationale cannot be tested | Add the status quo and the strongest rejected option |
| Architecture astronautics | Elaborate structure for unmeasured requirements | Return to ranked drivers; defer speculative structure |
| Big design up front | Months of documents before feedback | Timebox; spike the riskiest assumption; evolve |
| Distributed monolith | Separate containers sharing a database, release train or sync chain | Restore the boundary or complete the split |
| Ignoring failure domains | No statement of what happens when a dependency dies | Write failure semantics and blast radius per domain |
| Boundary by org chart only | Boundaries follow teams but split the domain | Align deliberately or change ownership |
| Unrecorded decisions | Documents and reality diverge | Supersede ADRs; keep the design set linked |
| Analysis paralysis | Endless comparison, no decision | Choose the reversible step, set a review trigger |
| Borrowed architecture | A style copied from a famous company with different constraints | Tie every choice to a driver and a constraint |
| Missing non-goals | Scope creeps because nothing was excluded | Write non-goals and get them agreed |
| Premature precision | Detailed models before the shape is agreed | Stay at context and container level until stable |

## 2. Unsafe actions

- Approving a design that crosses a trust boundary without a security review.
- Committing to a data ownership or migration plan without a rollback and a backup.
- Putting secrets, customer data or exploitable detail into diagrams or decision records.
- Declaring an architecture "final" without an owner, a review, or evidence for its drivers.
- Making a destructive or production change as part of a design exercise.

Ask for explicit confirmation and the owning approval before any of these.

## 3. Recovery

- **Unverified driver:** label the recommendation conditional and name the check that would settle it.
- **Conflicting drivers:** surface the conflict and the owner who must decide; do not silently pick.
- **Scope disagreement:** return to the one-paragraph problem statement and the non-goals.
- **Stakeholder disagreement:** record the positions and the evidence each needs.
- **Mid-incident:** stabilize first; defer structural work to `reliability-incident-response`.
- **Blocked by missing information:** stop, state exactly what is missing and who can provide it, and do not present the design as complete.

## 4. Before approving

- [ ] Drivers are ranked and measurable.
- [ ] Boundaries have owners and contracts.
- [ ] Failure and security consequences are written.
- [ ] Options included the status quo.
- [ ] Build versus buy is decided with exit plans.
- [ ] Decisions are recorded with review triggers.
- [ ] The open risks have owners.
- [ ] Nothing is claimed as verified that was not.
