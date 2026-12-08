# Failure modes

Stack detection is most dangerous when it looks certain. These are the ways it goes wrong and how to recover.

## Evidence failures

| Failure | Symptom | Cause | Recovery |
|---|---|---|---|
| Guessing from the request | "It's a Node app" with no citation | Prompt treated as evidence | Discard, inventory, state what was found |
| One extension decides | A `.py` file makes the repo "Python" | Shallow scan | Require a manifest or entrypoint per ecosystem |
| Prose trusted over files | README command does not exist | Docs are stale | Confirm in manifest and CI; report drift |
| Config assumed active | A framework config sits unused | No loader checked | Find the entrypoint that reads it, or mark it stale |
| Installed treated as declared | Advice reflects one laptop | Version command output used as policy | Add the four columns |
| Declared treated as installed | A requirement is assumed present | Manifest read, machine not checked | Run the read-only version command |
| CI ignored | Pipeline uses a different version | Workflow not read | Read setup steps and matrix |

## Lockfile failures

| Failure | Symptom | Recovery |
|---|---|---|
| Multiple lockfiles merged | One resolution reported for a repo with several managers | Report each, name the governing one, ask before changing any |
| Manager mismatch | `packageManager` says pnpm, lockfile is npm | Report the conflict; do not convert during detection |
| Lockfile edited | Working tree changed | Stop, record it, restore with the owner's knowledge |
| Lockfile regenerated | Resolved versions moved | Treat as a mutation; report and revert with approval |
| Lockfile treated as intent | A range is quoted from a resolved pin | Read the manifest for the range |
| Lockfile schema ignored | An old lockfile is misread | Read its `lockfileVersion`/schema first |
| Hidden lockfile | `node_modules/.package-lock.json` treated as source | It is install state; ignore or note it |

## Version failures

| Failure | Symptom | Recovery |
|---|---|---|
| Version file precedence wrong | `.nvmrc` and `.tool-versions` disagree, one silently chosen | Report both and which tool reads which |
| Advisory read as enforced | `engines` treated as a hard gate | Check whether strict engine checking is enabled |
| Minimum read as maximum | `go` directive or `rust-version` treated as a cap | Label it a minimum |
| Range read as exact | `^20` reported as `20` | Quote the raw range |
| Prerelease ignored | A prerelease resolves where the range excludes it | Read the range's prerelease rules |
| Base image missed | Container runtime differs from every manifest | Read the Dockerfile from the entrypoint |
| Matrix flattened | CI tests several versions but one is reported | Record the matrix |

## Monorepo failures

| Failure | Symptom | Recovery |
|---|---|---|
| Root only | Member scripts and versions missed | Read workspace definition and member manifests |
| Orchestrator confused with manager | Nx reported as the package manager | Record both layers |
| Nested workspace missed | A package has its own lockfile | Report per-workspace ownership |
| Workspace field ignored | `pnpm-workspace.yaml` not read, `package.json` `workspaces` used | Use the manager's documented source |
| Polyglot flattened | One ecosystem reported for a mixed repo | Report each separately |

## Safety failures

| Failure | Symptom | Recovery |
|---|---|---|
| Secret value read | `.env`, `.npmrc` token or connection string in the record | Stop, redact, do not repeat, notify owner, recommend rotation |
| Untrusted script run | Install or lifecycle hook executed | Stop, report what ran, treat the environment as changed |
| Mutating command | Install, switch or lockfile update ran | Record it, restore with the owner, do not hide it |
| Production probe | Live service queried to learn versions | Stop; use artifacts or staging |

## Reporting failures

- **Unverified claim.** "Should be fine." Mark `unknown`, name the missing check.
- **Conflict silently resolved.** One version chosen with no note. Keep both and state which governs.
- **Inference promoted.** A guess appears as a fact. Keep the confidence label.
- **Missing bound.** The report looks complete but skipped whole areas. Add what was not inspected and why.
- **Blocked work hidden.** An unavailable runtime or private manifest treated as absent. Report the blocker.

## Stop and ask

Stop when:

- A value file must be read.
- A command would install, switch, build, test or mutate.
- Two lockfiles or managers could govern and the choice matters.
- The runtime needed to check a version is not installed.
- The repository is untrusted and the next step runs its code.
- A version conflict changes the recommendation and the owner must decide.

Report: what could not be inspected, why, what remains unknown, and the smallest access or decision that would unblock it.
