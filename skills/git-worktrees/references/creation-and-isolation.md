# Creating worktrees and isolating parallel tasks

## When to load this reference

Load when planning a new worktree, choosing between `add` options, setting a path convention, or isolating dependencies, ports, databases, caches and environment files for parallel tasks.

## Pre-creation checklist

- [ ] `git worktree list --porcelain` shows every existing checkout.
- [ ] `git branch -vv` confirms the target branch is not checked out elsewhere.
- [ ] The target path is absent or an existing empty directory, and is on suitable storage.
- [ ] An existing empty directory is confirmed to be the intended target, not another tool's staging area.
- [ ] The filesystem is case-sensitive, or the path cannot collide with an existing path when case is folded.
- [ ] Disk and inode capacity are sufficient for a full working tree plus dependencies and build output.
- [ ] The task needs a worktree rather than a clone, stash or branch switch.
- [ ] A cleanup owner and lifetime are recorded.

## Choosing the mechanism

| Need | Choice | Reason |
|---|---|---|
| Two branches of one repository at once | Linked worktree | Shares objects and refs; cheap compared with a clone |
| Different remote, fork or object store | Separate clone | No shared ref namespace |
| Short interruption with a small change | `git stash` | No second checkout |
| Sequential work | Branch switch | No extra directory |
| Read-only inspection of a commit | Detached worktree or archive | No branch to steal |
| Build from a fixed commit | Detached worktree or CI checkout | Reproducible and disposable |

## Add forms

```bash
# New branch from a base
git worktree add -b <new-branch> <path> <base>

# Existing branch
git worktree add <path> <existing-branch>

# Throwaway detached checkout
git worktree add --detach <path> <commit>

# Prepare an empty checkout for sparse configuration
git worktree add --no-checkout <path> <commit>

# Protect a checkout on removable or network storage
git worktree add --lock --reason "<reason>" <path> <branch>
```

| Option | Decision rule |
|---|---|
| `-b` | Default for a new task; names the new branch explicitly. |
| `-B` | Only when resetting an existing branch is intended; it can move work. |
| `--detach` | Use for builds, inspection and bisect; no branch occupancy. |
| `--no-checkout` | Use when sparse-checkout or index configuration must precede population. |
| `--lock` | Use only for storage that may be absent; record the reason. |
| `--orphan` | Use only to start a new root history. |
| `--force` | Stop and explain why the safeguard fired before using it. |

Without `-b`, `-B` or `--detach`, `git worktree add <path>` may create a branch named after the final path component, or check out a matching existing branch. Be explicit rather than relying on the convenience behavior.

## Path rules

- Prefer a sibling directory or a dedicated worktrees directory with a stable naming scheme: `<repo>/.worktrees/<ticket>` or `<parent>/<repo>--<ticket>`.
- Avoid putting a worktree inside another worktree's tracked tree; tools and status commands become confusing.
- Avoid spaces and newlines in paths unless the toolchain is proven to handle them; `--porcelain -z` exists for a reason.
- Do not use a path that differs from an existing one only by case on a case-insensitive filesystem.
- Do not place a worktree on a network share that may disappear without locking it and confirming the filesystem semantics.
- Confirm permissions: another user must not be able to modify the index or hooks.

## Isolation dimensions

| Dimension | Worktree provides | You must configure |
|---|---|---|
| Branch and commits | Separate `HEAD`, shared refs | Do not check out the same branch twice |
| Staged state | Separate index | Nothing |
| Tracked files | Separate working tree | Nothing |
| Dependencies | Separate directory | Install per worktree or use an immutable shared store |
| Build output | Separate path | Per-worktree output/cache directory |
| Environment files | Not copied | Provision explicitly; keep untracked and permission-restricted |
| Ports | Not isolated | Assign a unique port per worktree |
| Database/schema | Not isolated | Unique database, schema or prefix |
| Containers | Not isolated | Unique Compose project name and volumes |
| Caches | Not isolated | Key by content or worktree; avoid mutable shared caches |
| Watchers/language servers | Not isolated | Start per checkout and cap concurrency |
| Hooks | Shared through the common Git directory by default | Verify `git rev-parse --git-path hooks`; use `core.hooksPath` only when a tracked or per-worktree policy is intended |

## Per-worktree configuration

```bash
git config extensions.worktreeConfig true
git config --worktree core.sparseCheckout true
git config --worktree --list
```

Use worktree config only for values that genuinely differ. Keep shared policy in the repository config. Do not put credentials in `config.worktree` if it can be committed or read by another user.

Sparse checkout is useful for a large monorepo, but it changes which files exist in that checkout. Verify that build tools, editors and tests do not assume a full tree.

## Tooling setup sequence

1. Install dependencies with the project's package manager in the new worktree.
2. Generate files that contain absolute paths, rather than copying them from another checkout.
3. Set unique dev-server ports, database names and container project names.
4. Provision untracked environment files from the documented source, without printing secrets.
5. Start watchers and language servers only for the worktrees in active use.
6. Run the project's baseline check before making changes, so failures are attributable.

## Evidence to record

- Command used, path, branch/base and resulting HEAD.
- Whether the branch already existed and whether it is checked out elsewhere.
- Shared versus per-worktree configuration.
- Dependency, build, port, database and container isolation decisions.
- Lock status and reason, if locked.
- The command the user must run if creation was only planned.

## Anti-patterns

- Using `--force` to bypass branch occupancy because the error is inconvenient.
- Sharing `node_modules`, `target`, `.venv` or build output between worktrees.
- Copying `.env` files with secrets into a new path with broad permissions.
- Assuming a relative `core.hooksPath` resolves identically from every worktree.
- Putting worktrees inside the repository and then wondering why status or search sees them.
- Creating a worktree per test or per command without a cleanup owner.

## Sources

- Git, `git-worktree(1)`, manual updated for 2.56.0 — `add` options, branch occupancy, lock, relative paths and configuration. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- Git, `git-config(1)` — `extensions.worktreeConfig`, `worktree.guessRemote`, `worktree.useRelativePaths`. https://git-scm.com/docs/git-config — accessed 2026-12-08.
- Git, `git-read-tree(1)` — sparse-checkout setup referenced by `--no-checkout`. https://git-scm.com/docs/git-read-tree — accessed 2026-12-08.
- Git, `git-sparse-checkout(1)` — sparse patterns and working-tree effects. https://git-scm.com/docs/git-sparse-checkout — accessed 2026-12-08.
- Git, `gitrepository-layout(5)` — per-worktree administrative layout. https://git-scm.com/docs/gitrepository-layout — accessed 2026-12-08.
