# Data lifecycle

## When to load this reference

Load when deciding where test data lives, how it is cleaned up, how to detect drift after a migration, when a golden file is appropriate, or how to generate a large dataset without mixing it into functional fixtures. Factory shape is in [factories](factories.md); privacy is in [privacy](privacy.md).

## 1. Scoping models

| Model | Isolation | Speed | Use when |
|---|---|---|---|
| In-memory only | Perfect | Fastest | Unit and component tests |
| Transaction rollback per test | High, unless code commits independently | Fast | Integration tests with a single connection |
| Schema per worker | High | Medium | Parallel integration tests with DDL |
| Container per suite or worker | Highest | Slow start | Real engine behavior with full isolation |
| Per-run namespace in a shared database | Medium | Fast | E2E and API tests with run-scoped keys |
| Shared fixed database | None | Fast | Avoid; causes order dependence |

Provisioning mechanics belong to `testing-integration`. This reference decides what data is created, how it is keyed and how it is removed.

## 2. Lifecycle phases

1. **Provision.** Start the store and apply migrations at the version under test.
2. **Seed reference data.** Insert only stable, non-personal values such as countries, currencies or roles.
3. **Create test data.** Build the graph the test reads, scoped to the run and worker.
4. **Exercise.** The test mutates only its own namespace.
5. **Assert.** Check persisted state and visible outcomes within the same scope.
6. **Clean up.** Delete created records in dependency order, or destroy the environment.
7. **Verify.** Confirm no residue and no damage to reference data.

Each phase should be observable. If cleanup fails, the next run should still be able to create its own namespace.

## 3. Reference data versus test data

| Type | Mutability | Ownership | Storage |
|---|---|---|---|
| Reference | Read-only during a run | Product or data owner | Versioned seed, committed or generated |
| Test-created | Mutable by the creating test | Test suite | Created per run, cleaned up |
| Golden | Read-only expected output | Test owner | Committed file with review rule |
| Volume | Generated, disposable | Test or performance owner | Generated artifact, not committed |

Do not let a test mutate reference data. If a scenario needs a changed country or role, create a test-owned copy and clean it up.

## 4. Cleanup order

Delete in reverse dependency order:

1. join rows and child records;
2. dependent business records;
3. parent records;
4. the tenant or user;
5. uploaded files and object-store prefixes;
6. sessions, tokens and cache entries.

Rules:

- Delete only records whose key carries the run or worker id.
- Do not truncate a table that contains reference data or another suite's rows.
- Respect soft deletes: a row may remain and still affect queries unless the application filters it.
- Do not disable foreign keys to force a delete; fix the order or the cascade.
- Make cleanup idempotent so a retry after a partial failure succeeds.
- Verify the result with a scoped count, not by assuming the delete worked.

## 5. Crash and retry behavior

- A failed setup must not leave partial data that breaks the next run; use a unique run namespace so residue is isolated.
- A failed test should still attempt cleanup in the appropriate hook, without masking the original failure.
- A retried test must be safe to run twice: unique keys per attempt or idempotent creation.
- A canceled CI job may skip cleanup; prefer disposable environments or a TTL sweeper for orphaned namespaces.
- Record the run id so orphaned data can be found and removed.

## 6. Drift

Drift is any difference between the fixture data and the schema or production shape it claims to represent.

| Drift | Symptom | Detection |
|---|---|---|
| New required column | Seed insert fails after migration | Apply migrations to a clean database, then validate seeds |
| New enum value | Fixture uses a value the product no longer accepts | Schema or validation check |
| Changed constraint | Factory creates a row production would reject | Create through validation in CI |
| Renamed field | Fixture silently ignores or misroutes data | Schema validation, not only "insert succeeded" |
| New relationship | Orphan rows or missing joins | Referential-integrity check |
| Changed default | Test passes for the wrong reason | Assert the behavior, not only the insert |
| Production shape change | Test data no longer represents real distributions | Reviewed sample of production shape, not content |

Run a fixture validation job after migrations. A seed that silently skips a new required column is worse than a failing one because it hides the divergence.

## 7. Golden and snapshot files

Golden files are appropriate when:

- the output is large and structured, and a full diff is reviewable;
- the exact serialization is part of the contract;
- the file is small enough to read in review;
- the update procedure requires a reviewer and a reason.

They are risky when:

- the output is nondeterministic or timestamped;
- the file is huge and nobody reads the diff;
- a broad update command accepts all changes at once;
- the snapshot absorbs a regression that a targeted assertion would have caught.

| Rule | Detail |
|---|---|
| Ownership | A named team or file owner |
| Size | A limit that keeps review practical |
| Update | Regenerate, inspect the diff, explain the change |
| Determinism | Normalize timestamps, IDs and ordering before comparison |
| Scope | One behavior per file; do not snapshot an entire page by default |
| Review | Treat an unexplained change as a failure |

For behavior, prefer explicit assertions over a snapshot. Use a snapshot only when the full serialized output is genuinely the contract.

## 8. Volume datasets

Functional fixtures and volume datasets have different goals.

| Dataset | Goal | Characteristics |
|---|---|---|
| Functional | Correct behavior on a small graph | Tiny, readable, committed or generated quickly |
| Migration | Realistic shape and edge cases | Versioned, reproducible, moderate size |
| Performance | Distribution and volume | Generated, disposable, separate from functional fixtures |
| Analytics | Shape for a downstream job | Governed; not a test fixture unless de-identified |

Generate volume with a deterministic script and a seed; do not commit gigabytes. Keep the load dataset out of the functional test path so a correctness run does not pay for volume it does not read.

## 9. Storage and repository hygiene

- Generate large data; commit only small, reviewed fixtures.
- Keep fixture files next to the tests that own them.
- Do not commit database dumps, backups or artifacts.
- Use a `.gitignore` rule for generated datasets and artifact directories.
- Scan for personal data and secrets before committing.
- Record the generator command and version in the fixture directory.
- Delete retired fixtures; dead files confuse ownership and hide drift.

## 10. Lifecycle checklist

- [ ] Each data type has an owner and a mutability rule.
- [ ] Reference data is read-only and versioned.
- [ ] Test data is scoped by run and worker.
- [ ] Cleanup is ordered, idempotent and verified.
- [ ] Orphaned namespaces can be found and removed.
- [ ] Fixtures are validated against the migrated schema.
- [ ] Golden files have an owner, size limit and review rule.
- [ ] Volume datasets are generated, versioned and separate.
- [ ] No dump, personal data or secret is committed.

## Sources

- PostgreSQL, *Transactions* and *Constraints* (isolation and referential actions; version-dependent; checked 2026-12-07): https://www.postgresql.org/docs/current/tutorial-transactions.html
- Vitest, *Snapshot* (snapshot ownership and update behavior; verify the installed major; checked 2026-12-07): https://vitest.dev/guide/snapshot
- Testcontainers, *Getting Started Guides* (container lifecycle and cleanup; checked 2026-12-07): https://testcontainers.com/guides/
- NIST, *SP 800-188* (de-identification and dataset documentation; checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/188/final
