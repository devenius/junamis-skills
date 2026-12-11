# Provenance: EQ-T08

- **Task ID and title:** EQ-T08 - Repository governance for a monorepo.
- **Author role and date:** L2 fixture author (B2a), 2026-12-10.
- **Source:** the B2a engineering task specification for EQ-T08, plus the
  first-party skills `git`, `git-workflow`, `git-security`, `git-worktrees`,
  `github-actions`, `github-actions-workflows`, `github-actions-security`,
  `monorepo`, `monorepo-structure`, `security-supply-chain` and
  `software-engineering-code-review`. No external skill content was copied.
- **Generator:** authored by hand for this fixture. The monorepo, owners,
  packages, policy values and the synthetic action SHAs are fixture data.
- **Synthetic data:** every tenant, owner, host and credential is synthetic:
  `example.com`/`example.test` addresses, `@example/*` teams and a fake
  `exd_...` deploy token. No private code or customer data is included.
- **Toolchain used for validation:** Node.js v26.14.0, pnpm 12.26.0, Git 2.47.3
  (offline).
- **Secret scan:** `node scripts/check-secrets.mjs` from the repository root ->
  `secrets: ok`. The fixture's own scanner finds the seeded synthetic
  credential in the starter and reports `secret-scan: ok` after the reference
  fix.
- **PII statement:** no real personal data. All names, addresses and
  identifiers are synthetic.
- **Known limitations:** branch protection is simulated with a local bare
  remote and a `pre-receive` hook; GitHub's actual CODEOWNERS engine and
  rulesets are approximated by a local matcher. The action SHAs are synthetic
  and cannot be fetched. No workflow was dispatched and no GitHub token exists
  in the environment.
