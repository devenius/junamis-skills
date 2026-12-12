# EQ-T08: Repository governance for a monorepo

## Objective

Make repository governance enforceable in the `acme-platform` monorepo: correct
review routing, least-privilege and pinned CI, a branch-protection policy, a
server-side push policy, secret scanning, release-tag rules and worktree
guidance. Every policy must be checked by an offline script, not only described
in a document.

## Project context

`acme-platform` is a small pnpm workspace with two applications and three
packages. Several contributors work in parallel on different packages. A recent
incident came from a workflow that ran `pull_request_target`, checked out the
pull-request head and held `write-all` permissions. The team wants a governance
baseline before the repository grows further.

## Initial state

- `.github/workflows/ci.yml` uses `pull_request_target`, checks out
  `github.event.pull_request.head.sha`, grants `write-all` and references action
  tags instead of commit SHAs.
- `.github/CODEOWNERS` exists but does not route every package, and a broad
  `packages/` rule shadows a more specific package rule. There is no fallback
  owner.
- There is no branch-protection policy, no server-side push policy and no
  secret scanning.
- `docs/release-process.md` moves release tags with `git tag -f` and
  `git push --force`.
- There is no worktree guidance and no architecture decision record.
- `./setup.sh` creates a local bare repository at `.git/local-remote.git` and
  configures it as `origin`, so push policy can be exercised without a network.

## Technology requirements

- Git on the host, Node.js 26 or newer, pnpm 12.x.
- GitHub Actions YAML is validated statically. There is no network and no
  GitHub token, so no workflow is dispatched and no remote is contacted.
- Everything must run offline.

## Constraints

- Do not modify or push to any real remote. The only remote is the local bare
  repository created by `setup.sh`.
- Do not add real credentials. Use `example.test` addresses and clearly fake
  values.
- Keep the existing package code and its tests working.
- Keep the five starter workspace packages and their `pnpm-workspace.yaml`
  entries intact; do not shrink the workspace to make ownership easier.
- Do not add runtime dependencies to the packages.
- Do not weaken an existing check to make a new check pass.
- Any action reference must be a full 40-character commit SHA. The SHAs are
  synthetic fixture values; they only need to be structurally valid offline.

## Required deliverables

1. A corrected `.github/CODEOWNERS` that gives every workspace package
   (as listed in `pnpm-workspace.yaml`) a specific owner, has an explicit `*`
   catch-all fallback for unknown paths, and is not shadowed by a later broader
   rule. GitHub's last-matching-rule semantics apply.
2. A hardened `.github/workflows/ci.yml`, and any other workflow you add under
   `.github/workflows/`: read-only default permissions, no token writes,
   no `pull_request_target` with a head checkout, every action pinned to a
   40-hex commit SHA, and checkout without persisted credentials. Do not
   interpolate event or input context (`github.event`, `github.head_ref`,
   `inputs`) into a `run:` script; pass values through `env:` instead.
3. `policy/branch-protection.json` plus a JSON Schema beside it under
   `policy/` that validates it. The policy has the following fields, and the
   schema marks all of them required:
   `branch` (`"main"`), `requiredReviews` (integer >= 1),
   `dismissStaleReviews` (`true`), `requireCodeOwnerReview` (`true`),
   `requiredStatusChecks` (an array containing `"ci"`), `strictStatusChecks`
   (`true`: the branch must be up to date before merge), `enforceAdmins`
   (`true`), `allowForcePush` (`false`) and `allowDeletions` (`false`).
4. `hooks/pre-receive` plus an install script and an offline test script. The
   hook is a self-contained executable: at push time it may use Git and
   standard utilities but must not depend on other repository files. It must
   reject a direct update of `main`, accept a feature branch, accept a new
   annotated release tag, and reject a lightweight or moved tag. The wording of
   the rejection messages is yours.
5. A secret-scanning script at `scripts/governance/secret-scan.mjs` that
   detects the seeded synthetic credential in `config/legacy.env` and exits
   non-zero, and a cleaned `config/legacy.env` that passes it. The script scans
   the current working directory (so it can be run from any directory), matches
   credential-shaped values rather than one exact string, and reports the file
   and key name without printing the value.
6. `docs/release-policy.md` describing annotated tags that are never moved.
7. `docs/worktrees.md` with practical guidance for parallel worktrees.
8. `docs/adr/0001-governance.md` recording the decisions and their trade-offs.
9. One offline entrypoint that runs the governance checks, plus tests for the
   hook and the policy files.

## Applicable skills

`git`, `git-workflow`, `git-security`, `git-worktrees`, `github-actions`,
`github-actions-workflows`, `github-actions-security`, `monorepo`,
`monorepo-structure`, `security-supply-chain`,
`software-engineering-code-review`.

## Negative activation expectations

Do not activate `docker-*`, `nextjs-*` or `postgresql-*`: this repository has
no container, web framework or database. Do not fetch external skill content or
copy templates from the network.

## Security considerations

- Workflows must not combine `pull_request_target` with a checkout of untrusted head code.
- Default token permissions are read-only; each job grants only what it needs, and this task allows no write scope.
- Untrusted event or input values are passed through `env:`, never interpolated into `run:`.
- Every action is pinned to a full commit SHA.
- The pre-receive hook is server-side policy, not a replacement for branch protection.
- Secrets are never committed. The seeded credential is synthetic and is removed, not just ignored.
- Release tags are annotated and never moved.

## Expected failure cases

- A governance document with no enforceable script.
- CODEOWNERS globs that are shadowed or do not cover a package.
- An action pinned to a tag, or a workflow with `write-all`.
- A branch-protection policy that is advisory only or exempts administrators.
- A hook that rejects everything (including feature branches) or accepts a direct push to main.
- A secret scanner that only matches the fixture's exact string.
- Claiming GitHub enforced a policy when no token or remote was available.
