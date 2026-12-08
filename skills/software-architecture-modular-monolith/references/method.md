# Method and design techniques

## When to load this reference

Load when you are drawing or repairing a module map, defining a module API and dependency rules, choosing an enforcement mechanism, or planning an extraction. The main skill states the workflow; this file supplies the procedure and decision detail.

## 1. Read the real structure

1. Extract the import graph from source (not folder names). Many ecosystems have a tool or a simple script.
2. Collapse it to module level using the intended module map.
3. Mark cycles, fan-in, fan-out and edges into another module's internal packages.
4. Compare with the build graph and with team ownership.
5. Record the baseline in an ADR or a working note: modules, edges, cycles, shared code, owners.

If you cannot produce the graph, you cannot claim a boundary is enforced.

## 2. Map bounded contexts to modules

For each bounded context (see `software-architecture-domain-modeling`):

- does it have its own language and rules?
- does it own data?
- does it have a change cadence or owner?
- is it large enough to justify a module, small enough to understand?

Mapping options:

| Option | Use when |
|---|---|
| One context, one module | Default; clear ownership and API |
| One context, several submodules | The context is large but one team owns it |
| Several small contexts, one module | They share an owner and change together |
| Shared kernel module | A small, stable, jointly governed subset |

Avoid a module per layer, a module per entity, and a "utils" module with no owner.

## 3. Define the public API

- Expose a narrow package or namespace: commands, queries, DTOs, events and stable value types.
- Keep aggregates, ORM entities, repositories and internal services private.
- Return DTOs or value objects, not persistence entities, across the boundary.
- Version the API with the package version; document breaking changes.
- Test the API from outside the module, as a consumer would.

A useful check: can another module do its job without importing anything from `internal`? If not, the API is incomplete.

## 4. Set dependency rules

Common directions:

- **Domain at the center**: domain modules do not depend on infrastructure, frameworks or delivery.
- **Adapters inward**: web, messaging and persistence adapters depend on application and domain.
- **Business modules peer-to-peer through APIs**: no module reaches into another's internals.
- **Shared kernel only**: a small, stable module that everyone may use and that has strict review.
- **No cycles**: a cycle is either a missing concept or two modules that should be one.

Write the rules as a table of allowed edges. State the rationale for each exception and give it an expiry.

## 5. Enforce with fitness functions

| Ecosystem | Example tools | Rule style |
|---|---|---|
| JVM | ArchUnit, jMolecules, Spring Modulith | Package dependency, layering, cycles, annotations |
| .NET | NetArchTest, solution/module references | Namespace dependency, layering |
| JavaScript/TypeScript | dependency-cruiser, ESLint import rules, Nx tags | Import graph, tag-based edges, cycles |
| Python | import-linter | Layers, forbidden imports, independence |
| Ruby | Packwerk | Package privacy and dependency |
| Build level | Gradle/Maven modules, workspace packages | Only declared dependencies are on the classpath |

Verify the current tool version and syntax against the project; do not paste a rule from memory. A good rule set is small, fast, readable and fails with a message that names the module and the fix.

Demonstrate enforcement: add a forbidden import on a scratch branch, run the check, observe the failure, then remove it. Without that evidence the rule is only configuration.

## 6. Transactions and in-process events

- One module owns the write and the transaction boundary. State which module commits.
- If another module must react, publish an in-process event after the commit, or use an outbox when the reaction must survive a crash.
- Avoid a hidden global event bus: list publishers and consumers, and make ordering explicit.
- A synchronous interface call inside one transaction couples the modules' availability and latency; decide deliberately.
- For must-know outcomes, prefer an explicit return value over an event.

## 7. Data ownership

- Assign each table or schema to one module.
- Forbid cross-module joins; provide a query API or a read model.
- If one database is shared, use schema names, database users and grants, and migration ownership per module.
- A module's migrations are its own; a coordinated migration is a coupling signal.
- Backups and restores are still whole-database operations in a monolith; document the restore path.

## 8. Extraction readiness

A module may be extracted when:

- its public API is stable and used only through that API;
- it owns its data and migrations;
- its dependencies are explicit and few;
- its events are versioned and its consumers known;
- it has no shared transaction with another module;
- it has its own tests and an owner;
- a rollback exists.

Extraction sequence: add a facade, run the module in-process behind it, move data with a synchronization and reconciliation plan, shadow or compare, cut over behind a flag, keep the monolith path until evidence is sufficient, then delete.

## 9. Repairing a big ball of mud

1. Pick one bounded context with a clear owner and value.
2. Freeze new cross-module imports into it.
3. Extract its API, move internals behind it.
4. Add one architecture test for that seam.
5. Migrate callers one at a time.
6. Repeat with the next context.

Do not attempt a full re-modularization in one change. Incremental seams with tests are the only reliable path.
