# Failure modes, diagnosis and recovery

## When to load this reference

Load when a modular monolith is not delivering its boundaries: modules leak, cycles persist, architecture tests do not protect anything, or an extraction keeps stalling.

## 1. Logical modules, entangled code

- **Symptom**: folders exist, but every module imports every other; the graph is a mesh.
- **Confirm**: extract the import graph; count edges into `internal` packages.
- **Recovery**: choose one high-value seam, freeze new imports, define its API, migrate callers, add one test, repeat.

## 2. Big ball of mud

- **Symptom**: no ownership, cycles everywhere, every change touches many packages.
- **Confirm**: cycles, fan-out, and files changed together in version history.
- **Recovery**: pick a bounded context with an owner; carve one module with tests; do not attempt a full rewrite.

## 3. Shared "common" module

- **Symptom**: `common` or `utils` grows without limit and everyone edits it.
- **Confirm**: list its contents and their owners; classify each item.
- **Recovery**: move each item to its owning module, keep only a small governed shared kernel, or duplicate deliberately.

## 4. Cross-module database access

- **Symptom**: module A queries module B's tables; a schema change breaks A.
- **Confirm**: database logs, grants and grep for table names across modules.
- **Recovery**: assign ownership, expose a query API or read model, migrate callers, revoke grants.

## 5. Cyclic dependencies

- **Symptom**: A needs B and B needs A; build tools struggle; changes bounce between modules.
- **Confirm**: the graph; the cycle is evidence, not an opinion.
- **Recovery**: merge if they change together, extract the shared concept into a third module, or invert one side with an interface or event.

## 6. Architecture tests disabled or gamed

- **Symptom**: rules are suppressed, ignored with broad patterns, or skipped in CI.
- **Confirm**: count suppressions and their age; check that the rule runs on the main pipeline.
- **Recovery**: make suppressions explicit, reviewed and expiring; demonstrate a failing rule on purpose.

## 7. Over-modularization

- **Symptom**: dozens of tiny modules, heavy ceremony, most modules have one class.
- **Confirm**: modules per owner and imports per module.
- **Recovery**: merge by capability and ownership; keep splits only where they buy independence.

## 8. Module per layer

- **Symptom**: `controller`, `service`, `repository` modules; a feature change spans all of them.
- **Confirm**: trace one feature across the graph.
- **Recovery**: re-cut by domain capability; keep layers inside a module.

## 9. Hidden in-process event bus

- **Symptom**: a side effect appears with no visible caller; ordering is unpredictable.
- **Confirm**: list publishers and consumers; try to trace one outcome.
- **Recovery**: document events, limit consumers, use explicit calls for must-know results, and consider an outbox for durable reactions.

## 10. Shared transaction across modules

- **Symptom**: modules are logically separate but share one transaction and one lock; a failure in one rolls back another.
- **Confirm**: inspect the commit boundary and repository usage.
- **Recovery**: assign the write to one module; react after commit; redesign the boundary if consistency truly spans both.

## 11. One process, one failure domain

- **Symptom**: the team believes module boundaries provide fault isolation; a memory leak or bad migration takes everything down.
- **Confirm**: a single process, single deployment, shared resources.
- **Recovery**: say so explicitly; add resource limits and observability; extract only where isolation is truly needed.

## 12. Premature extraction

- **Symptom**: a module becomes a service before its API and data are stable; constant cross-service changes.
- **Confirm**: how often has the boundary moved? Is there an owner and a rollback?
- **Recovery**: keep it in-process, stabilize, then extract with a facade, data plan and rollback.

## Reporting a blocked result

State: which rule cannot be enforced, which module lacks an owner, which check was not run, and what evidence is missing. Never claim a boundary is enforced without a failing check. Never claim an extraction was rehearsed when it was not.
