# Backend architecture failure modes

## When to load this reference

Load when a structural change produced a cycle, a partial write, a leaked ORM object, a rule that no longer matches reality, or a split that behaves like a distributed monolith. Each entry gives the signal, the cause, the recovery and the evidence that the fix holds.

## Triage order

1. **Confirm the change set.** Compare the branch with the last known-good commit; architecture failures usually arrive with a move, not alone.
2. **Reproduce the behavior.** Run the failing route, the transaction failure case or the two-replica scenario before editing types.
3. **Find the illegal edge.** Use the import graph, not intuition; name the file and the import.
4. **Fix the rule or the code, not the check.** Suppressing a violation moves the failure into production.
5. **Prove with a fixture and a behavior test.** The old edge must fail; the preserved route must pass.

## Failure catalogue

| Failure | Signal | Likely cause | Recovery | Proof |
|---|---|---|---|---|
| Cycle after extraction | Import graph or check reports a cycle; build order becomes unstable | Shared contract left in the higher module, or modules split too finely | Move the contract down to a module both may import, or merge the over-split pair; no registry escape hatch | `madge --circular` clean; both module tests pass |
| Transaction drift | Partial write under forced adapter failure; commit per repository call | Repository or adapter owns commit; unit of work removed during extraction | Restore the unit of work at the application boundary; adapters join, never commit | Kill the process between writes; neither write persists |
| Entity leak | Lazy-loading error, session-bound serialization, domain test needs a database | ORM entity used as the domain type or response DTO | Map row to domain type inside the adapter; map result to DTO at the edge | Domain test runs with no database; response contains only allowed fields |
| Over-layering | Controller, service and repository each only forward one call | Layer added for symmetry, not for policy or an external dependency | Collapse pass-through layers; keep the seam where a real decision exists | Diff removes files without changing the request trace |
| Vacuous rule | Rule passes on a known violation or fails on an allowed edge | Pattern too broad, path typo, or tool not loading the config | Test against a fixture for both allowed and forbidden edges before enforcing | Forbidden fixture fails; allowed fixture passes |
| Rule drift | Check passes locally but CI uses another config or path | Two config files, ignored directory or generated code excluded | Single source for the rule; pin the command in CI; document exclusions | CI log shows the same command and a failing fixture |
| Shared mutable kernel | Two modules change the same types for different reasons; merge conflicts repeat | Common package with no owner and no contract | Split by capability, publish a narrow contract, or merge the modules | Each module test compiles independently |
| Framework leak through metadata | Domain imports the framework only for a decorator or type | Decorator placed on the domain type instead of the adapter | Move metadata to the adapter; map at the edge; keep the domain plain | Domain package has no framework dependency in the manifest or lockfile |
| Authorization relocation | Policy appears in a repository, gateway only, or client | "Centralize" refactor without a trust-boundary review | Return the decision to the application edge; keep deny-by-default; add allowed and denied tests | Forbidden read and write fail server-side; allowed path succeeds |
| Big-bang split | One release moves code, data and traffic with no rollback | Impatience or a deadline treated as a design input | Return to seams, characterization tests and one step per deploy | Each step has a revert and a traffic flip |
| Distributed monolith | Separate deployables share a database, release train or synchronous chain | Split by code only; data and contract ownership unchanged | Either restore one boundary or complete data and contract separation | Independent deploy with no lockstep release; contract tests pass |
| Premature split | Coordination cost rises; two teams wait on one contract | Independent scaling or failure isolation was assumed, not measured | Merge back to a modular monolith until a driver is proven | One deployable passes the same load and reliability target |
| Unsafe data move | Backfill and new writer disagree; dual writes appear | Expand/contract skipped; old writer still active | Stop writes, restore from backup, redo with a dual-read window | Reconcile counts between old and new stores |
| Test seam in the wrong place | Domain test still needs a server, clock or credential | Port defined around the framework rather than the policy | Move the port to the use case's actual need; fake the smallest dependency | Domain test runs with pure fakes and no network |

## Detection commands

```bash
madge --circular --extensions ts src
pnpm exec dependency-cruiser src --config .dependency-cruiser.cjs
lint-imports
./gradlew archTest
git diff --stat main...HEAD
```

For a transaction, add a failure injection between the two writes rather than reading the code. For a split, run two replicas and exercise session, cache, lock and upload paths. For a data move, compare row counts and checksums per key range before cutting traffic.

## Recovery order

1. **Revert the unsafe step.** A layering revert is a code revert; a data move needs a restore, not a forward patch.
2. **Restore the transaction owner.** If a write path is partially committing, stop traffic to it before repairing.
3. **Restore the authorization point.** If policy moved, put the check back at the application edge and add the denied test.
4. **Fix the illegal edge.** Move the contract down or merge modules; do not add a global registry, service locator or `common` dumping ground.
5. **Repair the rule.** Add allowed and forbidden fixtures; run the same command CI runs.
6. **Re-run behavior evidence.** Characterization test, route trace and domain-without-server test.
7. **Record.** The edge removed, the rule, the rollback, the unexercised paths and the residual coupling.

## Stop conditions

Stop and report rather than proceeding when:

- the framework or runtime version is unknown and module resolution or DI behavior depends on it;
- the transaction owner cannot be identified before moving a write path;
- authorization policy would move and no trust-boundary review is available;
- the data move has no backup, reconciliation query or rollback window;
- a production credential or live traffic would be needed to verify the change;
- the only evidence is a type-check while the risk is runtime behavior.

## Rollback of a layering change

A pure dependency inversion rolls back with `git revert` plus the architecture rule. A change that also moved a transaction, a data owner or an authorization check is not pure: its rollback must restore the old write path, the old reader or the old policy and then verify with the same failure test. State which kind of change you made before claiming a rollback exists.

## Reporting a blocked result

State the observed signal, the missing fact, the decision it blocks, the safest temporary posture and the smallest next step. Example: "Blocked on transaction ownership: the repository commits per call, so extracting the adapter would split the write. Temporary posture: keep the current call path. Next step: confirm who opens the unit of work and add the forced-failure test."

## Sources

- Martin Fowler, *Patterns of Enterprise Application Architecture*, Addison-Wesley, 2002 — Unit of Work, Data Transfer Object and Layered Architecture. Accessed 2026-12-07.
- Martin Fowler, "Bounded Context", 2014-01-15. Accessed 2026-12-07.
- Martin Fowler, "Strangler Fig", updated 2024-08-22. Accessed 2026-12-07.
- The Twelve-Factor App, *Processes* and *Disposability*, last updated 2017. Accessed 2026-12-07.
- OWASP ASVS 5.0.0, published 2025-05-30 — authorization verification. Accessed 2026-12-07.
- dependency-cruiser documentation — <https://github.com/sverweij/dependency-cruiser>. Accessed 2026-12-07.
- Import Linter documentation — <https://import-linter.readthedocs.io/en/stable/>. Accessed 2026-12-07.
- ArchUnit User Guide — <https://www.archunit.org/userguide/html/000_Index.html>. Accessed 2026-12-07.
- Google SRE, *Site Reliability Engineering*, O'Reilly, 2017 — cascading failures from shared dependencies. Accessed 2026-12-07.
