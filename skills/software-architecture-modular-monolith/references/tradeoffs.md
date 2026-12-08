# Trade-offs and decision tables

## When to load this reference

Load when a modular-monolith decision is contested: module size, enforcement strength, event style, data layout, or whether to extract.

## 1. Module granularity

| Option | Strength | Cost | Choose when |
|---|---|---|---|
| Few large modules | Simple graph, few contracts | Weak ownership, big blast radius inside the module | Small team, early domain |
| Capability-sized modules | Clear owner, testable API | More edges to govern | Most systems |
| Many tiny modules | Fine ownership | Ceremony, chatty in-process calls | A large organization with real ownership split |

Rule: a module should have one reason to change and one owner. If a module has no owner, it is a folder, not a boundary.

## 2. Enforcement strength

| Mechanism | Strength | Weakness |
|---|---|---|
| Naming convention | Zero cost | Fails silently |
| Code review | Human judgment | Inconsistent, slow |
| Lint/import rule | Fast, local | Easy to suppress |
| Architecture test (ArchUnit, dependency-cruiser, import-linter, Packwerk, Spring Modulith) | Executable, explicit | Needs maintenance and honest suppressions |
| Build-level module dependency | Strongest, compiler-enforced | More build structure |

Prefer the strongest check the ecosystem supports cheaply. A rule that can be disabled without review is advisory.

## 3. Collaboration style

| Style | Strength | Cost | Use when |
|---|---|---|---|
| Direct interface call | Explicit, synchronous, easy to debug | Couples availability and latency | A query or a must-know result |
| In-process domain event | Loose coupling, side effects | Hidden control flow, ordering | A reaction that can be eventually consistent |
| Outbox plus event | Survives crashes, extractable | More infrastructure | The event matters beyond the process |
| Shared kernel call | Reuse | Joint governance | A small, stable concept |

## 4. Shared kernel versus duplication

| Option | Strength | Cost |
|---|---|---|
| Shared kernel | One definition, consistency | Coupling, review bottleneck |
| Duplicate per module | Independence | Divergence, mapping |
| Published language/DTO | Clear contract | Translation code |

Keep the shared kernel small. Duplication is often cheaper than a shared module that everyone edits.

## 5. Data layout

| Option | Strength | Cost |
|---|---|---|
| One schema, table ownership by convention | Simplest | Weak enforcement |
| Schema per module | Clear ownership, grants | Migration coordination |
| Separate databases | Strongest isolation | Loses joins and local transactions |

In a monolith, schema-per-module plus grants is usually the right middle. Move to separate databases only when extraction is real.

## 6. Extract or stay

| Signal | Prefer |
|---|---|
| Module needs independent scaling | Extract |
| Module needs a different release cadence or team | Extract if the team can operate it |
| Module has a distinct failure domain | Extract if isolation is worth the cost |
| Boundary still changing | Stay, stabilize the API |
| No observability or on-call | Stay, build the platform first |
| Shared transaction with another module | Stay, redesign the boundary |

Extraction is an operational commitment, not a cleanup.

## 7. Internal structure inside a module

| Style | Strength | Cost |
|---|---|---|
| Layered (domain/application/infrastructure) | Familiar, separates concerns | Can hide domain logic in services |
| Hexagonal/ports and adapters | Testable core, explicit boundaries | More indirection |
| Vertical slice | Feature cohesion, fast change | Cross-cutting concerns must be shared deliberately |

Choose per module, not per repository. A small module may not need four layers.

## 8. Decision record

Record: module map, allowed edges, data ownership, enforcement mechanism, rationale, alternatives (including microservices), owner and review trigger. A boundary without a recorded rationale is renamed next quarter.
