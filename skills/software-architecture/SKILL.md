---
name: software-architecture
description: "Use when choosing or reviewing a system's architecture: framing quality attributes and constraints, comparing styles such as modular monolith and microservices, defining module or service boundaries, or judging whether a proposed design is maintainable. Acts as the entry point to the software-architecture family, selects the smallest relevant capability, and keeps shared rules on tradeoffs, boundaries and fitness functions consistent."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-architecture
  category: foundation
  kind: domain
---

# Software architecture

## Purpose and activation

Produce a defensible architecture decision tied to requirements, constraints and evidence. Architecture here means the structures that are expensive to change: deployment units, module and service boundaries, data ownership, interfaces, and the quality attributes those structures enable or prevent.

This family is an entry point, not a list to load wholesale. It frames the problem, selects the narrowest capability, and keeps cross-cutting rules consistent.

Activate when:

- the architecture or deployment style is still open;
- a request spans boundaries, data ownership, scaling, reliability and team ownership at once;
- an existing system needs a structural review before a feature, launch or acquisition;
- a proposed design must be challenged against measurable quality attributes;
- a task names architecture but not a specific capability.

Deactivate once the task resolves to one narrow concern and load that capability directly.

## When not to use

- A bounded code change or bug fix: use `software-engineering`.
- Restructuring code inside an accepted design: use `software-engineering-refactoring`.
- Stack, version or repository discovery only: use `project-discovery`.
- Recording, reviewing or superseding a single decision: use `software-architecture-architecture-decisions`.
- Database engine, schema, transaction or query design: use `database` and its capabilities.
- Threat modeling, authorization design or secret handling: use `security`.
- Deployment pipeline mechanics, environments or release verification: use `devops-deployment`.
- A live outage or recovery: use `reliability-incident-response` first.
- Capacity tuning with a known bottleneck and a measurable baseline: use `software-architecture-scalability` (planned) when available; otherwise apply the measurement rules in `references/quality-attributes.md`.

## Project discovery

Establish these before recommending a structure. Record unknowns as unknowns.

| Area | Evidence to collect |
|---|---|
| Problem and horizon | The outcome, affected users, expected lifetime, and what "success" measures. |
| Current structure | Repository and module map, deployment units, entry points, interfaces, data stores, ownership of each data set, and the dependency graph. |
| Scale | Measured traffic and data volume, peak-to-average ratio, growth rate and source of the forecast. Never accept an unlabeled projection. |
| Quality attributes | Targets for latency, availability, durability, consistency, security, privacy, cost and operability. Prefer a scenario with a number over an adjective. |
| Team and ownership | Team size and skills, service ownership, on-call model, release cadence, and which boundaries already exist in the organization. |
| Platform constraints | Language and runtime versions, cloud or on-prem, permitted managed services, network limits, data residency, compliance, and vendor lock-in tolerance. |
| Change budget | Deadline, migration tolerance, freeze windows, acceptable downtime, and whether a reversible step is available. |
| Governance | Existing decision records, review forum, accountable owner, and acceptance process. |
| Acceptance | The test, scenario or measurement that will show the architecture meets its drivers. |

Also read the project's own conventions: naming, module layout, API style, error and data contracts. Existing conventions win unless they create a named risk.

## Workflow

1. **State the decision.** One sentence: the structure to choose or change, its scope, and the acceptance test.
2. **Separate drivers from preferences.** List functional requirements, quality attributes, constraints and assumptions. A technology preference is not a driver until it is tied to one.
3. **Baseline the current system.** Describe how it is actually built and operated, including workarounds. Mark what is observed and what is inferred.
4. **Write measurable scenarios.** Use the source–stimulus–artifact–environment–response–measure form. Rank the three to five attributes that matter; everything cannot be first.
5. **Generate options.** Include evolve-current and do-nothing alongside at least one alternative style. A single-option decision is not a decision.
6. **Select the smallest structure that satisfies the drivers.** Prefer fewer deployable units and fewer consistency boundaries when the team and load do not justify more.
7. **Evaluate tradeoffs.** Compare operational cost, failure modes, consistency, delivery speed, reversibility and team fit. Use the comparison in `references/architecture-selection.md`; do not reduce the choice to a numeric score with invented weights.
8. **Choose reversible steps.** Prototype or spike the riskiest assumption before a large commitment. Sequence migration with a rollback or containment path.
9. **Record and verify.** Write the decision and its consequences through `software-architecture-architecture-decisions`; define fitness functions and the evidence required to keep or reverse the choice.

### Capability selection

| Capability | Select when | Do not select when |
|---|---|---|
| `software-architecture-system-design` (planned) | Shaping a new system or major subsystem: boundaries, interfaces, data flow, quality attributes and diagrams. | The style is settled and only one module's internals change. |
| `software-architecture-modular-monolith` (planned) | One deployable is viable but module boundaries, dependency direction and domain ownership must be enforced. | Independent deployment, isolated scaling or separate failure domains are proven requirements. |
| `software-architecture-microservices` (planned) | Independent deployment, team autonomy, differing scaling or release cadence, and failure isolation justify distributed cost. | The domain, team or operations capability is unproven; a modular monolith is the safer starting point. |
| `software-architecture-domain-modeling` (planned) | Complex business rules, inconsistent terminology, invariants or bounded contexts dominate the problem. | The work is predominantly infrastructure, UI or CRUD with little domain logic. |
| `software-architecture-architecture-decisions` | Any costly-to-reverse choice needs alternatives, consequences, an ADR and a review path. | The choice is local, cheap to reverse and already covered by an accepted record. |
| `software-architecture-scalability` (planned) | Load, concurrency, data growth or cost requires a capacity model and measured scaling strategy. | No baseline exists; measure first, then return. |

Capability readiness can differ. Load a child only when it is present in the library; otherwise apply its selection criteria here and keep the work in this family. Never claim a capability was applied when it is not available.

Do not load a capability because it is related. A boundary review does not automatically require microservices, and a scalability question does not require domain modeling.

## Correctness, security and operations

These rules apply across the family. A capability may add detail but must not contradict them.

### Correctness

- A boundary is real only when it constrains change: explicit contracts, one owner per data set, and a dependency direction that can be checked.
- Name the consistency model for each operation. Cross-service transactions are a design cost, not a default.
- Define failure semantics: timeout, retry, idempotency, duplicate delivery and partial failure. A diagram that omits them is incomplete.
- Keep interface contracts versioned and backward compatible across the deployment window.

### Security

- Draw trust boundaries and data flows before choosing components. New network hops and new stores change the attack surface and the blast radius.
- Classify data and place authentication and authorization at the boundary that owns the resource; do not rely on a gateway alone.
- Apply least privilege to service identities, queues, buckets and databases.
- Defer detailed threat modeling to `security`, but do not approve a structure that makes a required control impossible.

### Performance

- Architecture sets the ceiling; implementation sets the current number. State which one the evidence measures.
- Use a capacity model with measured inputs: request rate, payload, data volume, fan-out and concurrency.
- Distributed calls multiply latency and failure probability. Count the hops before adopting a style for performance.
- Every performance claim needs a baseline and a target. "It will scale" is not evidence.

### Operations

- A deployment unit is an operational promise: on-call, dashboards, logs, alerts, backups, upgrades and rollback. Do not create one the team cannot operate.
- Prefer the fewest runtime components that meet the drivers; each adds cost and a failure mode.
- Plan observability and data migration with the architecture, not after it.
- Version-dependent advice: managed-service limits, runtime capabilities and framework defaults change. Verify against the target version and provider quota before relying on them.

## Failure modes and recovery

- **Resume-driven architecture.** Choosing a style because it is fashionable or familiar. Return to the ranked drivers and name the requirement it serves.
- **Distributed monolith.** Services deploy separately but share a database, release train or synchronous chain. Either restore the monolith boundary or complete the decomposition.
- **Premature decomposition.** Splitting an unproven domain multiplies coordination cost. Start with a modular monolith unless independent deployment is a proven need.
- **Big-bang rewrite.** Replacing a working system in one step with no parallel run. Use seams, incremental migration and a rollback path.
- **Diagram without ownership.** Boxes and arrows with no team, data owner, contract or failure behavior. Add ownership, interfaces and operational evidence.
- **Ignoring team topology.** A boundary no team can own becomes a coordination tax. Align boundaries with ownership or change ownership deliberately.
- **Designing for imaginary scale.** Optimizing for traffic that has no measured source. Label projections and defer the investment until a trigger is met.
- **Decision drift.** The architecture changes without a record, so the documented and real systems diverge. Record significant changes and supersede rather than rewrite.
- **Analysis paralysis.** Endless comparison with no decision. Timebox the evaluation, choose the reversible step and state the trigger for revisiting.

Recovery: when a driver is unverified, label the recommendation conditional and name the check that would settle it. When drivers conflict, surface the conflict and the owner who must choose. When the system is mid-incident, stabilize first and defer structural work.

## Verification and completion criteria

The family task is complete when:

- the decision, scope and acceptance test are stated in one place;
- the current structure and constraints are described with evidence, not assumptions;
- at least two viable options, including evolve-current, were compared against ranked drivers;
- the selected capability set and the rejected capabilities are justified;
- quality attribute scenarios have measures, and each proposed structure has a fitness function or review check;
- failure, security and operational consequences are written, including the rollback or containment path;
- the decision is recorded with an accountable owner and a review trigger;
- no check is reported as passed unless it was actually run.

Methods, as applicable: dependency-graph inspection, module-boundary lint or test, build and deploy rehearsal, load test against a production-like workload, failure injection, restore or failover test, cost estimate from measured usage, and a structured architecture review. Report the exact command or method and the observed result, or state that it was not run.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

Load on demand; none is mandatory.

- The six children above: select by the capability table, not by loading all of them.
- `project-discovery`: establish the real stack, versions, conventions and constraints before designing.
- `technical-documentation`: turn the design, decisions and operating model into durable documents.
- `security`: threat modeling, authorization and data protection when trust boundaries change.
- `software-engineering`: implementation workflow and safe change practice once the structure is accepted.
- `software-engineering-refactoring`: incremental code movement inside an accepted architecture.
- `database`: data ownership, consistency and engine decisions that constrain service boundaries.
- `devops-deployment`: deployment topology, environments and release verification for the chosen units.
- `reliability`: SLOs, failure isolation and recovery once the architecture is operated.

## External recommendations

- `pocock-requirements` (selectors `grill-me`, `grill-with-docs`): conditionally useful when requirements are vague, contradictory or need stress-testing before a structural choice. It complements, and does not replace, the discovery table and driver ranking here. First-party fallback: `project-discovery` plus this skill's discovery and scenario work.
- `jsm-engineering` (selectors including `architect`, `scope`, `check`): conditionally useful for a second general engineering pass or an implementation-oriented review. It is not architecture authority and must not override project constraints or the decision record. First-party fallback: this family plus `software-engineering`.

These are recommendations, not permissions or install instructions. Evaluate applicability and license before use, and keep the first-party workflow as the baseline.

## Sources

- ISO/IEC/IEEE 42010:2022, *Software, systems and enterprise — Architecture description* (edition 2022).
- Len Bass, Paul Clements and Rick Kazman, *Software Architecture in Practice*, 4th edition, Addison-Wesley, 2021.
- Mark Richards and Neal Ford, *Fundamentals of Software Architecture*, O'Reilly, 2020.
- Neal Ford, Mark Richards, Pramod Sadalage and Zhamak Dehghani, *Software Architecture: The Hard Parts*, O'Reilly, 2021.
- Sam Newman, *Building Microservices*, 2nd edition, O'Reilly, 2021.
- Martin Fowler, "MonolithFirst" (2015) and "MicroservicePremium" (2015), martinfowler.com.
- Eric Evans, *Domain-Driven Design*, Addison-Wesley, 2003.
- Matthew Skelton and Manuel Pais, *Team Topologies*, IT Revolution, 2019.
- Michael Nygard, "Documenting Architecture Decisions" (2011), for the decision-record link.
- Sources checked 2026-12-07; verify edition-specific guidance against the target stack and organization.

## Reference map

- [Architecture selection and style trade-offs](references/architecture-selection.md): load when comparing styles, defining boundaries, or planning a migration. Includes the comparison matrix and anti-patterns.
- [Quality attributes and fitness functions](references/quality-attributes.md): load when turning goals into measurable scenarios, ranking drivers, or defining checks that keep the architecture honest.
