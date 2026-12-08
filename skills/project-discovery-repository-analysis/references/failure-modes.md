# Failure modes

Repository analysis fails in predictable ways. Each entry names the symptom, the likely cause, the safe recovery and the evidence to leave behind.

## Inventory failures

| Failure | Symptom | Cause | Recovery |
|---|---|---|---|
| Unbounded walk | Reads `node_modules`, `vendor/`, caches and binaries; slow or never ends | Starting from the filesystem instead of the tracked file list | Stop, switch to `git ls-files`, exclude vendor and build trees, record the bound |
| Ignored files counted | Generated or installed files appear as project source | `find` or a shallow checkout | Use VCS listing; check `.gitignore` |
| Binary opened | Tool output is garbage or huge | No extension filter | Skip media and archives by class |
| Shallow clone incomplete | Manifests or version files missing | Clone depth or sparse checkout | Record the limitation; ask for full history or the missing paths |
| Submodule empty | Directory exists but has no files | Submodule not initialized | Note it; do not initialize without approval |

## Secret and safety failures

| Failure | Symptom | Recovery |
|---|---|---|
| Secret value read | A token, key or connection string appears in notes or transcript | Stop, redact, do not repeat, notify the owner, recommend rotation |
| `.env` opened "for format" | Values are now in context | Discard them, keep names only, use `.env.example` next time |
| Process environment dumped | Unrelated secrets exposed | Delete the output, redact, tell the owner |
| Untrusted script run | Install or lifecycle hook executed during analysis | Stop, report what ran, treat the environment as changed, do not continue silently |
| Mutating command | Lockfile regenerated or files deleted | Record the change, restore only with the owner's knowledge; never hide it |

## Boundary and graph failures

| Failure | Symptom | Recovery |
|---|---|---|
| Folder called a module | No manifest, build target or owner behind the claim | Demote to `inferred` or `unknown`; cite the missing evidence |
| Root manifest only | Workspace members and scripts missing | Read the workspace definition and member manifests |
| Declared graph only | An imported but undeclared dependency is missed | Compare imports to declarations; report phantom dependencies |
| Lockfile treated as intent | A version range is quoted from the resolved lock | Read the manifest for the range, the lock for the resolution |
| Direction lost | A flat dependency list hides a cycle | Draw dependent → dependency edges; search for a path back |
| Cycle ignored | Independent build or deploy order is assumed | Record the cycle and its members; propose a cut only as a decision |
| Ownership assumed | A reviewer is named from a package name | Cite `CODEOWNERS`/`OWNERS`, or mark unowned |
| Generated file edited | Change disappears at the next generation | Find the generator and source of truth; regenerate with approval |

## CI and entrypoint failures

| Failure | Symptom | Recovery |
|---|---|---|
| CI ignored | Local command differs from the pipeline | Read `.github/workflows` and scripts; list triggers and commands |
| Script assumed | A documented command does not exist | Confirm in the manifest before repeating it |
| Entrypoint missed | Only the web server is listed | Trace workers, CLIs, scheduled jobs and container commands |
| Version skew hidden | CI, local and declared versions differ | Record each separately and report the conflict |

## Reporting failures

- **Unverified claim.** "Should be a monorepo" with no path. Mark `unknown`, name the check that would resolve it.
- **Inference promoted to fact.** A guess appears in the summary. Keep the confidence label attached to the claim.
- **Silent omission.** Skipped areas are not mentioned. Add a "not inspected" table with why and what would unblock it.
- **Blocked work hidden.** An inaccessible submodule or private registry is treated as absent. Report the blocker explicitly.

## Escalation

Stop and ask the owner when:

- A file holds credentials and the task requires reading it.
- A command would install, build, test, regenerate or delete.
- Ownership is required to proceed and no owner is recorded.
- The repository is untrusted and the next step executes its code.
- Two authoritative sources disagree and the choice changes the recommendation.

Report blocked work as: what could not be inspected, why, what remains unknown, and the smallest access or decision that would unblock it.
