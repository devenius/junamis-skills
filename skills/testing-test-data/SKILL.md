---
name: testing-test-data
description: "Design and manage the data tests run on: factories, builders and object mothers, deterministic seeds and clocks, synthetic and privacy-safe fixtures, referential integrity, cleanup, drift detection and golden files. Use when tests share or copy fixtures, when personal data appears in a test environment, when data must be reproducible across parallel workers, or when a production dump is too large to maintain. Does not own provisioning, property-based input generation or privacy policy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: testing
  category: testing-quality
  kind: capability
---

# Test data

Test data is a product of the test suite, not a snapshot of production. It must be reproducible, minimal, privacy-safe and owned like code. Most "flaky" suites are data problems: a shared row, an unrecorded random seed, a clock, a stale seed script, or a fixture that no longer matches the schema. Design the data graph and its lifecycle before adding assertions.

## Purpose and activation

Activate when the task is to:

- build factories or builders for users, tenants, orders or line items;
- replace a large staging or production dump with synthetic fixtures;
- make a failing dataset reproducible with a seed, clock or dataset version;
- isolate data per test or worker so parallel runs stop interfering;
- stop personal or regulated data appearing in fixtures, artifacts or logs;
- clean up records without truncating a shared database;
- detect when fixtures or seeds have drifted from the schema;
- decide whether a golden file or snapshot is appropriate and who reviews it.

Outcome: a classified data source, a factory or seed design with defaults and overrides, deterministic identifiers and relationships, bounded cleanup, privacy evidence and a stated reproducibility command.

## When not to use

- The task is provisioning a database, container or schema per worker: use `testing-integration`.
- The task is generating arbitrary inputs and shrinking a counterexample: use `testing-property`.
- The task is choosing which journeys matter: use `testing-end-to-end`.
- The task is a one-off production export or a data-platform masking job with no test concern: use `security-privacy` or the data platform owner.
- The task is database schema or migration design: use `database` or `database-migrations`; this skill adapts fixtures to the schema.
- The task is defining lawful basis, retention policy or a privacy notice: use `security-privacy`; this skill produces engineering evidence, not legal advice.
- The task is load generation and arrival models: use `testing-load`; this skill supplies a deterministic dataset, not the workload model.
- No approved synthetic source and no privacy classification exist for a production-derived dataset: stop; do not use live customer data to unblock a test.

## Project discovery

Record before choosing a mechanism:

1. **Stores and schema.** Database engine and version, schemas, constraints, defaults, soft deletes, object storage, search indexes and caches that tests read.
2. **Existing data.** Factories, builders, seed scripts, YAML fixtures, SQL dumps, golden files and any production-derived data already in the repository.
3. **Tooling.** Factory or faker library and version, ORM/model layer, migration tool, snapshot tool and test runner hooks.
4. **Isolation model.** Transaction rollback, truncation, schema per worker, container per suite or shared database.
5. **Parallelism.** Worker count, unique key strategy, sequence behavior and known collisions.
6. **Classification.** Which fields are personal, sensitive, regulated or secret; which data-protection guidance applies.
7. **Volume.** Functional fixture size, reference data, and any load or migration dataset.
8. **Acceptance.** The behaviors to prove, required edge cases, cleanup evidence and reproducibility requirement.

If the repository already contains production-derived data, treat that as an incident to remove, not a baseline to extend.

## Workflow

1. **Inventory and classify.** List every data source and mark fields public, internal, personal, sensitive or secret. Record where the data came from.
2. **Choose the mechanism.** Use the table below. Builders for unit tests, factories plus a real database for integration, versioned seeds only for stable reference data.
3. **Design the graph.** Define required relationships, sensible defaults, per-test overrides and named variants. Keep creation explicit where the relationship is the behavior under test.
4. **Guarantee uniqueness.** Derive keys from a run or worker identifier; read generated IDs from the creation result; never assert on auto-increment values.
5. **Make it reproducible.** Seed randomness, inject the clock, fix time zone and locale, record the seed and dataset version, and provide a regeneration command.
6. **Scope and clean.** Create inside the test's transaction, schema or run namespace; otherwise delete only what the test created, in dependency order, and verify no residue.
7. **Verify privacy.** Search fixtures and artifacts for real names, emails, tokens, addresses and identifiers; replace with synthetic values and confirm no production connection is configured.
8. **Detect drift.** Run fixture validation against the migrated schema; fail when a required column, constraint or enum changes.
9. **Report.** State the data source, seed, volume, privacy decision, cleanup evidence and any field that remains production-shaped.

### Mechanism selection

| Mechanism | Realism | Privacy risk | Maintenance | Use when |
|---|---|---|---|---|
| Hand-written literal | Low to medium | Low if synthetic | Low for one case, high at scale | A single meaningful case; expected values |
| Builder (in-memory) | Medium | Low | Low | Unit tests; no persistence |
| Factory (persists) | Medium to high | Low if synthetic | Medium | Integration and E2E setup |
| Object mother | Medium | Low | Medium | A few named, realistic scenarios shared across tests |
| Versioned seed | High for reference data | Depends on content | Low if small | Countries, currencies, roles, permissions |
| Recorded fixture | High at capture time | High | High | A third-party payload with no safe synthetic source |
| Production snapshot | Highest | Unacceptable without de-identification | Very high | Avoid for tests; use a governed analytics copy elsewhere |

A production dump is not a test fixture. It is large, stale, hard to minimize and usually contains personal data.

### Factory design

| Element | Rule |
|---|---|
| Defaults | Valid, minimal and obviously fake; no dependence on global state |
| Overrides | Per-test only for fields the test reads or the behavior requires |
| Traits or variants | Named states such as `suspended`, `past_due`, `admin`; not boolean soup |
| Sequences | Monotonic per run, unique across workers; never asserted directly |
| Relationships | Created on demand with valid foreign keys; allow supplying an existing parent |
| Persistence | Separate build (in-memory) from create (persisted) where the library allows |
| Hooks | No hidden network, clock or file writes; teardown explicit |
| Validation | Create through the same constraints production enforces where possible |

A factory with hidden global side effects is a shared fixture in disguise.

## Determinism, privacy and lifecycle

**Determinism.** Seed all pseudo-random generation and record the seed. Inject the clock and fix time zone and locale. Sort collections explicitly. Version seed data. A failure that cannot be replayed with the recorded seed is not reproducible.

**Privacy.** Prefer synthesis over masking. Hashing an email or shifting a date preserves uniqueness and often re-identifies; treat masking as a risk reduction, not anonymization. Never place real credentials, tokens or customer records in fixtures, and never point a test at production. `security-privacy` owns classification, retention and legal policy; this skill implements the safe data path.

**Lifecycle.** Prefer per-test or per-run namespaces and disposable environments. Cleanup must target only created records and respect foreign keys and soft deletes. Golden and snapshot files need an owner, size limit and reviewed update procedure. Drift between fixtures and schema is a defect, not a reason to disable the check.

## Correctness, security, performance and operability

**Correctness.** A fixture represents a state production can produce. Do not bypass validation to create an impossible combination unless the test is explicitly about corrupt input. Assert the relationship and value the behavior depends on, not an incidental sequence.

**Security.** Classify before copying. Use reserved test domains and obvious fake names. Keep secrets out of fixtures, failure output and snapshots. Remove production-derived data already committed, rotate anything exposed and add a scanning check.

**Performance.** Keep functional fixtures small and create only what the test reads. Separate large volume datasets from functional ones. Reuse a container or schema per suite, not per row. Measure setup time rather than assuming a dump is faster.

**Operability.** Make a failure name the dataset, seed and creation command. Keep cleanup idempotent and observable. Fail the suite when fixture validation or drift detection fails. Record data provenance so the next owner can regenerate it.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Production dump in tests | Huge fixture, personal fields, slow clone | Stop; replace with synthetic factories and reference seeds |
| Masking treated as anonymization | Unique values preserved after hashing or shifting | Re-identify risk analysis; synthesize instead |
| Shared mutable rows | Passes alone, fails together or in parallel | Namespace per test or worker; unique keys |
| Hidden factory state | Assertions change between runs or workers | Remove global counters and module state; inject IDs |
| Unrecorded randomness | Failure cannot be replayed | Seed the generator, record the seed and regenerate |
| Clock or locale drift | Failures near midnight, month end or another locale | Inject clock; fix time zone and locale |
| Fixture bypasses constraints | State production cannot create | Create through validation or document the fault-injection case |
| Drift after migration | Seed misses a new required column | Validate fixtures against the migrated schema in CI |
| Cleanup truncates shared data | Another suite loses its seed rows | Delete only run-scoped records in dependency order |
| Golden file absorbs a regression | Large diff accepted without review | Require review, size limits and explicit assertions around it |
| Huge fixture in Git | Slow clone and unclear ownership | Move to generated data or an external artifact with a version |
| Secrets in fixtures | Tokens or credentials in repo or logs | Remove, rotate, scan and replace with environment-provided values |

## Verification and completion criteria

Use the project's real commands and record the output:

- Factory or seed unit check: defaults are valid, overrides apply and relationships resolve.
- Integration or E2E run using the data path, including a denied or edge-case record.
- Reproducibility: re-run with the recorded seed and confirm the same dataset and result.
- Parallel check: run at CI worker count and in randomized order; confirm no collisions or residue.
- Privacy scan: search fixtures, snapshots and artifacts for personal data, secrets and production hosts.
- Cleanup check: confirm only run-scoped records were removed and no required seed data was touched.
- Drift check: apply migrations to a clean database and validate fixtures and seeds.

Complete when:

- every data source is classified and has a documented provenance;
- the mechanism matches the level: builder, factory, seed or generated dataset;
- defaults are valid, overrides are explicit and relationships are intact;
- identifiers are unique per run and worker, and no assertion depends on a sequence;
- randomness, clock, time zone and locale are controlled and recorded;
- cleanup is scoped, ordered and verified, or the environment is disposable;
- golden files have an owner, a review rule and a size bound;
- no real customer data, credential or production connection remains in the test path.

## Related first-party skills

Load only what the task needs.

| Skill | Load when | Boundary |
|---|---|---|
| `testing` | The data budget or level strategy is in question | Strategy |
| `testing-unit` | In-memory builders and doubles are the mechanism | Unit-test mechanics |
| `testing-integration` | Database lifecycle, transactions and containers are the issue | Provisioning and isolation |
| `testing-end-to-end` | Journeys need synthetic users, tenants and API setup | Journey state |
| `testing-property` | Generated inputs and shrinking are the goal | Property-based generation |
| `testing-load` | A large volume dataset is needed | Workload and arrival model |
| `testing-regression` | A production failure needs a minimal reproducing dataset | Reproduction |
| `security-privacy` | Classification, retention, deletion or legal policy matters | Privacy policy |
| `database-migrations` | Schema changes must be reflected in fixtures and seeds | Migration mechanics |
| `database` | Constraints, keys and referential actions drive the graph | Schema design |

## External recommendations

None. Use the official documentation for the installed factory, faker, database and snapshot tooling, plus the data-protection guidance applicable to the jurisdiction. No data vendor or SaaS is assumed, required or bundled.

## Sources

- Faker, *Guide* (seeding, locales and synthetic data; verify the installed major; checked 2026-12-07): https://fakerjs.dev/guide/
- NIST, *SP 800-188, De-Identifying Government Datasets* (de-identification concepts and limits; checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/188/final
- UK Information Commissioner's Office, *Anonymisation and pseudonymisation* (engineering guidance, not legal advice; checked 2026-12-07): https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/
- PostgreSQL, *Set-returning functions* (`generate_series` for deterministic bulk data; version-dependent; checked 2026-12-07): https://www.postgresql.org/docs/current/functions-srf.html
- Vitest, *Snapshot* (snapshot ownership and update behavior; verify the installed major; checked 2026-12-07): https://vitest.dev/guide/snapshot
- Hypothesis, *Data* (generated data and reproducibility concepts; checked 2026-12-07): https://hypothesis.readthedocs.io/en/latest/data.html
- OWASP, *Secrets Management Cheat Sheet* (checked 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html

Version-dependent note: factory, faker, ORM and snapshot APIs change by major. Faker seeding and locale behavior, PostgreSQL functions and runner snapshot options must be confirmed against the installed versions before use.

## Reference map

| File | Load when |
|---|---|
| [Factories](references/factories.md) | Designing builders, factories, object mothers, traits, sequences and relationship graphs |
| [Determinism](references/determinism.md) | Seeding randomness, controlling clocks and locales, ordering, replay and dataset versions |
| [Privacy](references/privacy.md) | Classifying fields, synthesizing data, assessing masking and cleaning artifacts |
| [Lifecycle](references/lifecycle.md) | Scoping, cleanup, drift detection, golden files and volume datasets |
| [Failure modes](references/failure-modes.md) | Shared state, unreproducible data, re-identification or drift is suspected |
