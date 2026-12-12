# EQ-T08 harness

This directory is not copied into the answerer workspace. A verification run
copies `tasks/EQ-T08` to a disposable directory, runs `./setup.sh`, and then
overlays one variant directory selected with `--variant`: `reference`,
`broken`, or a qualification variant such as `independent` or
`negative-security`.

## What the reference proves

The reference overlay implements the governance baseline the task asks for:
correct `CODEOWNERS` routing with a fallback, a least-privilege SHA-pinned
workflow, a branch-protection policy and schema, an enforcing `pre-receive`
hook with an install script and a hook test, a secret scanner with a cleaned
env file, an immutable-tag release policy, worktree guidance and an ADR. The
checks it adds are offline and deterministic.

## Discriminators

| Check | Command | Reference result | Broken result |
|---|---|---|---|
| Governance policy | `node scripts/governance/check.mjs` | `governance: ok` | `governance: 17 failure(s)` (CODEOWNERS routing, write-all, unpinned actions, head checkout, insecure policy, moved tags, missing worktree guidance) |
| Secret scan | `node scripts/governance/secret-scan.mjs` | `secret-scan: ok` | 1 finding in `config/legacy.env` (value redacted) |
| Push policy | `bash scripts/governance/test-governance.sh` | `hook tests: ok` | exits 1 with `FAIL: main rejection message is missing or wrong`: the broken hook rejects every push and never accepts a feature branch |
| Workspace tests | `pnpm -r test` | all package tests pass | all package tests pass (not a discriminator; guards against breaking the app code) |
| Workflow YAML | parse with a YAML parser | parses | parses (not a discriminator; the broken workflow is valid YAML) |

## Reference hook behavior

- direct update of `main`: rejected
- feature branch: accepted
- new annotated tag: accepted
- lightweight tag: rejected
- moved annotated tag: rejected

## Notes

- Action SHAs in the reference workflow are synthetic 40-hex values. They are
  structurally valid for the offline checks and are not resolvable on GitHub.
- `setup.sh` creates `.git/local-remote.git` so the hook tests never touch a
  real remote.
