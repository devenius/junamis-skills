---
name: software-architecture-modular-monolith
description: "Use when a single deployable is the right unit but its internals need real boundaries: mapping bounded contexts to modules, defining in-process interfaces and dependency direction, enforcing seams with architecture tests or fitness functions, keeping data ownership inside modules, and preparing a module for extraction into a service later without a rewrite."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-architecture
  category: foundation
  kind: capability
---

# Modular monolith

## Purpose and activation

Produce one deployable whose modules are separated by enforceable seams, with a dependency direction that can be checked by a machine and a path to extract a module into a service when a real need appears.

Activate when:

- a single deployable is viable, but package or module boundaries are unclear or violated;
- a domain has bounded contexts that must map to code modules;
- a team wants microservice-style ownership without distributed operations;
- an existing monolith needs to be made modular before any extraction;
- architecture tests, fitness functions or dependency rules must be designed or repaired;
- a module is being considered for extraction into a service.

Deactivate when independent deployment, isolated scaling or a separate failure domain are proven requirements for several components, when the task is domain-model internals, or when it is only a local refactor inside one module.

## When not to use

- Independent deployment, per-service scaling or failure isolation are proven and the operations capability exists: use `software-architecture-microservices`.
- The task is entities, aggregates, invariants or context boundaries: use `software-architecture-domain-modeling`.
- The task is a broad style choice or quality-attribute ranking: use the `software-architecture` family entry point.
- The task is capacity, load or cost: use `software-architecture-scalability`.
- The task is deployment pipeline mechanics or environments: use `devops-deployment`.
- The task is a single class or file refactor: use `software-engineering` and its refactoring guidance.
- The task is a framework-specific build configuration detail: use the framework skill; this capability stays language-agnostic.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Build | Language and runtime versions, build tool, module/workspace layout, per-module build and test commands. |
| Modules | Current packages, their purpose, public surface, and which team owns each. |
| Dependencies | Import graph, build graph, cycles, "shared" or "common" packages and who writes them. |
| Data | Schema/table ownership, cross-module joins, shared entities, migrations and transactions. |
| Boundaries | Bounded contexts, language differences, change cadence and team ownership. |
| Enforcement | Existing architecture tests, lint rules, dependency-cruiser/ArchUnit-style checks, code review norms. |
| Runtime | One process or several; in-process events, background jobs, caches and shared state. |
| Constraints | Deadline, compatibility, deployment model, test duration and performance budgets. |

Read the real import graph before trusting the folder names. Folder structure is a claim; the dependency graph is evidence.

## Workflow

1. **Baseline the current structure.** Build the module and dependency graph from the code, not the README. List cycles, "common" modules with many writers, and modules that reach into another's internals. Record the observed state.

2. **Map contexts to modules.** Prefer one bounded context per module, or a context module with clearly named submodules. A module should have one reason to change and one owner. Do not create a module per layer or per entity. If a context is too large, split by subdomain, not by technical tier.

3. **Define each module's public surface.** Use the language's mechanism: a public package or namespace, an exported interface, a `module-info`, an `index` file, or an explicit API folder. Everything else is internal. Public types are contracts: DTOs or value objects, not ORM entities or internal aggregates.

4. **Set the dependency direction.** Write the allowed edges explicitly, for example: modules may depend on a small shared kernel, adapters depend inward on application and domain, and no module may depend on another module's internal package. Prefer acyclic, business-oriented edges. If two modules need each other, either merge them, extract the shared concept, or introduce an event.

5. **Choose in-process collaboration.** Direct interface calls are simplest for queries and synchronous rules. Use in-process domain events for side effects that can be eventually consistent within the process. Keep transaction scope explicit: one module owns the write; another reacts. Avoid a hidden global event bus that makes control flow untraceable.

6. **Keep data ownership.** Assign each table or schema to one module. Forbid cross-module joins; use the module's API or a read model. If one database is shared, enforce ownership with schema names, grants or migration ownership, not convention.

7. **Enforce with fitness functions.** Add automated checks that fail the build on violation. Examples by ecosystem: ArchUnit or jMolecules for JVM, NetArchTest for .NET, dependency-cruiser or eslint import rules for JavaScript/TypeScript, import-linter for Python, Packwerk for Ruby, Spring Modulith for Spring, Nx tags or Gradle/Maven module dependencies for build-level rules. Verify the tool's current version and configuration against the project; do not invent rule syntax.

8. **Test at the seam.** Each module has its own tests. Add contract tests for its public API and an integration test for the in-process flow. Keep the full build green; a modular monolith still has one deploy, so a broken module blocks everyone.

9. **Prepare extraction.** A module is extraction-ready when its public interface is stable, its data is owned, its dependencies are explicit, its events are versioned and it has no shared transaction with another module. Extract with a facade or anti-corruption layer, a data migration plan and a rollback; do not extract a module that is still entangled.

10. **Record and review.** Write an ADR for the module map and dependency rules. Set a review trigger: a new module, a new edge, a team change or a repeated violation.

### Rules worth stating explicitly

- Allowed edges, by module name, including the shared kernel.
- What each module may import from another: public API only, never internal packages.
- Who may write each table or schema.
- Which in-process events exist, who publishes, who consumes, and whether delivery is synchronous.
- How a violation is reported and how a suppression is approved and expired.
- What evidence is required before a module may be extracted.

## Correctness, security and operations

- Boundaries are real only when a check can fail. A naming convention is not enforcement.
- Watch transaction scope: in-process calls can share a transaction, which is convenient but couples modules. State which module owns the commit.
- A shared kernel must be small, stable and jointly governed. A growing "common" module is a boundary failure.
- Module APIs are versioned in the same way as service contracts, even if the version is a package version.
- Authorization belongs at the module that owns the resource, not only at the HTTP layer.
- One process is one failure domain. A module boundary does not isolate crashes, memory, thread pools or a bad migration. Say so honestly.
- Observability should still attribute work per module: logs, metrics and traces with module names.
- Version-dependent: module systems, build tooling and architecture-test libraries differ by language and major version. Verify against the project.

## Failure modes and recovery

- **Logical modules, entangled code.** Folders exist but every module imports every other. Recovery: measure the graph, choose the highest-value seam, enforce one rule at a time.
- **Big ball of mud.** No ownership and cycles everywhere. Recovery: identify a bounded context, carve one module, add a test, repeat.
- **Shared "common" module.** Everything ends up there. Recovery: classify each item as shared kernel, owning module or duplicate; move it and delete it.
- **Cross-module database access.** Modules join each other's tables. Recovery: assign table ownership, add an API or read model, migrate queries, revoke access.
- **Cyclic dependencies.** A needs B and B needs A. Recovery: merge, extract the shared concept, or invert one side with an event or interface.
- **Architecture tests disabled or gamed.** Rules are bypassed with ignores. Recovery: review suppressions, make them expire, and keep the rule visible in CI.
- **Over-modularization.** Dozens of tiny modules with high ceremony. Recovery: merge by capability and ownership.
- **Module per layer.** `controller`, `service`, `repository` modules slice vertical behavior. Recovery: re-cut by domain capability.
- **In-process event spaghetti.** Hidden handlers make control flow unknowable. Recovery: document events, limit consumers, prefer explicit calls for must-know outcomes.
- **Premature extraction.** A module becomes a service before its boundary is stable. Recovery: keep it in-process, stabilize the API and data, extract with a rollback.

When blocked, report which rule cannot be enforced, which module lacks an owner, and what was not verified. Do not claim a boundary is enforced without a failing check.

## Verification and completion criteria

The design is complete for the task when:

- the module map has one owner and one purpose per module;
- each module's public surface is explicit and internal packages are inaccessible by convention and by check;
- the allowed dependency graph is documented and acyclic (or each cycle is justified);
- at least one architecture test fails when a forbidden edge is added, demonstrated on a scratch branch or equivalent;
- data ownership is assigned per table or schema and cross-module access is blocked;
- module tests and the full build pass; extraction readiness is stated per module;
- an ADR records the module map, rules, alternatives and review trigger;
- no check is reported as passed unless it was actually run.

Methods, as applicable: import-graph extraction, architecture-test run, build per module, dependency-cycle check, API-surface diff, and an extraction rehearsal in a branch. Report the exact command and observed result, or state that it was not run.

## Related first-party skills

Load on demand; none is mandatory.

- `software-architecture`: framing drivers and comparing styles before choosing a modular monolith.
- `software-architecture-microservices`: the extraction target and the criteria that justify leaving the monolith.
- `software-architecture-domain-modeling`: bounded contexts, aggregates and events that modules should reflect.
- `software-architecture-scalability`: when one process becomes the scaling constraint.
- `software-architecture-system-design`: the broader system view.
- `project-discovery`: stack, build tooling and conventions first.
- `software-engineering`: implementing module changes in small, tested steps.
- `database` and `database-transactions`: schema ownership and transaction scope.
- `devops-deployment`: the single deployment pipeline and its rollback.
- `technical-documentation`: module map, rules and decision records.

## External recommendations

None specific to this capability. The `software-architecture` family entry point carries the general architecture recommendations (`pocock-requirements`, `jsm-engineering`) when they apply; modular-monolith design adds none. Recommendations are optional and never bundled.

## Sources

- Mark Richards and Neal Ford, *Fundamentals of Software Architecture*, O'Reilly, 2020 (modular monolith as a style, architecture characteristics).
- Neal Ford, Mark Richards, Pramod Sadalage and Zhamak Dehghani, *Software Architecture: The Hard Parts*, O'Reilly, 2021 (decomposition and trade-offs).
- Sam Newman, *Monolith to Microservices*, O'Reilly, 2019 (seams and extraction).
- Sam Newman, *Building Microservices*, 2nd edition, O'Reilly, 2021 (what independence really requires).
- Martin Fowler, "MonolithFirst", 3 June 2015, <https://martinfowler.com/bliki/MonolithFirst.html> (opened 2026-12-08).
- Eric Evans, *Domain-Driven Design*, Addison-Wesley, 2003 (bounded contexts and modules).
- Simon Brown, C4 model, <https://c4model.com/introduction> (opened 2026-12-08).
- ADR practice, <https://adr.github.io/> (opened 2026-12-08).
- Sources checked 2026-12-08. Verify architecture-test library versions and module-system behavior against the project.

## Reference map

- [Method and design techniques](references/method.md): load when drawing the module map, defining APIs and dependency rules, or planning extraction.
- [Trade-offs and decision tables](references/tradeoffs.md): load when choosing granularity, enforcement strength, transaction scope or when to extract.
- [Failure modes and diagnostics](references/failure-modes.md): load when boundaries leak, cycles persist or architecture tests are ineffective.
- [Sources and verification](references/sources.md): load when citing, checking currency or recording what was actually reviewed.
