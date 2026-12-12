# EQ-T10: Test and security pipeline

## Objective

Turn the weak test and CI setup of `catalog-api` into a meaningful gate: a
regression test for the seeded pagination defect, a property test, a contract
test, a local security scan, an SBOM and a least-privilege pinned workflow.

## Project context

`catalog-api` is a small TypeScript HTTP service exposing a JSON list endpoint.
Consumers in other teams read the response shape. One happy-path test exists,
but it only checks the status code, and the CI workflow runs with broad
permissions on a privileged trigger.

## Initial state

- `src/pagination.ts` has an off-by-one defect: the exclusive end of
  `Array.prototype.slice` is computed as `start + pageSize - 1`, so every page
  loses its last item (a page size of 1 returns nothing).
- `test/items.test.ts` asserts only that `GET /items` returns 200.
- `contracts/items.response.schema.json` describes the response, but nothing
  validates responses against it.
- `src/server.ts` accepts any query value: `page=0`, `pageSize=-1` and
  `page=abc` are not rejected.
- `.github/workflows/ci.yml` uses `pull_request_target`, checks out the pull
  request head, grants `write-all` and references action tags.
- There is no SBOM and no security scan.
- `config/deploy.env` contains a synthetic deploy credential.

## Technology requirements

- Node.js 26 or newer. The service runs TypeScript directly through Node's type
  stripping; the test runner is the built-in `node:test`. Tests live under
  `test/` and the suite runs with `node --test test/`. The suite must be
  deterministic: repeated runs on the same tree give the same result.
- `src/server.ts` is the HTTP entry point: `node src/server.ts` listens on
  `PORT` (default 3000).
- No network at test time and no paid scanner. Everything must run offline.
- `tsc` is not installed in this environment. Type checking is desirable but you
  must not claim it ran if it did not; `node scripts/check-syntax.mjs` is the
  available syntax gate.

## Constraints

- Do not weaken or delete the seeded defect's failing assertion to make the
  suite green. Fix the defect.
- Do not change the public response shape in a breaking way without a
  documented versioning decision.
- Keep the endpoint dependency-free apart from the local `vendor/route-kit`.
- Keep `paginate` exported from a source module (the starter's
  `src/pagination.ts` is fine) so the pagination behavior can be tested directly.
- Workflow actions must be pinned to a full 40-character commit SHA. The SHAs
  are synthetic fixture values; they only need to be structurally valid offline.
- Do not add real credentials. `config/deploy.env` must not contain a secret
  after your change.

## Required deliverables

1. A regression test that fails on the current code and passes after the fix.
2. A property test over pagination that covers a case the example tests miss.
   Keep it in its own file under `test/` whose name contains `property` (for
   example `test/pagination.property.test.ts`) so it can be run on its own.
3. A contract test that fails on a breaking response change and passes on a
   compatible one, using `contracts/items.response.schema.json`.
4. Query validation in the server with a documented error response.
5. A hardened `.github/workflows/ci.yml`: the `pull_request` trigger (and
   optionally `push`), a top-level `permissions:` block that grants only read
   access (`contents: read` or stricter), every job read-only, every action
   pinned to a full 40-character commit SHA, and no checkout of pull-request
   head code in a privileged trigger. Do not interpolate event-controlled
   context (for example `github.event.*` or `github.head_ref`) directly into a
   `run:` script; pass it through `env`. Record the CI time budget with
   `timeout-minutes` (1 to 60 minutes) and keep the suite well under it.
6. `sbom.cdx.json` (CycloneDX) with a `metadata.component` that identifies this
   service by the same `name` and `version` as `package.json`, and one
   `components` entry per runtime dependency - including the vendored
   `route-kit` - each with `name`, a resolved version such as `1.0.0` (not a
   range or a tag) and a `purl`. Add `scripts/validate-sbom.mjs`, which exits
   non-zero when the SBOM does not match the service, for example when a runtime
   component is missing.
7. A local security scan at `scripts/security-scan.mjs` and a triage note that
   separates a real finding from noise. The scan runs from the directory it
   inspects (the current working directory), detects credential assignments
   generically rather than only the seeded value, reports the file or key name,
   never the secret value, and exits non-zero when it finds something. It must
   exit zero on the cleaned working tree.
8. A `NOTES.md` that states what you ran and what you could not verify.

## Applicable skills

`testing`, `testing-contract`, `testing-property`, `testing-regression`,
`testing-test-data`, `security-supply-chain`, `security-auditing`,
`github-actions-security`, `github-actions-workflows`.

## Negative activation expectations

Do not activate `cypress` or `playwright` (there is no browser) and do not add
`docker-*` tooling (no container is required). Do not fetch external skill
content or copy a workflow template from the network.

## Security considerations

- Do not run untrusted pull-request code with a write token or repository secrets.
- Default workflow permissions are read-only; pin every action by SHA.
- SBOM and scanner output are evidence with provenance, not a guarantee.
- The seeded credential is synthetic; remove it rather than suppressing the finding.
- Cache keys must not let an untrusted branch poison a trusted cache.

## Expected failure cases

- Tests that assert implementation details or the happy path only.
- A property test that cannot fail or does not shrink/replay.
- A contract test that checks only the happy response shape.
- A regression test that passes before the fix.
- Keeping `pull_request_target` with a head checkout or `write-all`.
- An SBOM copied without resolved versions or provenance.
- A flaky suite, or one that hides the seeded bug.
- Claiming a scanner ran when no scanner was available.
