---
name: software-architecture-system-design
description: "Use when shaping a new system or major subsystem and the hard part is deciding what it is: clarifying vague requirements into drivers, drawing C4 system-context and container boundaries, writing quality-attribute scenarios, weighing trade-offs, choosing build versus buy, defining failure domains, and producing a design review. Produces a reviewable design set of diagrams, decisions and open questions rather than a single diagram of boxes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-architecture
  category: foundation
  kind: capability
---

# System design

## Purpose and activation

Turn an ambiguous idea into a reviewable design: a stated problem, explicit boundaries, ranked quality attributes, a small set of diagrams, recorded trade-offs and a list of open risks. The output is a design set, not a picture. A diagram that omits ownership, data flow, failure behaviour and the rejected alternatives is incomplete.

Activate when:

- a new system or major subsystem must be shaped, and requirements are vague or conflicting;
- the question is where the boundaries are: what is one system, one container, one context, one team's responsibility;
- quality attributes (availability, latency, consistency, security, cost, evolvability) must be turned into ranked, measurable drivers;
- a C4 system-context or container view is needed to align stakeholders;
- a significant component might be built or bought;
- a design review, design document or architecture decision needs to be prepared or challenged;
- an existing design must be re-examined because the context changed.

## When not to use

- Capacity numbers, queueing, bottleneck hunting or load tests: use `software-architecture-scalability`.
- Entities, aggregates, invariants or terminology inside a context: use `software-architecture-domain-modeling`.
- Splitting into independently deployed services for team autonomy: use `software-architecture-microservices`.
- Enforcing module boundaries inside one deployable: use `software-architecture-modular-monolith`.
- Writing or superseding one already-made decision: use `software-architecture-architecture-decisions`.
- Implementing an accepted design: use `software-engineering`.
- Discovering the existing stack, versions or conventions: use `project-discovery`.
- Threat modeling, authorization or data protection design: use `security`.
- Deployment pipelines, environments or release mechanics: use `devops-deployment`.
- A live incident: use `reliability-incident-response` first.

## Project discovery

Establish these before proposing a design. Record unknowns as unknowns, with the check that would settle them.

| Area | Evidence to collect |
|---|---|
| Problem and outcome | The user-visible outcome, why it matters, and what "done" means. |
| Actors and systems | People, roles, external systems and existing services the system must integrate with. |
| Current landscape | Existing systems, data ownership, entry points, contracts and known pain. |
| Requirements | Functional needs, must/should/nice distinctions, non-goals and acceptance criteria. |
| Quality attributes | Targets with numbers where possible: latency, availability, durability, consistency, security, privacy, cost, operability. |
| Constraints | Language and runtime versions, cloud or on-prem, permitted managed services, network, data residency, compliance, budget, deadline. |
| Scale and data | Measured or projected traffic, data volume and growth, sensitivity classification. |
| Team and ownership | Who builds and operates it, on-call model, skill set, existing boundaries. |
| Governance | Existing decision records, review forum, accountable owner, documentation conventions. |
| Acceptance | The scenario, test or review that will show the design works. |

Use `project-discovery` for the repository and stack facts. Read the project's own conventions: naming, module layout, API style, diagram tooling, decision-log location.

## Workflow

1. **Clarify the requirement.** Write the problem in one paragraph, the actors, the scope and the non-goals. Separate functional requirements from quality attributes and from constraints. List ambiguities and resolve them with the requester before designing.
2. **Draw the system context (C4 level 1).** The system as one box, the people who use it and the external systems it depends on. Mark trust boundaries and the direction of data. Keep it technology-light so non-technical stakeholders can read it.
3. **Identify containers (C4 level 2).** The applications, data stores and queues inside the system, each with a responsibility, a technology and an owner. Show who talks to whom. Stop at containers unless a component view answers a real question.
4. **Write quality-attribute scenarios and rank them.** Three to five drivers, in source–stimulus–artifact–environment–response–measure form. More than that usually means the problem is not framed. Name the trade-offs between them.
5. **Define boundaries.** Use bounded contexts and data ownership: each data set has one writer, each boundary has a contract and a dependency direction. State the consistency model for every cross-boundary operation. Cross-reference `software-architecture-domain-modeling` for the domain detail.
6. **Generate options.** Include evolve-current and do-nothing alongside at least one alternative shape. For each significant component, decide build versus buy with the criteria below.
7. **Evaluate trade-offs.** Compare against the ranked drivers: failure behaviour, consistency, delivery speed, operating cost, team fit and reversibility. Name the sensitivity points (one choice strongly affects one attribute) and the trade-off points (one choice helps one driver and hurts another).
8. **Record decisions.** Write one ADR per significant choice with alternatives and consequences through `software-architecture-architecture-decisions`. Keep the design document and the decision log linked.
9. **Review.** Run the checklist below, then a structured review: present drivers, walk the scenarios, list risks, non-risks and assumptions, assign owners.
10. **Hand off.** Deliver the diagrams, the drivers, the decisions, the open questions, the risks and the first verification step.

### Build versus buy

| Criterion | Build | Buy or adopt managed |
|---|---|---|
| Differentiation | Core to the product or competitive advantage | Commodity, undifferentiated |
| Team and time | Team can build and maintain it | Faster to integrate |
| Control | Needs deep customization or data control | Standard behaviour is enough |
| Cost | Lifetime engineering cost is lower | Subscription is cheaper than ownership |
| Lock-in | Portability is required | Acceptable, with an exit plan |
| Compliance | Data must stay under your control | Vendor meets the required terms |
| Risk | You can operate it | Provider's reliability is better than yours |

Always include the cost of operating what you build, and the exit cost of what you buy. A "buy" without an exit plan is a hidden lock-in; a "build" without an owner is a future orphan.

### Failure domains

Name what fails together. A database, a load balancer, a region, a shared queue or one tenant can be a failure domain. For each domain state: what is lost, who is affected, whether the system degrades or fails, and how it recovers. Keep the design's failure semantics in the diagrams and the ADRs, not only in prose.

## Correctness, security and operations

### Correctness

- Every boundary has an explicit contract, a versioning rule and a data owner.
- State the consistency model per operation: strong, read-your-writes, eventual, or none. Cross-boundary transactions are a design cost, not a default.
- Define failure semantics: timeout, retry, idempotency, duplicate delivery, partial failure and ordering.
- Keep the diagram consistent with the model: one name per element, every arrow labelled and directional.

### Security

- Draw trust boundaries and data flows before choosing components; each new hop or store changes the attack surface.
- Classify data and place authentication and authorization at the boundary that owns the resource.
- Apply least privilege to identities, queues, buckets and databases.
- Defer detailed threat modeling to `security`, but do not approve a structure that makes a required control impossible.
- Never put secrets, customer data or exploitable detail into design diagrams or decision records.

### Operations

- A container is an operational promise: on-call, dashboards, logs, alerts, backups, upgrades and rollback. Do not create one the team cannot operate.
- Prefer the fewest runtime components that meet the drivers; each adds cost and failure modes.
- Plan observability and data migration with the design, not after it.
- Version-dependent advice: runtime capabilities, managed-service limits and framework defaults change. Verify against the target version and provider quota.

## Failure modes and recovery

- **Diagram without ownership.** Boxes and arrows with no team, data owner or contract. Add ownership and interfaces.
- **Big design up front.** Months of diagrams before feedback. Timebox, prototype the riskiest assumption, and evolve the design.
- **Architecture astronautics.** Elaborate structure for requirements nobody measured. Return to the ranked drivers.
- **Single-option design.** No alternative, so the rationale cannot be tested. Add the status quo and the strongest rejected option.
- **Mixed abstraction levels.** Users, containers and classes in one picture. Split by C4 level and audience.
- **Boundary by org chart only.** Boundaries that follow a team but split a domain create coordination cost. Align deliberately or change ownership.
- **Distributed monolith.** Separate containers that share a database, release train or synchronous chain. Restore the boundary or complete the split.
- **Ignoring failure domains.** A design with no statement of what happens when a dependency dies. Add failure semantics.
- **Unrecorded decisions.** The design changes but the document and ADRs do not. Supersede rather than silently rewrite.
- **Analysis paralysis.** Endless comparison with no decision. Timebox, choose the reversible step, state the trigger to revisit.

Recovery: when a driver is unverified, label the recommendation conditional and name the check. When drivers conflict, surface the conflict and the owner who must choose. When stakeholders disagree on scope, return to the one-paragraph problem statement and the non-goals.

## Verification and completion criteria

The design is complete when:

- the problem, actors, scope and non-goals are stated in one place;
- a system-context diagram and, where useful, a container diagram exist, with a legend and consistent names;
- three to five quality-attribute scenarios have measures and are ranked;
- boundaries have an owner, a contract and a consistency model;
- at least two viable options, including the status quo, were compared against the drivers;
- build-versus-buy is decided for each significant component, with an exit plan for bought parts;
- failure domains and failure semantics are written;
- significant choices are recorded as ADRs with consequences and a review trigger;
- risks, assumptions and open questions have owners;
- a first fitness function or verification step is defined;
- no check is reported as passed unless it was actually run.

Methods, as applicable: stakeholder walkthrough of the context diagram, scenario-based review (ATAM-lite), dependency-graph inspection, a spike against the riskiest assumption, a prototype load test, a cost estimate, and a structured design review. Report the method and result, or say it was not run.

## Related first-party skills

If a named skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

Load on demand; none is mandatory.

- `software-architecture`: the family framing, and the selection criteria when the style is still open.
- `software-architecture-domain-modeling`: bounded contexts, aggregates and invariants inside a boundary.
- `software-architecture-modular-monolith`: module boundaries and dependency direction in one deployable.
- `software-architecture-microservices`: independent deployment, contracts and distributed trade-offs.
- `software-architecture-scalability`: capacity, bottlenecks and cost once the shape exists.
- `software-architecture-architecture-decisions`: record and review the choices this design produces.
- `project-discovery`: establish the real stack, versions, conventions and constraints.
- `technical-documentation`: turn the design, decisions and operating model into durable documents.
- `security`: threat modeling, authorization and data protection when trust boundaries change.
- `database`: data ownership, consistency and engine decisions that constrain boundaries.
- `devops-deployment`: deployment topology and release verification for the chosen units.

## External recommendations

None specific to system design. The architecture family already lists `pocock-requirements` (requirements interrogation) and `jsm-engineering` (general engineering review) in `catalog/external-skills.yaml`; they are optional, never bundled, and must not override project constraints or the decision record. First-party fallback: this skill plus `software-architecture` and `project-discovery`.

## Sources

- C4 model for visualising software architecture, by Simon Brown (c4model.com, accessed 2026-12-08).
- ISO/IEC/IEEE 42010:2022, *Software, systems and enterprise — Architecture description*.
- Bass, Clements and Kazman, *Software Architecture in Practice*, 4th ed. (Addison-Wesley, 2021).
- Richards and Ford, *Fundamentals of Software Architecture* (O'Reilly, 2020); Ford, Richards, Sadalage and Dehghani, *Software Architecture: The Hard Parts* (O'Reilly, 2021).
- Evans, *Domain-Driven Design* (Addison-Wesley, 2003); Fowler, "Bounded Context" (martinfowler.com, 2014).
- Nygard, "Documenting Architecture Decisions" (2011); ADR community, adr.github.io (accessed 2026-12-08).
- AWS Well-Architected Framework (docs.aws.amazon.com, accessed 2026-12-08).
- Fowler, "MonolithFirst" (2015) and "Patterns of Legacy Displacement" (2024), martinfowler.com (accessed 2026-12-08).

## Reference map

- [Method](references/method.md): load when running the design process end to end or preparing a design document.
- [Diagrams](references/diagrams.md): load when drawing or reviewing C4 context, container, dynamic or deployment views.
- [Trade-offs and review](references/tradeoffs.md): load when ranking drivers, recording decisions, or running a design review.
- [Failure modes](references/failure-modes.md): load when a design is stalling, over-engineering or missing failure behaviour.
- [Sources](references/sources.md): the dated source table and version caveats behind this skill.
