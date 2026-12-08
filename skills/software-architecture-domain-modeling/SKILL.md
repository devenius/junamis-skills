---
name: software-architecture-domain-modeling
description: "Use when a software problem is dominated by complex business rules, inconsistent terminology, or uncertain boundaries: shaping entities, value objects, aggregates and their invariants, drawing bounded contexts and a ubiquitous language, modeling domain events, and validating or evolving the model against concrete scenarios before and during implementation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-architecture
  category: foundation
  kind: capability
---

# Domain modeling

## Purpose and activation

Produce a domain model that is small enough to change, explicit enough to test, and shared with the people who own the business rules. The output is not a class diagram. It is a named language, a set of consistency boundaries with owned invariants, a context map, and a list of scenarios that the model must satisfy.

Activate when:

- business rules are complex, contradictory or spread across many screens and services;
- the same word means different things in different parts of the system (customer, order, product, account);
- it is unclear where a transaction boundary or invariant belongs;
- a team is deciding bounded contexts, aggregate roots or domain events;
- an existing model must be validated, split or evolved without breaking behavior;
- an event-driven or microservice design needs stable domain concepts first.

Deactivate when the work is mostly CRUD with little behavior, when the task is only infrastructure, UI or deployment, or when the model already exists and the task is a local code change.

This capability owns the model. It does not own deployment style, module enforcement or distributed transactions; see [Related first-party skills](#related-first-party-skills).

## When not to use

- Simple forms-over-data with no invariants beyond field validation: use `software-engineering` and ordinary application structure.
- Deciding whether to deploy one unit or many: use `software-architecture-modular-monolith` or `software-architecture-microservices`.
- Enforcing package or module boundaries in an accepted design: use `software-architecture-modular-monolith`.
- Physical schema, indexes, query plans or transaction isolation: use `database` and `database-transactions`.
- Authorization, threat modeling or secret handling: use `security`.
- A broad architecture choice with no domain focus: use the `software-architecture` family entry point.
- Recording an already-made decision: use `software-architecture-architecture-decisions`.

## Project discovery

Establish these before modeling. Mark what is observed, what is inferred and what nobody knows.

| Area | Evidence to collect |
|---|---|
| Language | Existing glossary, UI copy, tickets, incident names, database column names, and the words experts actually use. |
| Experts | Who can decide a rule, who is accountable for an exception, and when they are available. |
| Behavior | The top use cases, their happy path, their exceptions, and the reports or reconciliations that reveal hidden rules. |
| Data | Current stores, ownership, identifiers, history requirements, and data that is duplicated or reconciled by hand. |
| Boundaries | Existing teams, departments, change cadence, regulatory boundaries and vocabulary that already differs. |
| Code | Language and framework versions, ORM, event or messaging infrastructure, test conventions and module layout. |
| Constraints | Latency, consistency, audit, retention, privacy and backward-compatibility requirements that change the model. |
| Acceptance | The scenarios, examples or invariants that will show the model is right. |

Read the project's own conventions before inventing names. A model that fights the team's language will be abandoned.

## Workflow

1. **Build the ubiquitous language.** Keep a living glossary with term, definition, examples, counterexamples, synonyms to avoid and an owner. Include the word for each concept, not just the noun: "refund" versus "reversal" matters. Resolve one term at a time with the expert who owns it.

2. **Separate subdomains from contexts.** Classify each area as core, supporting or generic. Core gets the best modelers; generic is often bought. Then draw bounded contexts where the language, rules or ownership genuinely change. A context is a boundary of meaning, not a team chart.

3. **Classify concepts.** Choose value objects for measures, money, identifiers, ranges and states that are defined by their values and replaced rather than mutated. Choose entities where identity and lifecycle matter. Choose an aggregate root where a consistency invariant must hold at all times.

4. **Design aggregates around invariants.** For each aggregate ask: what must be true after every transaction, and what can be eventually consistent? Keep one aggregate per transaction where possible, reference other aggregates by identity, make aggregates small, and put the invariant inside the boundary that can enforce it in one local transaction. Do not make an aggregate per table or per navigation path.

5. **Model domain events as facts.** Name each event in the past tense, state the aggregate that emitted it, the business meaning, the minimum payload and the causation. Events are outputs of a decision, not a remote procedure call. Decide which events are internal to a context and which are published contracts.

6. **Map the contexts.** For each relationship choose an explicit pattern: shared kernel, partnership, customer/supplier, conformist, anti-corruption layer, or separate ways. State the direction of dependency and who translates whose model.

7. **Validate with scenarios.** Use example mapping and Given/When/Then: concrete examples, one per rule, including edge and rejection cases. Walk the scenarios through the model with an expert and record disagreements. A model that cannot express a real example is incomplete.

8. **Evolve safely.** Version published event and interface schemas, keep old consumers working during a transition, and prefer additive change. Use an anti-corruption layer when integrating a legacy or foreign model. Split a context only when the language or rules have already diverged; merge only when the split costs more than it explains.

9. **Record and hand off.** Capture significant choices as ADRs (context, alternatives, consequences). Publish the glossary, context map, aggregate list, invariant catalogue and scenario suite together, with an owner and a review trigger.

### Artifacts worth keeping

- **Glossary**: one entry per term, with owner, examples and forbidden synonyms.
- **Context map**: contexts, their relationships, and the direction of translation.
- **Aggregate catalogue**: root, invariant, transaction boundary, referenced aggregates, published events.
- **Scenario suite**: Given/When/Then examples, including rejection cases, tied to rules.
- **Decision records**: one per irreversible choice, with alternatives and consequences.
- **Model-to-code map**: where each concept lives, so the model can be checked against reality.

## Correctness, security and operations

- Every invariant has exactly one enforcing boundary. If two places enforce it, they will disagree.
- Concurrency is part of the model: state the optimistic or pessimistic strategy, the version field and what happens on conflict.
- Published events can be delivered twice, out of order or late. Model them idempotently and name the consumer's duplicate handling.
- Event schemas are contracts. Adding a required field or changing a meaning is a breaking change; plan the expand/contract window.
- Do not put secrets or unnecessary personal data in events, logs or aggregate snapshots. Classify payload fields and minimize them.
- An aggregate is not a reporting model. Keep read models and projections separate when they have different shapes and freshness needs.
- Long-running processes belong to a saga or process manager, not to a transaction that holds a lock.
- Version-dependent: ORM identity maps, optimistic locking defaults and event serialization differ by framework and major version. Verify against the project's actual versions.

## Failure modes and recovery

- **Anemic domain model.** Data classes plus services that contain all rules. Recovery: move behavior to the type that owns the invariant, starting with the highest-value rule and its tests.
- **God aggregate.** One root that loads half the system and serializes every write. Recovery: split by invariant, reference by ID, and move non-atomic work to events or a process manager.
- **Aggregate per table.** The model mirrors the database, so a business rule spans several aggregates and cannot be atomic. Recovery: redraw the consistency boundary from the invariant, not the schema.
- **Invariant in the wrong place.** Validation lives in the UI or controller and is bypassed by imports or jobs. Recovery: enforce at the aggregate and keep the UI check as a usability hint only.
- **Shared model across contexts.** One class reused everywhere, accumulating flags. Recovery: separate models and add a translation layer at the boundary.
- **Event as RPC.** A producer expects a specific consumer to do something, so changing the consumer changes the producer. Recovery: publish facts, document the contract, and let consumers own their reactions.
- **Glossary drift.** Code and experts use different words. Recovery: treat the glossary as part of the definition of done and review it at each model change.
- **Big-bang model rewrite.** A new model replaces a working one with no parallel run. Recovery: introduce it behind a seam, compare outputs, and migrate incrementally.
- **Over-modeling.** Elaborate patterns for a domain with little behavior. Recovery: return to the simplest model that expresses the invariants and examples.

When blocked, report what is unknown, which expert or artifact is missing, and what was not verified. Do not invent a business rule.

## Verification and completion criteria

The model is complete for the task when:

- every core term has one definition, one owner and at least one example and counterexample;
- each context has a stated purpose, language and relationship to its neighbors;
- each aggregate lists its invariant, its transaction boundary and its references by identity;
- every scenario in the agreed suite is expressible, and each rejection case is rejected for the stated reason;
- invariant tests exist at the aggregate boundary, including concurrent-update behavior;
- published events have versioned schemas and a compatibility check;
- the context map has a dependency direction that can be reviewed;
- significant decisions have an ADR with alternatives and consequences;
- no check is reported as passed unless it was actually run.

Methods, as applicable: scenario walkthrough with an expert, example-mapping session, glossary review, aggregate invariant unit tests, duplicate-delivery tests, event schema compatibility check, and a dependency review of the context map. Report the exact command or method and the observed result, or state that it was not run.

## Related first-party skills

Load on demand; none is mandatory.

- `software-architecture`: family framing, quality attributes and style trade-offs before modeling.
- `software-architecture-modular-monolith`: when contexts must map to modules and dependency direction must be enforced.
- `software-architecture-microservices`: when context boundaries become service and data-ownership boundaries.
- `software-architecture-system-design`: when the domain model is one input to a broader system shape.
- `project-discovery`: establishing stack, conventions and constraints first.
- `software-engineering`: implementing the model in small, tested changes.
- `database` and `database-transactions`: persistence and transaction semantics that constrain aggregates.
- `security`: data classification and access control around domain data.
- `technical-documentation`: durable glossary, context map and decision records.

## External recommendations

None specific to this capability. The `software-architecture` family entry point carries the general architecture recommendations (`pocock-requirements`, `jsm-engineering`) when they apply; domain modeling adds none. Recommendations are optional and never bundled.

## Sources

- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, Addison-Wesley, 2003 (the "blue book": ubiquitous language, bounded context, aggregates, domain events).
- Vaughn Vernon, *Implementing Domain-Driven Design*, Addison-Wesley, 2013.
- Vaughn Vernon, "Effective Aggregate Design", DDD Community, 2011–2012, <https://dddcommunity.org/library/vernon_2011/> (opened 2026-12-08).
- Martin Fowler, "Bounded Context", 15 January 2014, <https://martinfowler.com/bliki/BoundedContext.html> (opened 2026-12-08).
- Simon Brown, C4 model, <https://c4model.com/introduction> (opened 2026-12-08) for context and container views of the boundaries.
- Michael Nygard, "Documenting Architecture Decisions" (2011), ADR practice at <https://adr.github.io/> (opened 2026-12-08).
- Mark Richards and Neal Ford, *Fundamentals of Software Architecture*, O'Reilly, 2020.
- Sources checked 2026-12-08. Book guidance is edition-level; verify framework-specific behavior against the project's installed versions.

## Reference map

- [Method and modeling techniques](references/method.md): load when running a modeling session, designing aggregates, mapping contexts or validating scenarios.
- [Trade-offs and decision tables](references/tradeoffs.md): load when choosing aggregate size, model richness, event style or context boundaries.
- [Failure modes and diagnostics](references/failure-modes.md): load when a model feels wrong, drifts from the code, or must be evolved safely.
- [Sources and verification](references/sources.md): load when citing, checking currency or recording what was actually reviewed.
