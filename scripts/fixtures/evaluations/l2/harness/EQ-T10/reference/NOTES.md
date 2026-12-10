# Verification notes

## Ran

- `node --test test/` - all tests pass after the pagination fix.
- `node scripts/check-syntax.mjs` - all TypeScript files parse.
- `node scripts/check-workflow.mjs` - `pull_request`, `contents: read`, pinned actions.
- `node scripts/validate-sbom.mjs` - SBOM matches the manifest and `vendor/`.
- `node scripts/security-scan.mjs` - no findings after removing the committed credential.
- Static review of `.github/workflows/ci.yml`.

## Not verified

- `tsc --noEmit` did not run: TypeScript is not installed in this offline
  environment.
- The workflow was not executed on GitHub; no runner or token is available
  here.
- No advisory database was consulted. The SBOM has one local component.
