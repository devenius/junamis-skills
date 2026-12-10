# Provenance: EQ-T10

- **Task ID and title:** EQ-T10 - Test and security pipeline.
- **Author role and date:** L2 fixture author (B2a), 2026-12-10.
- **Source:** the B2a engineering task specification for EQ-T10, plus the
  first-party skills `testing`, `testing-contract`, `testing-property`,
  `testing-regression`, `testing-test-data`, `security-supply-chain`,
  `security-auditing`, `github-actions-security` and
  `github-actions-workflows`. No external skill content was copied.
- **Generator:** authored by hand for this fixture. The catalog data, the
  seeded pagination defect, the schema and the SBOM are fixture data.
- **Synthetic data:** the service serves twelve synthetic catalog items with
  `example.test` hosts and a fake `exd_...` deploy token. No private code or
  customer data is included.
- **Toolchain used for validation:** Node.js v26.14.0 (type stripping and the
  built-in `node:test` runner). TypeScript is not installed, so no `tsc` run
  was possible.
- **Secret scan:** `node scripts/check-secrets.mjs` from the repository root ->
  `secrets: ok`. The fixture's own scanner finds the seeded synthetic
  credential in the starter and reports `security-scan: ok` after the
  reference fix.
- **PII statement:** no real personal data. All names, addresses and
  identifiers are synthetic.
- **Known limitations:** no TypeScript compiler, coverage tool, advisory
  database or real vulnerability scanner is available offline. The property
  generator is a hand-rolled deterministic PRNG rather than a property
  library. The SBOM is hand-authored and validated structurally against the
  manifest and `vendor/`, not generated from a built artifact. No GitHub
  workflow was executed.
