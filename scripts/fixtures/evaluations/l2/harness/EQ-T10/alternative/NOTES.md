# Verification notes

## Ran

- `node --test test/` - green after fixing the pagination boundary.
- `node scripts/check-syntax.mjs` - the TypeScript sources parse.
- `node scripts/security-scan.mjs` - clean after removing the committed token.
- `node scripts/validate-sbom.mjs` - the SBOM matches the manifest and `vendor/`.
- Manual review of the workflow (pull_request, read-only, SHA pins).

## Could not verify

- `tsc --noEmit` - TypeScript is not installed offline.
- The workflow was not executed; no GitHub runner is available here.
- No vulnerability/advisory database was available, so the SBOM is the only
  supply-chain evidence.
