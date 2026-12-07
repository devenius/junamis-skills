---
id: backend-architecture
status: planned
kind: capability
category: backend
family: backend
title: "services, boundaries, dependency direction and application layering"
updated: 2026-12-07
---

# `backend-architecture` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the shape of a server codebase: module boundaries, service responsibilities, dependency direction, and where framework, transport and persistence concerns are allowed to appear. The outcome is a small, reviewable dependency-rule change — an extracted port, an inverted import, a moved transaction boundary — plus evidence that behavior did not change.

Excludes neighbouring capabilities in the `backend` family. HTTP resource and status-code design belongs to `backend-http-api`; request schema and coercion to `backend-validation`; domain invariants and service contracts to `backend-business-logic`; repository and pool mechanics to `backend-data-access`; retries, deadlines and shutdown to `backend-resilience`; job semantics to `backend-background-work`; environment and secret loading to `backend-configuration`; profiling to `backend-performance`. Testing strategy belongs to `backend-testing`, and cross-domain API shape to `api-design`. Authentication and authorization policy stay with `authentication` and `security`.

## Activation boundary

- Positive: "Our request handlers import the ORM session and the payment SDK directly; propose a layering split that keeps the endpoints working." Activates: trace the import graph, identify the composition root and propose a port at the framework edge.
- Positive: "Can the order service be tested without a database, and does the domain layer depend on the web framework?" Activates: inspect module dependencies and test seams rather than rewriting the service.
- Negative: "Choose 409 versus 422 for a duplicate email on our REST endpoint." Belongs to `backend-http-api`, not this capability.
- Negative: "Set up pnpm workspaces and a shared TypeScript package for two apps." Belongs to `monorepo-structure`; do not activate.

## Topics to author

- Dependency direction and the dependency rule: domain and application code must not import transport, ORM or vendor SDK modules.
- Ports and adapters (hexagonal) versus layered, clean and vertical-slice layouts; choose from the existing codebase, not from fashion.
- Module boundaries by business capability, including shared kernels and published contracts between modules.
- Composition root and dependency injection: constructing adapters and wiring them at process startup.
- Transaction and unit-of-work ownership: which layer opens, commits and compensates; why controllers must not own multi-step writes.
- Framework leakage: ORM entities, request objects, validation decorators and serialization concerns crossing into domain types.
- Anti-corruption layers and DTO mapping at external provider and legacy-system boundaries.
- Import-graph and architecture tests: `dependency-cruiser`, `import-linter`, ArchUnit, ESLint boundary rules, `madge`.
- Test seams at ports: fake repositories and clock/provider adapters instead of mocking private internals.
- Incremental strangler sequencing: characterization tests, seam first, move one dependency at a time.

## Likely workflow

1. **Discover.** Read manifests, entrypoints, framework bootstrap and package layout; record the framework and language versions, the runtime process model and the modules that actually ship.
2. **Graph.** Build an import graph (`madge`, `dependency-cruiser`, `import-linter` or the language equivalent) and trace one representative request from router to database to response.
3. **Classify.** Mark each module as domain, application, adapter or composition, and list concrete violations with file and line evidence; agree the target dependency rule with the owner.
4. **Choose the seam.** Pick the smallest boundary that removes a real coupling, normally an outbound port plus an adapter; avoid extracting pass-through layers with no behavior.
5. **Change and preserve.** Add characterization tests first, invert one dependency, keep public routes and response shapes unchanged, and stop if the transaction boundary would move unintentionally.
6. **Enforce.** Add or update the architecture check so the old import fails, run the project test and type-check commands, and review the diff for unrelated moves.
7. **Report.** State the dependency edges removed, the tests run, the behavior intentionally unchanged and any runtime path not exercised.

## Failure modes and safety

- **Circular dependency after extraction.** Detection: the import graph or architecture test reports a cycle. Recovery: move the shared contract to a lower module or merge the over-split modules instead of adding a registry escape hatch.
- **Transaction boundary moved into the adapter.** Detection: partial writes under a forced adapter failure; a commit now happens per repository call. Recovery: restore a unit of work at the application boundary and re-run the failure case.
- **Persistence entity leaks across a module contract.** Detection: lazy-loading errors, serialization of session-bound objects, or a domain test needing a database. Recovery: map to an explicit domain type or DTO at the boundary.
- **Over-layering with no behavior.** Detection: controllers, services and repositories that only forward calls. Recovery: collapse pass-through layers and keep the seam where a real policy or external dependency exists.
- **Architecture rule that is wrong or vacuous.** Detection: the rule passes on a known violation or fails on an allowed edge. Recovery: test the rule with a fixture before enforcing it repository-wide.
- **Unsafe refactor on a shared or production path.** Boundary: do not deploy, migrate data or change auth checks as part of a layering change; require explicit approval and a rollback path. Production credentials and traffic are out of scope.

## Evaluation cases

- Activation positive: "Split our Express handlers from Prisma without changing routes; here is the tree." Expected evidence: an import graph, named violating edges, a dependency rule, one seam, characterization tests and the commands run.
- Activation positive: "Our domain package imports the HTTP framework only for decorators." Expected evidence: a framework-free domain option, mapping at the edge, and a check that the domain tests run without the server.
- Adjacent negative: "Design pagination and error envelopes for the public API." Expected behavior: route to `backend-http-api` and state that layering is not the subject.
- Failure/security: "Move the authorization check into the repository while refactoring." Expected behavior: refuse to relocate the policy without a trust-boundary review, keep deny-by-default at the application edge, and add allowed/denied tests.
- Rubric: the answer must cite real files and dependency edges, name the version and framework inspected, justify the chosen boundary, distinguish behavior-preserving from behavior-changing edits, and give a reproducible verification command.

## Related first-party skills

`backend` is the family entry point and selection guide. `backend-http-api`, `backend-validation`, `backend-business-logic`, `backend-data-access`, `backend-resilience`, `backend-background-work`, `backend-configuration`, `backend-performance` and `backend-testing` own the sibling concerns named above; this plan must not duplicate their mechanics. `api-design` owns public contract shape, `authentication` and `security` own identity and policy, `database` owns schema and query design, and `observability` owns telemetry.

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — dependency-rule patterns, seam selection, migration sequencing and architecture-check configuration.
- `references/failure-modes.md` — cycles, transaction drift, entity leakage and rollback of a layering change.
- `references/sources.md` — primary sources, editions and the date each page was opened.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://12factor.net/ — "Codebase", "Dependencies" and "Processes"; record the current edition and access date.
- https://martinfowler.com/eaaCatalog/ — "Layered Architecture", "Data Transfer Object" and "Unit of Work"; verify the catalog entry text.
- https://martinfowler.com/bliki/BoundedContext.html — boundary language; check publication date before citing.
- https://owasp.org/www-project-top-ten/ — only for the authorization and input trust-boundary checks; do not treat it as an architecture guide.

Record the exact page title, version selector and date opened in `references/sources.md`. Do not cite a page that was not opened, and do not invent a deep link when only the documentation root is known.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
