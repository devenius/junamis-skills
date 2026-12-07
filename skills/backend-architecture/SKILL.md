---
name: backend-architecture
description: "Use when shaping a server codebase: module boundaries, dependency direction, ports and adapters, composition root, transaction ownership, process model and statelessness, modular monolith or multi-deployable splits, and staged migration. Produces a small reviewable dependency-rule change with evidence that routes and behavior are preserved, not a rewrite; excludes HTTP contract design, validation mechanics, repository internals, job semantics, retries, configuration loading and profiling."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: backend
  category: backend
  kind: capability
---

# Backend architecture

## Purpose and activation

Own the shape of a server codebase: which modules exist, which direction dependencies may point, where framework, transport and persistence concerns are allowed to appear, and which process owns which state. The deliverable is a small, reviewable dependency-rule change — an extracted port, an inverted import, a moved transaction boundary, a split process — plus evidence that observable behavior did not change.

Architecture here is the set of structures that are expensive to reverse. A folder rename is not architecture; a change that lets the domain layer run without the web framework, or makes a second deployable safe, is.

Activate when:

- request handlers import the ORM session, the payment SDK or the HTTP framework directly, and the team wants a seam without changing routes;
- the domain package cannot be tested without a database, a server or a vendor credential;
- a module boundary, shared kernel or published contract is being drawn or challenged;
- one deployable must become two, or a monolith must become modular before it can be split;
- a transaction boundary, composition root or dependency-injection wiring is being moved;
- a layering or import rule must be enforced in CI rather than described in a document.

Deactivate when the task is one handler's status code, one schema field or one retry policy. Load the owning sibling instead.

## When not to use

- **HTTP methods, status codes, headers, pagination or error envelopes**: use `backend-http-api`; contract design for external consumers belongs to `api-design-rest`.
- **Input schema, coercion, mass assignment or output allow-lists**: use `backend-validation`.
- **Domain invariants, use cases or concurrency policy**: use `backend-business-logic`.
- **Repository, unit-of-work, pooling or read/write splitting**: use `backend-data-access`.
- **Retries, shutdown, job delivery, configuration, profiling or test strategy**: use `backend-resilience`, `backend-background-work`, `backend-configuration`, `backend-performance` or `backend-testing`.
- **Workspace tooling for multiple packages**: use `monorepo-structure` (planned); this skill assumes the repository layout exists.
- **Authentication or authorization policy**: use `authentication` (planned) and `security`; this skill only preserves the enforcement point while moving code.
- **A live incident**: stabilize and roll back with `reliability` first.

## Project discovery

Record evidence before proposing a boundary. A boundary chosen from a diagram you have not checked is a guess.

| Area | Evidence to collect |
|---|---|
| Runtime and language | `node --version`, `python --version`, `java -version`, the manifest and lockfile; TypeScript or compiler settings that affect module resolution. |
| Framework and bootstrap | Framework version, `main`/`app` bootstrap, middleware registration, DI container, plugin order and the composition root. |
| Module map | Top-level packages, their public entry files, and which modules actually ship in the deployed artifact. |
| Import graph | `madge`, `dependency-cruiser`, `import-linter`, ArchUnit, ESLint boundary rules or the language equivalent; save the raw output. |
| Process model | One process, cluster workers, several deployables, serverless functions; replica count and shared state. |
| Data ownership | Which module writes each table or collection; which modules read it; whether a shared database is the only integration. |
| Transaction ownership | Where the unit of work opens and commits; which calls run inside it; whether an adapter commits per repository call. |
| Framework leakage | ORM entities, request objects, validation decorators, serialization annotations or vendor SDK types in domain signatures. |
| Test seams | Which tests need a database, network or clock; which fakes already exist; whether domain tests import the server. |
| Architecture checks and acceptance | Existing rules, their fixtures and command; the routes, payloads and tests that must remain unchanged; one new check that fails before the change. |

If the framework version, process model or transaction owner cannot be established, stop and report the gap.

## Workflow

1. **State the change.** One sentence: which dependency edge or process boundary moves, and what will prove behavior is preserved.
2. **Graph the code.** Build the import graph and trace one representative request from router to datastore and back.
3. **Classify modules.** Mark each as domain, application, adapter or composition. List violations with file and line evidence.
4. **Agree the rule.** Write the target dependency rule as allowed and forbidden edges; confirm it with the owner before editing.
5. **Choose the smallest seam.** Prefer one outbound port plus an adapter over a new layer. Skip pass-through layers with no policy or external dependency.
6. **Preserve behavior.** Add characterization tests first; invert one dependency per commit; keep public routes, payloads and status codes unchanged.
7. **Enforce and report.** Add or update the architecture check so the old import fails, run the project checks, and report removed edges, unexercised paths and residual risk.

### Dependency rule

| From | May depend on | Must not depend on |
|---|---|---|
| Domain | Domain types, pure libraries, clock and ID ports | HTTP framework, ORM, database driver, vendor SDK, request objects |
| Application | Domain, inbound/outbound ports, transaction abstraction | Concrete adapters, framework decorators, SQL, HTTP response types |
| Adapter | Domain/application ports, its framework or driver | Other adapters, the composition root |
| Composition root | Everything it wires | Nothing depends on it |

### Layout choice

Choose from the codebase and the team, not from fashion; a type-only import of a framework type still couples the build. If a signature needs `Request`, map to a domain type at the edge.

| Layout | Choose when | Avoid when | Cost |
|---|---|---|---|
| Layered (presentation, application, domain, data) | The team already thinks in layers and the domain is modest. | Layers become pass-through and every change edits four files. | Ceremony without policy |
| Ports and adapters (hexagonal) | External systems, test seams and replaceable providers matter. | There is one adapter and no near-term replacement. | Extra interfaces and mapping |
| Clean or vertical slice | The domain is complex and framework independence matters, or features change together and shared layers contend. | The app is mostly CRUD, or cross-cutting policy has no shared home. | More types, or duplication risk |
| Modular monolith | One deployable is viable but module ownership and dependency direction must be enforced. | Independent scaling, deployment or failure isolation is a proven requirement. | Module contracts and checks |

### Module boundaries

- Boundary by business capability and data ownership, not by technical type alone.
- A module exposes a small public surface; everything else is internal, and a published contract is versioned and tested by its consumers.
- A shared kernel must be small, stable and owned. If two modules argue over it, the boundary is wrong.
- One writer per data set. Shared reads are acceptable; shared writes create a distributed transaction in disguise.

### Process model and statelessness

Inventory process-local state before adding a replica or a deployable:

| State | Breaks with replicas | Move to |
|---|---|---|
| Session or login state | Yes, unless sticky sessions hide it | Shared session store or signed token |
| In-memory cache | Yes, divergent values per instance | Shared cache with explicit key scope |
| Rate-limit counters | Yes, limits multiply by replica count | Shared counter or edge limiter |
| Locks and job leases | Yes, two workers run the same job | Database lease, queue visibility timeout or distributed lock |
| Scheduled triggers | Yes, every replica fires | Single scheduler or leader election |

Sticky sessions are a symptom, not a design. Record the affinity rule and the failure behavior when a replica disappears.

### Composition root and transaction ownership

- Construct adapters and read configuration at process startup, in one composition root. Do not resolve dependencies inside domain code.
- The application layer opens, commits and compensates the unit of work. Controllers must not own multi-step writes, and repositories must not commit per call.
- Moving a transaction boundary is a behavior change; prove it with a forced failure. Test seams live at ports: fake repository, clock or provider, not private internals.

### Framework leakage and anti-corruption

Map at the edge: request to command, ORM row to domain type, domain result to response DTO. Do not let lazy-loaded entities, session-bound objects or vendor payloads cross a module contract. For a legacy or external provider, an anti-corruption layer translates its model once rather than spreading it through the codebase.

### Multi-deployable split and staged migration

Preconditions: no shared write database without an owner, no in-memory state that the split would strand, and a rollback path for each step. Sequence:

1. Characterization tests and a request trace for the path being moved.
2. Extract the module behind a port inside the monolith; enforce the dependency rule.
3. Move the module to its own process or deployable while still sharing the contract.
4. Move data ownership with an expand/contract migration and a dual-read or backfill window.
5. Cut traffic behind a flag or canary; keep the old path until the new one is proven.
6. Remove the old path only after the rollback window closes.

Do not combine a data migration, an authorization change and a traffic cut in one step.

## Correctness, security, performance and operability

- **Behavior-preserving means observable.** Routes, status codes, payload shapes, error codes and side effects stay the same. Internal type names may change.
- **Authorization stays at the application edge.** Moving the decision into a repository hides policy in a data adapter and makes deny-by-default harder to prove. Keep the decision where the principal and resource meet. A tenant or owner predicate in the data query is defense-in-depth enforcement of that decision, not the policy itself.
- **Trust boundaries move with code.** A new process, queue or deployable adds a network hop and an identity. Record authentication between them; do not assume the private network is trusted.
- **A transaction is a design decision.** State which layer owns it and what happens on partial failure. An adapter that commits per call has changed the contract.
- **Architecture sets the ceiling, not the current number.** Do not claim a performance improvement from a layering change without a measurement.
- **A deployable is an operational promise.** On-call, logs, dashboards, backups, upgrades and rollback must exist before the split ships.
- **Version-dependent advice.** Module resolution, decorators, DI behavior and framework bootstrap differ by version. Name the version and the discovery command; never present one framework's wiring as universal.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Cycle after extraction | Import graph or architecture check reports a cycle | Move the shared contract down or merge the over-split modules; do not add a registry escape hatch. |
| Transaction drift into the adapter | Partial write under forced adapter failure; commit per repository call | Restore the unit of work at the application boundary; re-run the failure case. |
| Persistence entity leak | Lazy-loading error, serialization of a session-bound object, domain test needs a database | Map to a domain type or DTO at the boundary; keep the entity inside the adapter. |
| Over-layering | Controller, service and repository only forward calls | Collapse pass-through layers; keep a seam only where policy or an external dependency exists. |
| Vacuous architecture rule | Rule passes on a known violation or fails on an allowed edge | Test the rule against a fixture before enforcing it repository-wide. |
| Big-bang split | One change moves data, code and traffic with no rollback | Return to seams, characterization tests and one step per deploy. |
| Distributed monolith | Separate deployables share a database, release train or synchronous chain | Either restore one boundary or complete the data and contract split. |
| Authorization relocated | Policy now sits in a repository, gateway only or client | Move the decision back to the application edge; add allowed and denied tests. |
| Shared mutable kernel | Two modules change the same types for different reasons | Split the kernel, publish a contract, or merge the modules. |

Rollback of a layering change is a revert of the code plus the architecture rule, not a data rollback. If the change moved a transaction or a data owner, the rollback plan must cover the data path too. The detailed catalogue is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and add the architecture check:

```bash
pnpm exec tsc --noEmit && pnpm exec eslint .
pnpm exec dependency-cruiser src --config .dependency-cruiser.cjs && pnpm test
# or: lint-imports / ./gradlew archTest / madge --circular src
```

Evidence to record:

- the import graph before and after, with the removed edges named;
- the architecture rule that now fails on the old import, tested against a fixture;
- a characterization test that passed before and after;
- a domain test that runs without the server or database;
- a request trace showing the same route, status and payload;
- a forced-failure test if a transaction boundary moved;
- the exact commands, results and paths not exercised.

Complete when:

- the framework and runtime versions, process model and composition root are recorded;
- each violation is named with a file and edge, not a folder opinion;
- the target dependency rule is written as allowed and forbidden edges;
- one seam was added and pass-through layers were avoided;
- behavior-preserving and behavior-changing edits are listed separately;
- the architecture check fails on the old edge and passes on the new one;
- rollback and unexercised runtime paths are stated;
- no check is reported as passed unless it was run.

## Related first-party skills

Load only what the task needs; none is mandatory.

- `backend` — family entry point and selection order; use it when the task is broader than code shape.
- Sibling children, all ready: `backend-http-api`, `backend-validation`, `backend-business-logic`, `backend-data-access`, `backend-background-work`, `backend-resilience`, `backend-configuration`, `backend-performance`, `backend-testing` — each owns the mechanics this skill only places.
- `software-architecture` and `software-engineering-refactoring` — system-level style, decision records and the incremental code movement used beneath the chosen boundary.
- `database`, `database-migrations` — data ownership, schema and migration mechanics for a split.
- `security` — threat modelling when a new process, queue or trust boundary appears.
- `devops-deployment`, `reliability` — rollout, health, rollback and the operational cost of a new deployable.
- `monorepo-structure` (planned) — workspace and package tooling.
- `authentication` (planned), `authentication-authorization` (planned), `observability` (planned) — canonical policy and telemetry homes; record the gap rather than inventing the procedure.

## External recommendations

None. This skill uses official documentation and first-party guidance only; no external skill is required, bundled or silently applied.

## Sources

- The Twelve-Factor App, *Codebase*, *Dependencies* and *Processes*, last updated 2017 — one deployable per repository, explicit dependencies, stateless processes. Accessed 2026-12-07.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, Addison-Wesley, 2002 — Layered Architecture, Data Transfer Object and Unit of Work catalog entries, 2003-03-05. Accessed 2026-12-07.
- Martin Fowler, "Presentation Domain Data Layering", 2015-08-26 — layer responsibilities and the cost of pass-through layers. Accessed 2026-12-07.
- Martin Fowler, "Bounded Context", 2014-01-15 — boundary language and model ownership. Accessed 2026-12-07.
- Martin Fowler, "Strangler Fig", updated 2024-08-22 — incremental replacement with a rollback path. Accessed 2026-12-07.
- dependency-cruiser, Import Linter, ArchUnit and Madge official documentation — <https://github.com/sverweij/dependency-cruiser>, <https://import-linter.readthedocs.io/en/stable/>, <https://www.archunit.org/userguide/html/000_Index.html>, <https://github.com/pahen/madge>, living documentation. Accessed 2026-12-07.
- OWASP ASVS 5.0.0, published 2025-05-30 — authorization and trust-boundary checks used when moving code. Accessed 2026-12-07.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Choosing a layout or seam, writing a dependency rule, configuring an architecture check, or sequencing a split |
| [Failure modes](references/failure-modes.md) | A cycle, transaction drift, entity leak, vacuous rule or unsafe split needs detection, recovery and proof |
| [Sources](references/sources.md) | Checking the exact page, edition or date behind a claim, or recording dated evidence |
