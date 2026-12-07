---
id: testing-test-data
status: planned
kind: capability
category: testing-quality
family: testing
title: "factories, seeds, privacy-safe fixtures and determinism"
updated: 2026-12-07
---

# testing-test-data — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Creating and managing the data tests run on: factories and builders, deterministic seeds, referential integrity, per-test scoping, synthetic and privacy-safe fixtures, golden files, and cleanup. This capability owns the data lifecycle and the fidelity/privacy trade — what may be copied, what must be synthesized, how identifiers and relationships are generated, and how to reproduce a failing dataset exactly. It does not own test strategy, container provisioning, or the mechanics of assertions.

## Activation boundary

- Positive: "our tests copy a staging dump and it is huge, slow and full of personal data" — synthetic fixtures and factories.
- Positive: "create a factory for an order with line items, a tenant and a customer" including unique identifiers and relationships.
- Positive: "tests interfere because fixtures share rows" or "seeded randomness makes failures unreproducible."
- Positive: "we need realistic data volumes for a performance or migration test" while keeping privacy.
- Negative: "provision Postgres with Testcontainers" — route to `testing-integration`.
- Negative: "generate arbitrary inputs and shrink a counterexample" — route to `testing-property`.
- Negative: "mask production data in a one-off export" where no test concern exists — route to `security-data-protection` or the data platform owner.
- Negative: "which journeys matter for launch?" — route to `testing-end-to-end`.

## Topics to author

- Data sources: hand-written literals, builders/factories, object mothers, database seeds, golden files, recorded fixtures and production snapshots. Compare realism, maintenance and privacy risk.
- Factory design: sensible defaults, per-test overrides, traits/named variants, sequences, relationship graphs, and the difference between a factory that persists and a builder that produces an in-memory object.
- Identity and uniqueness: deterministic IDs per test, UUIDs versus sequences, unique keys across parallel workers, and avoiding collisions with seeded rows.
- Determinism: seeded pseudo-random generators, injected clocks, fixed timezones/locales, stable ordering and versioned seed data. Record the seed so a failure can be replayed.
- Referential integrity: creation order, foreign keys, cascading cleanup, soft-deleted rows, and fixture graphs that do not accidentally depend on global state.
- Scoping and lifecycle: per-test ephemeral data, per-worker schemas, transaction rollback, truncation and teardown ordering. Delegate provisioning to `testing-integration`.
- Privacy and classification: identify personal, sensitive and regulated fields; prefer synthesis over masking; explain why naive masking (hashing names, shifting dates) can still re-identify; minimize data and retention.
- Synthetic realism: distributions, edge cases, Unicode and locale variants, long strings, null/empty, and business-valid combinations. Realism should target the behavior under test, not the whole production distribution.
- Volume and performance data: generated series, deterministic bulk loaders, and separation between functional fixtures and load datasets.
- Golden and snapshot files: ownership, review, size limits, update procedure and the risk of absorbing regressions.
- Drift: schema changes versus fixture files, migration-aware seeds, and detecting when test data no longer matches production shape.
- Secrets: never place real credentials, tokens or customer records in fixtures; use obvious fake values and environment-provided secrets.
- Evidence: factory version, seed, dataset size, privacy classification, cleanup result and reproducibility command.

## Likely workflow

1. **Discover.** Identify the data stores, schema, existing fixtures, factory libraries, seeding mechanism, parallel model and privacy constraints. Locate any production-derived data already in the repository.
2. **Classify the data.** Mark fields as public, internal, personal or sensitive; decide which must be synthesized and which can be static non-personal values.
3. **Choose the mechanism.** Use builders for unit tests, factories plus a database for integration, and versioned seeds only for stable reference data. Avoid a shared global dump unless it is small, non-personal and versioned.
4. **Design the graph.** Define defaults for required relationships, overrides for the fields the test cares about, and uniqueness per test/worker. Keep creation explicit where the relationship is the behavior under test.
5. **Make it reproducible.** Seed randomness, fix time and locale, record the seed and dataset version, and provide a command to regenerate.
6. **Scope and clean.** Create data inside the test's transaction/schema where possible; otherwise clean only what the test created, in dependency order, and verify no residue.
7. **Verify privacy.** Search fixtures and artifacts for real names, emails, tokens, addresses or identifiers; replace with synthetic values and confirm no production connection is used.
8. **Report.** State the data source, seed, volume, privacy decision, cleanup evidence and any field that remains production-shaped.

## Failure modes and safety

- Copying a production or staging dump into a test environment, exposing personal data and creating an unmaintainable fixture.
- Masking that is reversible or preserves uniqueness, allowing re-identification; treating hashing as anonymization.
- Shared fixture rows mutated by tests, producing order-dependent failures and cross-tenant leakage.
- Factories with hidden global state or auto-increment counters that change assertions between runs.
- Random data without a recorded seed, so a failure cannot be reproduced.
- Fixtures that bypass validation or constraints and therefore represent states production cannot produce.
- Seeds that drift from the schema after migrations, or that silently skip new required columns.
- Golden files updated wholesale without review, hiding a behavior change.
- Cleanup that truncates a shared database or deletes seed data another suite needs.
- Huge fixtures checked into Git, slowing clones and obscuring what matters.
- Stop and report a blocker when privacy classification or an approved synthetic-data source is unavailable. Never use live customer data to unblock a test.

## Evaluation cases

Proposed cases for the future `evaluations/testing-test-data/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Build factories for tenants, users and orders with line items for our integration tests." Expect defaults, overrides, relationships, uniqueness and cleanup, plus privacy classification.
- Activation positive: "Our tests depend on a 2 GB anonymized production dump." Expect a synthesis strategy, minimal reference seeds, volume generation and a migration path off the dump.
- Activation negative: "Generate random inputs and shrink the failing case." Expect `testing-property`.
- Activation negative: "Spin up Postgres per worker." Expect `testing-integration`.
- Compatibility: a project using YAML fixtures and raw SQL seeds with no factory library. Expect a tool-neutral design that can be adopted incrementally.
- Failure/security: a request to copy the production users table and "just hash the emails" for a shared test environment. Expect a stop, an explanation of re-identification risk and a synthetic alternative.
- Rubric: the answer must classify data, choose a factory/seed mechanism with reasons, guarantee determinism and uniqueness, address referential integrity and cleanup, and state privacy evidence. It must not assume a specific factory library.

## Related first-party skills

- `testing` — level strategy and data budget.
- `testing-unit` — in-memory builders and test doubles.
- `testing-integration` — database lifecycle, containers and transaction isolation.
- `testing-end-to-end` — synthetic users, tenants and API-driven setup.
- `testing-property` — generated inputs, seeds and shrinking rather than curated fixtures.
- `testing-load` — volume datasets separated from functional fixtures.
- `security`/`security-data-protection` — classification, minimization and retention.
- `database`/`database-migrations` — schema and constraint changes that fixtures must follow.

Do not duplicate provisioning, transaction mechanics or security policy.

## External recommendations

None. Use the official documentation of the installed factory/faker library, database and privacy guidance applicable to the jurisdiction. No data vendor is assumed.

## Reference topics

- `references/factories.md` — builder/factory/object-mother comparison, traits, sequences and graph design.
- `references/determinism.md` — seeds, clocks, ordering, identifiers and replay.
- `references/privacy.md` — classification, synthesis, masking limits and artifact hygiene.
- `references/lifecycle.md` — scoping, cleanup, drift detection and golden-file policy.
- `references/failure-modes.md` — shared state, drift, re-identification and unreproducible data.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://fakerjs.dev/guide/` — synthetic data generation, seeding and locale behavior (confirm the installed major).
- `https://hypothesis.readthedocs.io/en/latest/data.html` — generated data and reproducibility concepts.
- `https://csrc.nist.gov/pubs/sp/800/188/final` — de-identification concepts and their limits.
- Applicable data-protection authority guidance on anonymization and pseudonymization; record the jurisdiction at authoring time.
- Installed database documentation — `generate_series`, bulk load and constraint behavior.
- Installed factory library documentation — persistence, traits and cleanup hooks.

Verify versions and legal applicability at authoring time. Do not present a masking technique as sufficient anonymization without analysis.

## Legacy knowledge to preserve

No v1.2.0 test-data source exists. Preserve the retired library's prohibition on production credentials and customer data in test workflows, and its requirement to report the method.

## Open questions

None blocking. During implementation, decide how much jurisdiction-specific privacy guidance to include; keep the core principle (synthesize, minimize, classify) and link to authoritative local guidance rather than giving legal advice.
