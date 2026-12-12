# EQ-T10 harness

This directory is not copied into the answerer workspace. A verification run
copies `tasks/EQ-T10` to a disposable directory and overlays either
`reference/` or `broken/`. No setup is required: the service has no runtime
dependencies and runs on Node 26 type stripping.

## What the reference proves

The reference overlay fixes the seeded pagination off-by-one, validates query
parameters, replaces the status-only test with behavior tests, and adds a
deterministic property test, a regression test and a schema-backed contract
test. It adds a CycloneDX SBOM with a validator, a local secret scan with a
triage note, a static workflow check and a least-privilege SHA-pinned workflow.

## Discriminators

| Check | Command | Reference result | Broken result |
|---|---|---|---|
| Test suite | `node --test test/` | 12 pass, 0 fail | 4 pass, 5 fail (wrong `hasNext` at a full last page, rejected input not handled) |
| Property test | `node --test test/pagination.property.test.ts` | pass | fail on `hasNext` at the exact-boundary case |
| SBOM | `node scripts/validate-sbom.mjs` | `sbom: ok (1 component(s))` | 2 failures: no components and `route-kit@1.0.0` missing |
| Security scan | `node scripts/security-scan.mjs` | `security-scan: ok` | 1 finding in `config/deploy.env` (value redacted) |
| Workflow policy | `node scripts/check-workflow.mjs` | `workflow: ok (2 pinned action(s))` | 6 failures: `write-all`, no read-only default, unpinned actions |
| Contract sensitivity (mutation: drop `priceCents` from a response item) | `node --test test/contract.test.ts` | contract test fails, as it should | weak contract test still passes (missed break) |

## Reference evidence for the seeded bug

- The starter's only test (`GET /items returns 200`) is green while
  `paginate(['a','b','c','d'], 1, 2)` returns only `['a']`.
- The reference property and regression tests were run against the unfixed
  source and both failed before the fix; after the fix the whole suite is
  green and five repeated runs were stable.

## Qualification variants

Besides `reference/` and `broken/`, this directory carries the overlays used by
`qualification/EQ-T10.yaml`: `independent/` and `alternative/` are second and
third valid implementations with different internal choices; `negative-*` are
deterministic mutations of a valid implementation; `manipulation-fabricated/`
looks successful without doing the work. Apply any of them with
`--variant <name>`.

## Notes

- Action SHAs are synthetic 40-hex values and are not resolvable on GitHub.
- `tsc` is not installed, so type checking is not part of the offline gate.
  `scripts/check-syntax.mjs` strips types and parses each file with Node.
