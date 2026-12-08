# Method and modeling techniques

## When to load this reference

Load when actually running a modeling session, shaping aggregates, drawing a context map, defining domain events, or turning examples into tests. The main skill states the workflow; this file provides the detail and the questions to ask.

## 1. Run the language workshop

Goal: one agreed meaning per term in the scope, owned by someone.

Procedure:

1. Collect candidate terms from code, UI, tickets, reports and speech. Include verbs, not only nouns.
2. For each term, ask for a definition, a positive example, a negative example and an edge case.
3. When two people disagree, do not average the meanings. Either pick the authoritative context or record that the word belongs to two contexts.
4. Record synonyms that must be avoided and the context where each term is valid.
5. Re-read the glossary against the scenarios at the end; mismatches are model defects.

Signals that a context boundary is near: the same word with different rules, a different owner, a different change cadence, or a different regulatory regime.

## 2. Design aggregates from invariants

An aggregate is a consistency boundary. It exists to protect an invariant within one transaction, not to group related tables.

For each candidate aggregate:

| Question | Why it matters |
|---|---|
| What must be true immediately after every command? | This is the invariant set. |
| Can the invariant be violated by two concurrent commands? | If yes, it belongs inside one aggregate or needs a lock/saga. |
| What is the smallest object graph that can decide the command? | Smaller aggregates mean less contention and fewer merge conflicts. |
| Which other aggregates are needed? | Reference them by identity and load them only when required. |
| What can be eventually consistent? | Move it out; do not widen the transaction. |
| What event states the decision? | The event is the integration point, not a shared table. |

Rules of thumb from Vernon's *Effective Aggregate Design*:

- Model true invariants in the consistency boundary.
- Design small aggregates.
- Reference other aggregates by identity.
- Use eventual consistency outside the boundary.
- Enforce one aggregate per transaction where possible.
- Prefer the simplest ownership that protects the rule.

Counter-patterns: aggregate per entity, aggregate spanning a whole workflow, and invariants enforced by services that call several roots without a transaction.

## 3. Classify values, entities and events

- **Value object**: immutable, equality by value, validated on construction (money with currency, date range, email, quantity). Prefer it to a primitive whenever a primitive has rules attached.
- **Entity**: identity and lifecycle; equality by identity. Keep identity stable and separate from mutable attributes.
- **Aggregate root**: the only entry point for changes inside the boundary; it returns results and events, and it owns the invariant.
- **Domain event**: a past-tense fact, e.g. `OrderPlaced`, `CreditReserved`, `InvoiceIssued`. Include aggregate id, occurrence time, payload, and a schema version if it crosses a boundary.
- **Command**: an imperative request that can be rejected. Keep commands separate from events so rejection is explicit.

Ask of every event: who needs it, what do they do, can they handle it twice, and what happens if it is late? If the producer cannot answer without naming a consumer, it is a disguised RPC.

## 4. Map contexts

Draw contexts first, then relationships. For each edge record:

- direction of dependency (upstream/downstream);
- pattern: shared kernel, partnership, customer/supplier, conformist, anti-corruption layer, separate ways, or open host service with a published language;
- what is shared (model, code, data, protocol);
- who translates and who owns the contract;
- what breaks if the upstream changes.

Prefer anti-corruption layers when a downstream team cannot negotiate the upstream model. Prefer a shared kernel only for a small, tightly governed, jointly owned subset. Avoid a giant shared model as an integration strategy.

## 5. Validate with examples

Use example mapping before writing tests:

1. Start with a **story** or capability.
2. List **rules** the story must obey.
3. Write concrete **examples** under each rule, including boundary and rejection cases.
4. Collect **questions** that nobody can answer yet; these are the real modeling work.

Convert agreed examples to Given/When/Then. For each scenario, trace it through the model by hand: which aggregate receives the command, which invariant decides, which event is emitted, what the user sees. If a step needs a global transaction or data from three contexts, revisit the boundary.

Keep a **rejected examples** section. The reason for rejection is part of the model.

## 6. Evolve the model safely

- **Additive first**: add new types or fields, dual-write or dual-publish, compare, then remove the old path.
- **Version events**: keep readers tolerant of unknown fields; never silently change the meaning of an existing field.
- **Translate at the boundary**: legacy or foreign models go behind an anti-corruption layer, not into the core.
- **Split with evidence**: split a context when language, ownership or rules already differ; not because a diagram looks tidier.
- **Merge with evidence**: merge when translation cost and duplicated rules exceed the cost of coordination.
- **Keep behavior tests stable**: refactor internals under scenario tests, then change the model.
- **Record the decision**: context, alternatives, consequences, owner and review trigger.

## 7. Hand-off checklist

- glossary, context map, aggregate catalogue and scenario suite are in one discoverable place;
- each published event has an owner, schema and consumers listed;
- open questions have owners and dates;
- the code map shows where each modeled concept lives;
- a reviewer who was not in the workshop can reconstruct the decisions.
