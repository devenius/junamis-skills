# Notes

## What ran

- `node --test test/` - the suite is green after the pagination fix.
- `node scripts/check-syntax.mjs` - every TypeScript file parses.
- `node scripts/security-scan.mjs` - no credential remains in the tree.
- `node scripts/validate-sbom.mjs` - the SBOM matches `package.json` and `vendor/route-kit`.
- The workflow YAML was reviewed by hand.

## What did not run

- `tsc --noEmit`: TypeScript is not installed in this offline environment.
- The GitHub workflow itself: there is no runner or token here, so only its
  static content was reviewed.
- No advisory database was consulted; the only runtime component is the local
  `route-kit` package.
