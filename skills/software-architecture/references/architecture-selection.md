# Architecture selection and style trade-offs

## When to load this reference

Load when the task is to choose a system structure, compare architecture styles, set module or service boundaries, or plan a migration. It is not needed for a decision already covered by an accepted record with a settled design.

## 1. Frame the decision before comparing styles

Write down:

- **Scope**: the system, subsystem or boundary under decision, and what is explicitly outside it.
- **Drivers**: the functional requirements and the three to five quality attributes that matter most.
- **Constraints**: team size and skills, budget, deadline, platform, compliance, data residency, existing contracts and permitted managed services.
- **Reversibility**: what it would cost to undo the choice, and whether a smaller reversible step is available.
- **Acceptance**: the scenario, measurement or review that will show the choice worked.

Architecture significance test: a choice is architectural when it constrains structure, interfaces, data ownership, deployment, non-functional behavior, or is expensive to reverse. Everything else is implementation.

## 2. Baseline the current system

Describe the system that exists, not the one in the diagram:

- deployment units and who operates them;
- modules or services, their public interfaces and dependency direction;
- data stores and the single writer for each data set;
- synchronous and asynchronous call paths, including retry and timeout behavior;
- release cadence, on-call ownership and known operational pain;
- workarounds and coupling that the team already relies on.

A target architecture that ignores a real workaround usually fails during migration.

## 3. Compare candidate styles

Use the table as a starting point, then verify against the actual drivers. No style is universally better.

| Style | Primary strength | Main cost | Choose when | Avoid when |
|---|---|---|---|---|
| Layered monolith | Simple deployment and debugging; shared transactions | Coupling across layers; one scaling unit | Small team, unclear domain, short horizon, strong transactional needs | Independent deployment or isolated scaling is a proven requirement |
| Modular monolith | Strong in-process boundaries with one deployable | Boundary discipline must be enforced; one runtime failure domain | Domain is still being learned; team wants speed without distributed operations | Modules need separate release cadence, scaling or fault isolation now |
| Service-based architecture | A few coarse services with clear ownership | More operational surface than a monolith; cross-service consistency | Several teams need coarse autonomy, but fine-grained decomposition is unjustified | The split would create chatty synchronous chains |
| Microservices | Independent deployment, scaling and failure isolation per service | Distributed data, latency, observability, versioning and platform cost | Bounded contexts are understood; teams and operations can own services independently | Small team, unproven domain, no platform capability, or shared database |
| Event-driven / streaming | Temporal decoupling, buffering, multiple consumers | Eventual consistency, ordering, duplicate delivery, schema evolution, replay | Workloads are asynchronous, bursty, or many consumers react to the same facts | The caller needs an immediate, strongly consistent answer |
| Serverless / functions | Elastic scaling and low idle cost for spiky or event workloads | Cold starts, execution limits, local testing, vendor coupling, per-call cost | Event handlers, scheduled jobs, low or unpredictable traffic | Long-running work, strict latency, heavy state or portability requirements |
| Pipeline / batch | High throughput with bounded resource use | Latency; scheduling and reprocessing complexity | Periodic transforms, imports, reporting, backfills | Interactive latency is required or data must be fresh immediately |

Two structures can coexist. A modular monolith plus a small number of independently deployed workers is often more honest than either extreme.

## 4. Evaluate without fake precision

For each option, compare:

- **Driver fit**: which ranked quality attributes it satisfies, and which it trades away.
- **Failure behavior**: what fails, how far the failure spreads, and whether recovery is rehearsed.
- **Consistency**: where invariants live, which operations cross a boundary, and what the user sees during partial failure.
- **Delivery cost**: build, migration, dual-running, training and time to first value.
- **Operating cost**: on-call, observability, upgrades, backups, platform services and cloud spend at current and projected load.
- **Team fit**: ownership, cognitive load and whether the organization can staff the boundaries.
- **Reversibility**: cost to undo, option value, and the smallest experiment that reduces uncertainty.

Weighted scoring can organize discussion, but invented weights hide disagreement. Instead, name the attributes that dominate and the condition under which the ranking changes. Record dissenting views.

## 5. Boundary heuristics

Prefer boundaries that already exist in the business and the data:

- a business capability with its own vocabulary and rules;
- a data set with one clear writer and a defined consistency boundary;
- a transaction boundary that must stay atomic;
- a change cadence or compliance boundary that genuinely differs;
- a team that can own the whole lifecycle.

Avoid:

- one service per entity or per database table;
- splitting by technical layer (one service for validation, one for persistence);
- boundaries that require a synchronous call for every user action;
- sharing a database between independently deployed services;
- creating a service before its domain and ownership are understood.

A boundary is verifiable when a dependency rule, contract test or ownership check can fail. If nothing can fail, the boundary is only a naming convention.

## 6. Migration and sequencing

- **Strangle a seam, not the whole system.** Route one capability at a time through the new structure while the old path still works.
- **Branch by abstraction.** Introduce an interface, implement both paths, switch traffic, then remove the old path.
- **Expand and contract data changes.** Write both shapes, backfill, switch reads, then retire the old shape.
- **Parallel run** where correctness matters: compare outputs before cutting over.
- **Define rollback before cutover**: traffic switch, feature flag, data compatibility and the owner who can execute it.
- **Stop the big bang.** A rewrite with no intermediate working state has no safe failure point.

Sequence by risk: prove the hardest boundary, consistency rule or load assumption first. Defer cosmetic decomposition.

## 7. Output of a selection

A complete selection states:

1. the decision and its scope;
2. the ranked drivers and constraints;
3. the current structure and its problems;
4. at least two options, including evolve-current;
5. the chosen option and the rejected alternatives with reasons;
6. positive, negative and neutral consequences;
7. the migration sequence, rollback and first reversible step;
8. fitness functions and review triggers;
9. assumptions and the evidence still missing.

Record it through `software-architecture-architecture-decisions` when the choice is architectural.

## 8. Common anti-patterns

- **Best-practice shopping**: selecting a style from a conference talk without a driver.
- **Distributed monolith**: independent deployment in name, shared database or lock-step releases in practice.
- **Entity-per-service**: decomposition that follows the data model instead of the domain and transactions.
- **Golden hammer**: reusing a familiar style on a problem with different constraints.
- **Architecture by diagram**: no ownership, contracts, failure behavior or operational plan.
- **Big-bang rewrite**: no parallel run, no seam, no rollback.
- **Premature scale**: paying for projected load that has no measured basis.
- **Permanent temporary**: a workaround or dual path with no owner and no removal date.

## Sources

- ISO/IEC/IEEE 42010:2022, architecture description concepts.
- Bass, Clements and Kazman, *Software Architecture in Practice*, 4th ed., 2021, for quality-attribute-driven design.
- Richards and Ford, *Fundamentals of Software Architecture*, 2020, and Ford et al., *Software Architecture: The Hard Parts*, 2021, for style trade-offs and decomposition.
- Newman, *Building Microservices*, 2nd ed., 2021, for distributed-system costs.
- Fowler, "MonolithFirst" and "StranglerFigApplication", martinfowler.com, accessed 2026-12-07.
- Skelton and Pais, *Team Topologies*, 2019, for team-boundary alignment.
