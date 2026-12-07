# Backend architecture implementation guide

## When to load this reference

Load when you must choose a dependency rule, pick a seam, configure an architecture check, or sequence a multi-deployable split without changing routes or data behavior. The SKILL.md states the rules; this file supplies concrete patterns and commands.

## Classify before changing

| Module | Owns | May import | Evidence |
|---|---|---|---|
| Domain | Entities, value types, invariants, pure policy | Domain types, standard library, injected ports | Tests run without a server, database or network |
| Application | Use cases, transaction boundary, authorization decision, orchestration | Domain, ports, transaction abstraction | One public use-case function per operation |
| Adapter | Framework, driver, provider, serialization | Ports, its own framework or driver | No other adapter imports it |
| Composition root | Wiring, configuration, lifecycle | Everything | Imported by the entrypoint only |

A module that fits no row is either a shared kernel or an unclassified layer. Name it before enforcing a rule.

## Dependency-rule patterns

| Pattern | Rule | Detect a violation |
|---|---|---|
| Pure domain | Domain imports no framework, ORM, driver or vendor SDK | Domain test pulls in the server or a database |
| Port ownership | The application layer defines the interface it needs; the adapter implements it | The port lives in the adapter package |
| Inward mapping | Transport maps request to command; adapter maps row to domain type | A `Request`, `Row` or SDK payload appears in a domain signature |
| Composition only at the root | Only the entrypoint constructs concrete adapters | A domain module imports a singleton client |
| One writer per data set | A table has one owning module | Two modules write the same table |
| Acyclic modules | The import graph has no cycle | `madge --circular` or the architecture check reports one |
| Published contract | Cross-module imports use the public entry, not a deep path | `src/modules/order/internal/...` imported elsewhere |

Type-only imports still couple the build and the architectural rule. If a framework type is needed for metadata, keep it on the adapter type and map at the boundary.

## Seam selection

Choose the smallest seam that removes a real coupling. A seam with one implementation that only forwards is ceremony.

| Coupling | Preferred seam | Avoid |
|---|---|---|
| Vendor SDK called from a use case | Outbound port with the operations the use case needs | A generic wrapper mirroring the whole SDK |
| HTTP request object in application code | Command/query DTO mapped by the controller | Passing `req` or a framework context inward |
| ORM entity in a response or domain type | Mapper to a domain type or response DTO | Serializing the entity and hiding fields later |
| Clock, random or ID generation in domain | Injected clock and ID ports | Mocking the global `Date` in every test |
| Multi-step write in a controller | Application service that owns the unit of work | Repository that commits per call |
| Deep import across modules | Published contract with an explicit type | A shared "common" package that grows without owner |
| Legacy provider model | Anti-corruption translator at one boundary | Letting provider fields spread through the domain |

Test a seam by running the domain and application tests with no server, no database and no credential. If they still need one, the seam is in the wrong place.

## Architecture-check configuration

Use the tool the repository already has; add one only when no check exists. The rule must fail on a real violation and pass on an allowed edge.

**dependency-cruiser (JavaScript/TypeScript)**

```js
// .dependency-cruiser.cjs
module.exports = {
  forbidden: [{
    name: 'domain-stays-pure',
    severity: 'error',
    from: { path: '^src/domain' },
    to: { path: '^(src/(http|adapters|composition)|node_modules/(express|@prisma|stripe))' }
  }],
  options: { doNotFollow: { path: 'node_modules' }, tsPreCompilationDeps: true }
};
```

Run `pnpm exec dependency-cruiser src --config .dependency-cruiser.cjs`. Add a fixture directory with one known violation and confirm the command exits non-zero.

**Import Linter (Python)**

```ini
[importlinter]
root_packages = myapp

[importlinter:contract:layers]
name = Layered architecture
type = layers
layers =
    myapp.api
    myapp.application
    myapp.domain
```

Run `lint-imports`. The layers contract rejects an upward import from domain to application or API.

**ArchUnit (JVM)**

```java
@AnalyzeClasses(packages = "com.example")
class ArchitectureTest {
  @ArchTest
  static final ArchRule domain_is_pure =
      noClasses().that().resideInAPackage("..domain..")
          .should().dependOnClassesThat()
          .resideInAnyPackage("..web..", "..persistence..");
}
```

**ESLint (per-directory override)**

```json
{
  "overrides": [{
    "files": ["src/domain/**/*.ts"],
    "rules": {
      "no-restricted-imports": ["error", {
        "patterns": [{ "group": ["express", "@prisma/*", "stripe"], "message": "Domain must stay framework-free" }]
      }]
    }
  }]
}
```

Validate the rule itself: introduce the forbidden edge in a throwaway branch, confirm failure, revert. A rule that has never failed is not a check.

## Behavior preservation

Before inverting a dependency:

- [ ] A characterization test covers the route, status, payload and side effect.
- [ ] The current request trace is recorded, including one failure path.
- [ ] Public routes, DTO field names and error codes are frozen for the change.
- [ ] The transaction owner is identified; the change does not move it accidentally.
- [ ] A rollback is a revert of code plus rule, with no data migration.
- [ ] The diff contains no unrelated rename or formatting sweep.

After the change:

- [ ] The same characterization test passes unchanged.
- [ ] The architecture check fails on the old edge and passes on the new one.
- [ ] Domain and application tests run without the server and database.
- [ ] The route contract is compared before and after with a request or snapshot.
- [ ] The unexercised runtime path is named, not implied covered.

## Multi-deployable split sequence

| Step | Change | Evidence | Rollback |
|---|---|---|---|
| 1 | Characterize the path and inventory process-local state | Trace plus state table | None needed |
| 2 | Extract the module behind a port inside one deployable | Architecture check passes; behavior unchanged | Revert code |
| 3 | Make state shared: sessions, cache, locks, uploads | Two replicas behave identically | Restore old store |
| 4 | Run the module as a separate process sharing the contract | Contract tests pass in both processes | Route traffic back |
| 5 | Move data ownership with expand/contract and backfill | Old and new versions read/write together | Keep old writer until backfill verified |
| 6 | Canary traffic behind a flag; watch errors and latency | Canary metrics within baseline | Flip the flag |
| 7 | Remove the old path after the rollback window | No traffic to old path; backups retained | Restore from backup if data moved |

Do not combine steps 4, 5 and 6 in one release. A distributed monolith is the usual result of skipping step 3 or 5.

## Split readiness checklist

- [ ] No process-local session, cache, lock or upload is required by the moved module.
- [ ] The module owns its writes; shared tables have a named owner and a migration plan.
- [ ] The contract is versioned and both sides can run during the deploy window.
- [ ] Service-to-service authentication and authorization are defined.
- [ ] Timeouts, retries and idempotency exist for the new network hop.
- [ ] Logs, metrics, dashboards, alerts and on-call ownership exist for the new unit.
- [ ] A rollback or traffic-flip path is rehearsed.
- [ ] The team can operate one more deployable; otherwise keep the modular monolith.

## Reporting the change

State the edge removed, the rule, the seam, the commands run, the behavior intentionally unchanged, the paths not exercised and the rollback.

## Sources

- The Twelve-Factor App, *Codebase*, *Dependencies* and *Processes*, last updated 2017. Accessed 2026-12-07.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, Addison-Wesley, 2002 — Layered Architecture, Data Transfer Object, Unit of Work. Accessed 2026-12-07.
- Martin Fowler, "Presentation Domain Data Layering", 2015-08-26. Accessed 2026-12-07.
- Martin Fowler, "Strangler Fig", updated 2024-08-22. Accessed 2026-12-07.
- dependency-cruiser documentation — <https://github.com/sverweij/dependency-cruiser>. Accessed 2026-12-07.
- Import Linter documentation — <https://import-linter.readthedocs.io/en/stable/>. Accessed 2026-12-07.
- ArchUnit User Guide — <https://www.archunit.org/userguide/html/000_Index.html>. Accessed 2026-12-07.
- Madge — <https://github.com/pahen/madge>. Accessed 2026-12-07.
