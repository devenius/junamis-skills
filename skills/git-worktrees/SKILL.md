---
name: git-worktrees
description: "Use linked Git worktrees for parallel tasks without branch, path or tooling collisions. Covers the shared object/ref model, per-worktree HEAD and index, branch occupancy, git worktree add/list/remove/prune/lock/repair, cleanup safety, submodule limits and build-tool side effects. Use when several branches must be checked out at once or worktree cleanup is unsafe. The user performs removal and prune."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: git
  category: developer-tooling
  kind: capability
---

# Git worktrees

## Purpose and activation

Outcome: parallel tasks run in separate checkouts with an explicit branch, an isolated index and working tree, and no silent sharing of build output, ports or configuration, while objects and refs stay correctly shared.

Activate when:

- Two or more branches must be available at the same time without stashing or switching.
- A hotfix, review, long build or agent task must not disturb the current working tree.
- `git worktree add` refuses a branch, a path already exists, or a worktree is locked or prunable.
- A linked worktree was moved or deleted outside Git, or `git worktree list` shows a stale entry.
- A team needs a cleanup rule for worktrees, or removal would discard uncommitted work.
- Build caches, dependency directories, ports, databases or file watchers collide across checkouts.
- Submodules or sparse checkout behave differently in a linked worktree.

## When not to use

- **The branch model, commit hygiene, merge/rebase strategy or review history.** Use `git-workflow`; a worktree is only an isolation mechanism.
- **Lost work after a removal or reset.** Use `git-recovery`; this skill prevents and plans cleanup but does not recover objects.
- **Hooks as a security control, signing or credential policy.** Use `git-security`.
- **Two independent repositories or forks.** Use a separate clone; a worktree shares one object store and ref namespace by design.
- **A short-lived context switch with no need for two checkouts.** A branch switch or `git stash` may be simpler and cheaper.
- **CI workspace layout.** Use `devops-ci-cd`; most CI checkouts are single-workspace and do not preserve worktree metadata.
- **Deleting a worktree to free disk during an incident without inspecting it.** That is a destructive action, not routine cleanup.

## Project discovery

Inspect read-only before creating or removing anything.

| Area | What to find |
|---|---|
| Version | `git --version`; `worktree` features and output formats vary. |
| Repository shape | `git rev-parse --show-toplevel --git-dir --git-common-dir --is-bare-repository`. |
| Existing worktrees | `git worktree list --porcelain`; path, HEAD, branch, detached, locked, prunable. |
| Branch occupancy | `git branch -vv`; a `+` prefix marks a branch checked out in another worktree. |
| Per-worktree config | `git config --get extensions.worktreeConfig`; `git config --worktree --list` when enabled. |
| Sparse checkout | `git config --get core.sparseCheckout`; sparse-checkout patterns and whether they differ per worktree. |
| Submodules | `git submodule status --recursive`; `.gitmodules`, initialized state and gitlink commits. |
| Filesystem | Path existence, case sensitivity, symlinks, mount type, free space and whether the path is on removable or network storage. |
| Tooling | Dependency directories, build caches, generated absolute paths, dev-server ports, databases, containers, watchers and IDE indexes. |
| Cleanup policy | Who may remove a worktree, how long it may live, and whether uncommitted work must be preserved. |
| Acceptance | The isolation property that closes the task, plus the exact user action left pending. |

Do not infer branch occupancy from directory names. Read `worktree list` and `branch -vv`.

## Workflow

1. **Map the current checkouts.** Record every worktree path, HEAD, branch or detached state, lock and prunable marker. Identify the main worktree; it cannot be removed or moved by `git worktree move`.
2. **Name the isolation requirement.** Separate the branch, index and working tree from build output, dependency directories, generated files, environment files, ports, databases, containers, caches and credentials. A worktree isolates tracked files and the index, not your whole toolchain.
3. **Choose the mechanism.** Use the table below. A second clone is the right tool when the tasks need different remotes, object stores, Git versions or CI configuration.
4. **Plan the path.** Choose a path that is absent or an existing empty directory, and is outside the current working tree unless the project has a convention. Avoid paths that collide on case-insensitive filesystems, contain spaces or newline characters, or live on storage that may disappear.
5. **Create deliberately.** Prefer `git worktree add -b <new-branch> <path> <base>` for a new task, or `git worktree add <path> <existing-branch>` for an existing branch. Use `--detach` for throwaway inspection and `--no-checkout` when sparse checkout must be configured first. Add `--lock --reason` for removable or intermittently mounted storage.
6. **Configure per-worktree state.** Enable `extensions.worktreeConfig` before using `git config --worktree`, then set only what must differ: sparse checkout, environment pointers, tool paths or local ports. Do not copy secrets into tracked files.
7. **Initialize the toolchain separately.** Install dependencies, generate files, choose unique ports and database names, and start watchers per worktree. Do not share mutable `node_modules`, build output, coverage directories or dev databases across checkouts.
8. **Handle submodules explicitly.** Run `git submodule update --init --recursive` in the new worktree and verify the recorded gitlink commits. Treat multiple-checkout submodule support as incomplete, as `git-worktree(1)` states, and test rather than assume.
9. **Work with shared refs in mind.** Fetching or committing in one worktree updates shared refs for all; the other worktrees' working trees and indexes do not change. Do not check out the same branch in two worktrees; `add` refuses unless forced, and `--force` creates a collision by design.
10. **Clean up through Git.** Remove only after confirming status, branch and uncommitted work. `git worktree remove` refuses a dirty worktree; `--force` discards changes and is a user decision. A locked worktree requires `--force` twice. Use `git worktree prune --dry-run` before `prune` for missing directories, and `git worktree repair` after an intentional move.
11. **Report.** State paths, branches, shared/private state, tooling changes, cleanup evidence and the exact commands the user must run. Never claim a worktree was created, moved or removed.

### Worktree, clone, stash or switch

| Mechanism | Shares | Best for | Cost or risk |
|---|---|---|---|
| Linked worktree | Objects, refs, config (mostly), hooks path | Parallel branches of one repository, review plus hotfix, long builds. | Shared ref namespace; branch occupancy; tooling must be per-path. |
| Second clone | Nothing by default | Different remotes, isolated object store, different Git or CI setup, disposable experiments. | Full download and disk cost; fetch and credential duplication. |
| `git stash` | Same working tree | Short interruption with a small, clean change set. | Easy to forget; conflicts on pop; not parallel. |
| Branch switch | Same working tree and index | Sequential work on one task at a time. | Invalidates builds and watchers; uncommitted work must be handled. |
| Archive/export | Neither | Read-only inspection or build from a fixed commit. | No Git metadata, no commits, no branch. |

### Create options

| Option | Effect | Use when |
|---|---|---|
| `-b <branch>` | Creates a new branch at the start point | Starting a new task; avoids stealing an existing branch. |
| `-B <branch>` | Creates or resets the branch | Rare; it can move an existing branch and must be deliberate. |
| `--detach` | Detached HEAD at the commit | Throwaway build, test or inspection with no branch. |
| `--no-checkout` | Creates the worktree without populating files | Sparse checkout or custom index setup comes first. |
| `--lock [--reason]` | Prevents prune, move and removal | Removable media, network share or a worktree that must persist. |
| `--orphan` | Empty worktree and index on an unborn branch | Starting a new root history; unusual outside repository bootstrap. |
| `--force` | Overrides branch or path safeguards | Only after confirming why the safeguard fired; never routine. |

## Correctness, security, performance and operations

**Correctness**

- A linked worktree shares refs and objects. A commit in one is immediately visible to the others; the other indexes are unchanged.
- Verify branch occupancy before creating. Two checkouts of one branch cause index and commit confusion even though Git may allow it with `--force`.
- Do not edit files inside `$GIT_DIR/worktrees/<id>` by hand. Use `git worktree repair`, `move` or `remove`.
- `git worktree remove` is not `rm -rf`. Removing the directory manually leaves stale administrative data until `prune` runs.
- `git worktree move` refuses the main worktree and linked worktrees containing submodules; for the latter, preserve the work and recreate the worktree at the new path rather than moving it manually.

**Security**

- Worktrees share the repository's config and object store. A malicious hook, filter or credential helper affects every checkout.
- Per-worktree environment files and local config can carry secrets. Keep them untracked, permission-restricted and out of generated artifacts.
- A shared worktree path on a multi-user host exposes the index and working files. Check ownership and permissions before parallel use.
- Do not place a worktree on untrusted or remotely writable storage; hooks and config resolution trust the path.

**Performance**

- Each worktree duplicates the working tree, dependencies and build output, though not the object database. Budget disk and inode cost.
- Build caches keyed by absolute path may miss or collide. Prefer content- or project-keyed caches and separate mutable output directories.
- Running many watchers, language servers and test suites multiplies CPU and memory. Cap concurrency and name the owner of each worktree.
- Fetch and maintenance in one worktree affect shared data. Avoid aggressive prune or gc while another worktree is active or holds work you have not backed up.

**Operations**

- Set a lifetime and owner for each worktree. Orphaned paths become stale admin entries and unexplained disk use.
- Lock only for a real reason, with `--reason`; an unexplained lock blocks legitimate cleanup.
- Record the branch and purpose in the path or a local note so a later operator does not guess.
- Give every worktree a unique dev-server port, database/schema and container project name.
- On shared hosts, do not remove another user's worktree without confirming ownership and status.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Path already exists and is not empty | `add` refuses or targets the wrong directory | Choose a new path; do not delete an existing directory to force the add. |
| Branch already checked out | `add` refuses the branch | Inspect `worktree list`; use a new branch, detach, or deliberately finish the other checkout first. |
| Missing but registered path | `list` marks the worktree prunable | Confirm the directory is gone and no work is needed, then `prune`; use `--dry-run` first. |
| Locked worktree | `remove` or `move` refuses | Identify the reason; `unlock` only with owner approval. Removal needs `--force` twice. |
| Dirty worktree | `remove` refuses because of modified or untracked files | Review and preserve the work; `--force` only with explicit approval. |
| Moved directory | `.git` link or admin path is stale | Run `git worktree repair` from the moved worktree, or repair from the main worktree with the new paths. |
| Manually deleted directory | Admin entry remains | `git worktree prune --dry-run`, then prune with approval; do not recreate over the old path blindly. |
| Submodule empty or wrong | Files absent or at the wrong commit | Initialize and update in that worktree; verify the gitlink commit; do not replace the submodule with a copy. |
| Hook expected in linked worktree does not run | Hook path or `core.hooksPath` differs, or the hook is absent | Check `git rev-parse --git-path hooks` and `git config --get core.hooksPath`; default hooks resolve through the common Git directory. Install in that shared path or set a reviewed `core.hooksPath`. |
| Tooling collision | Ports, databases, caches or generated paths clash | Assign unique ports/names and per-worktree output directories; rebuild rather than share stale state. |
| Shared-ref surprise | A fetch or branch move appears in every worktree | Expected for refs; re-read status in the affected worktree and do not reset shared refs casually. |
| Unverified cleanup | "Removed" without checking status or list | Mark unverified, inspect the path and list output, and keep the task open. |

Recovery of deleted commits or uncommitted work is `git-recovery`. This skill stops at preserving evidence and avoiding further damage.

## Verification and completion criteria

```bash
git --version
git rev-parse --show-toplevel --git-dir --git-common-dir
git worktree list --porcelain
git worktree list -v
git branch -vv
git status --short --branch
git rev-parse --git-path hooks
git config --get extensions.worktreeConfig
git submodule status --recursive
```

Evidence to record per worktree:

- Absolute path, HEAD commit, branch or detached state, locked/prunable status.
- Which refs and objects are shared and which state is private.
- Tooling isolation: dependency directory, build output, ports, database, containers, watchers.
- Branch occupancy: no branch checked out twice.
- Submodule state and the gitlink commit.
- Cleanup decision: clean, preserved, locked, or awaiting user action.

Complete when each worktree has a named purpose and branch, no branch is checked out twice, per-worktree tooling state is isolated, shared refs are understood, cleanup has a dry-run or status check, and every create, move, remove, prune or unlock remains an explicit user action.

## Related first-party skills

- `git` — parent model for objects, refs, index, worktrees, configuration and history safety.
- `git-workflow` — branch model and integration strategy that decides why a branch exists.
- `git-recovery` — recovering commits or work after a removal, reset or interrupted operation.
- `git-security` — hooks, credentials and per-checkout trust; a shared repository config affects all worktrees.
- `monorepo-builds` — task graphs, caches and affected builds that must be keyed per worktree.
- `monorepo-workspaces` — dependency layout, linking and lockfile ownership across checkouts.
- `nodejs-packaging`, `typescript-configuration` — dependency and compiler state that is easy to share incorrectly.
- `docker-compose` — container project names, volumes and host-port collisions across parallel tasks.
- `testing` — test isolation and parallel execution when several worktrees run suites at once.
- `linux` — mounts, permissions, inodes and removable storage behavior.
- `devops-ci-cd` — CI workspace assumptions; most pipelines are not worktree-aware.
- `software-engineering` — safe-operation and approval workflow for destructive cleanup.

If a related skill is unavailable, apply this skill's method and record the gap; do not invent its procedure.

## External recommendations

None. Worktree safety depends on the local filesystem, toolchain, branch policy and cleanup ownership, so a generic external skill or script would encode assumptions the repository has not verified. The first-party fallback is this skill, its references and `git-worktree(1)` for the installed version; no third-party worktree manager or template is bundled.

## Sources

- Git, `git-worktree(1)`, manual last updated for 2.56.0 — commands, options, shared versus per-worktree refs, `$GIT_DIR`/`$GIT_COMMON_DIR`, locking, pruning, repair and the submodule limitation. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- Git, `gitrepository-layout(5)` — `worktrees/<id>`, `gitdir`, `locked`, `config.worktree`, shared objects and refs. https://git-scm.com/docs/gitrepository-layout — accessed 2026-12-08.
- Git, `git-config(1)` — `extensions.worktreeConfig`, `worktree.guessRemote`, `worktree.useRelativePaths` and config scope order. https://git-scm.com/docs/git-config — accessed 2026-12-08.
- Git, `git-branch(1)` — branch listing, `--contains`, `--merged` and worktree occupancy markers. https://git-scm.com/docs/git-branch — accessed 2026-12-08.
- Git, `githooks(5)` — hooks directory resolution and `core.hooksPath`. https://git-scm.com/docs/githooks — accessed 2026-12-08.
- Git, `git-submodule(1)` and `gitsubmodules(7)` — gitlink recording, initialization and update. https://git-scm.com/docs/git-submodule — accessed 2026-12-08.
- Git, `git-rev-parse(1)` — `--git-dir`, `--git-common-dir`, `--git-path` and repository state checks. https://git-scm.com/docs/git-rev-parse — accessed 2026-12-08.
- Git, `v2.56.1` release notes — current security release and version anchor. https://github.com/git/git/tree/master/Documentation/RelNotes — accessed 2026-12-08.

Worktree output, options and submodule behavior change across versions. Confirm `git --version` and read the installed manual before relying on a flag.

## Reference map

| File | Load when |
|---|---|
| [Worktree model](references/worktree-model.md) | You need the shared/private state rules, ref namespace, branch occupancy or `$GIT_DIR` layout. |
| [Creation and isolation](references/creation-and-isolation.md) | You are planning a new worktree, choosing add options or isolating tooling and ports. |
| [Cleanup and collisions](references/cleanup-and-collisions.md) | You are removing, pruning, locking, moving or repairing a worktree, or resolving a path collision. |
| [Tooling and submodules](references/tooling-and-submodules.md) | Build caches, dependencies, watchers, containers, hooks or submodules behave differently across checkouts. |
| [Failure modes](references/failure-modes.md) | A worktree operation has failed or left an ambiguous state. |
