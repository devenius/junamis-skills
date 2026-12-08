# Trade-offs and decision tables

## When to load this reference

Load when a modeling choice is contested and you need to compare options rather than apply a rule. Every row is a starting point: verify against the project's requirements and record the decision.

## 1. Aggregate size

| Option | Strength | Cost | Choose when |
|---|---|---|---|
| Small aggregate, one invariant | Low contention, easy tests | More coordination for rules spanning aggregates | Most business models |
| Larger aggregate, several invariants | Atomic enforcement, simple callers | Lock contention, large loads, merge conflicts | The invariants genuinely must hold together in one transaction |
| Invariant in a service with a distributed transaction | Keeps aggregates small | Coupling, failure handling, no simple atomicity | Rarely; prefer a saga or a redesign |

Rule: if two invariants can be temporarily inconsistent without a user-visible violation, they probably belong in different aggregates.

## 2. Model richness

| Style | Strength | Risk | Fit |
|---|---|---|---|
| Rich domain model | Rules live with data, testable in isolation | Upfront learning, needs expert access | Complex, long-lived core domain |
| Transaction script / service layer | Fast to write, obvious flow | Duplication, rules leak across services | Simple, CRUD-heavy supporting domains |
| Event-sourced model | Full audit, temporal queries, replay | Schema evolution, projections, operational cost | Audit-heavy core with a real need for history |

Do not choose event sourcing for the whole system. It is a per-aggregate decision with a high operational price.

## 3. Consistency

| Need | Default | Alternative |
|---|---|---|
| Must never be violated | Keep inside one aggregate and transaction | Redesign the boundary |
| Can be briefly stale | Domain event plus consumer | Read model or saga |
| Cross-context workflow | Saga / process manager with compensations | Long-running human process |
| Reporting | Separate projection | Periodic export |

Ask what the user sees during divergence and who is allowed to accept it. "Eventually consistent" is not an answer until the window and the recovery are stated.

## 4. Context boundaries

| Split | Better | Worse |
|---|---|---|
| Split by language and rules | Clear models, independent teams | More translation, more contracts |
| One shared model | Less integration code | Coupling, conflicting meanings, slow change |
| Shared kernel | Reuse of a small stable core | Joint governance, change coordination |
| Anti-corruption layer | Protects the core from a foreign model | Extra code and mapping maintenance |

Split when divergence already exists. Do not split only to match an org chart; do not merge only to avoid a conversation.

## 5. Event style

| Option | Strength | Cost |
|---|---|---|
| Internal domain events | Decoupling inside a context | Hidden control flow if overused |
| Published integration events | Loose coupling across contexts | Versioning, delivery guarantees, contracts |
| Command messages | Explicit intent and rejection | Caller must know the handler |
| Event sourcing | History and replay | Storage, projections, migration |

Events describe what happened; commands describe what should happen. Mixing them makes retries and rejection ambiguous.

## 6. Model evolution

| Change | Safer route | Breakage risk |
|---|---|---|
| Rename a concept | Add new, translate, deprecate old | References, events, UI, reports |
| Split a context | Identify seam, duplicate, migrate consumers, delete old | In-flight events, shared data |
| Change an event field | Add optional field, dual-read, then tighten | Old consumers, stored events |
| Change an invariant | Measure current violations first, then enforce with a migration | Existing bad data |

## 7. Decision record template

For each choice record: the decision, the scope, the drivers, the options considered, the consequences (good and bad), the owner, the review trigger and the evidence that would reopen it. A table without a decision is not a decision.
