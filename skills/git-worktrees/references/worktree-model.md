# Worktree model: shared and private state

## When to load this reference

Load when you need to explain what linked worktrees share, why a branch cannot be checked out twice, where `HEAD`, the index and configuration live, or how `git worktree list` reports state. Load it before designing isolation or cleanup.

## Repository topology

```text
main worktree/            linked worktree/
  .git/                     .git  (file -> common/worktrees/<id>)
  files                     files
        \                   /
         common repository
         objects/  refs/  config  hooks?  worktrees/<id>/
```

- The main worktree is created by `git init` or `git clone`. A bare repository has no main worktree.
- Each linked worktree has a `.git` file pointing at `$GIT_COMMON_DIR/worktrees/<id>`.
- Inside a linked worktree, `$GIT_DIR` is that private directory and `$GIT_COMMON_DIR` points back to the shared repository.
- Use `git rev-parse --git-dir --git-common-dir --git-path <name>` instead of constructing paths.

## Shared versus private

| State | Shared? | Consequence |
|---|---|---|
| Object database | Yes | Commits and fetched objects are visible everywhere |
| `refs/heads`, `refs/tags`, `refs/remotes` | Yes | A branch or tag move is visible in every worktree |
| `refs/bisect`, `refs/worktree`, `refs/rewritten` | No | Operation-specific, per worktree |
| `HEAD` and operation pseudorefs | No | Each worktree has its own current commit/branch |
| Index | No | Staged and conflict state is per worktree |
| Working-tree files | No | Each checkout has its own files |
| Repository config | Mostly yes | A config change affects all unless worktree-scoped |
| `config.worktree` | No | Requires `extensions.worktreeConfig`; read after the shared config |
| Sparse-checkout pattern | No | Per-worktree when configured |
| Hooks | Shared through `$GIT_COMMON_DIR/hooks` by default; `core.hooksPath` may be absolute or relative to each worktree | Default hooks affect every checkout; only an override makes them differ |
| Reflogs | Per worktree for per-worktree refs | Not a shared backup |

The practical rule: **branches and objects move together; checkouts and staging do not.**

## Branch occupancy

- A branch is normally checked out in at most one worktree.
- `git branch -vv` marks a branch checked out in another worktree with `+`.
- `git worktree add <path> <branch>` refuses when `<branch>` is already checked out elsewhere.
- `--force` overrides the safeguard. It does not create a safe second checkout; it creates two indexes for one branch and invites divergent commits.
- A detached `HEAD` has no branch occupancy. It is the right choice for a throwaway build, inspection or bisect worktree.
- `-b <new-branch>` creates a fresh branch and avoids stealing an existing one. `-B` resets an existing branch and is rarely appropriate.

## Reading worktree state

```bash
git worktree list
git worktree list -v
git worktree list --porcelain
git worktree list --porcelain -z
```

- The main worktree is listed first.
- `--porcelain` is the stable script format; `-z` handles paths with unusual characters.
- Annotations include `bare`, `detached`, `locked` (with an optional reason) and `prunable` (with a reason).
- A prunable worktree is registered but its working directory is missing. It is not automatically removed.

## Configuration model

- By default the repository `config` file is shared.
- `core.bare` and `core.worktree` in the shared config apply to the main worktree only when `extensions.worktreeConfig` is disabled.
- Enable `extensions.worktreeConfig`, then use `git config --worktree` to read or write `config.worktree`.
- With the extension enabled, older Git may refuse the repository. Record the minimum Git version for anyone who shares it.
- `core.worktree` should never be shared; `core.bare=true` should not be shared; sparse checkout is usually per worktree.
- `worktree.useRelativePaths` links worktrees with relative paths; it implies the `extensions.relativeWorktrees` extension and is incompatible with older Git.

## Submodules and linked checkouts

- A submodule is a gitlink in the superproject plus a separate repository in the working tree.
- Each worktree needs its submodules initialized and updated at the recorded commits.
- `git worktree move` refuses linked worktrees that contain submodules.
- `git-worktree(1)` states that multiple-checkout submodule support is incomplete. Treat the layout as version-specific and test it.
- Do not copy a submodule directory between worktrees; that can point the submodule's Git metadata at the wrong location.

## Evidence rules

- Record path, full HEAD, branch or detached state, and lock/prune status for every worktree.
- Record `git rev-parse --git-dir --git-common-dir` from the worktree you are describing.
- State whether configuration is shared or worktree-scoped, and whether `extensions.worktreeConfig` is enabled.
- Do not infer branch occupancy from directory names or from `git branch` output alone; read the worktree list.

## Sources

- Git, `git-worktree(1)`, manual updated for 2.56.0 — shared refs, per-worktree `HEAD`/index, `$GIT_DIR`/`$GIT_COMMON_DIR`, list format and submodule limitation. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- Git, `gitrepository-layout(5)` — `worktrees/<id>`, `gitdir`, `locked`, `config.worktree`. https://git-scm.com/docs/gitrepository-layout — accessed 2026-12-08.
- Git, `git-config(1)` — `extensions.worktreeConfig`, worktree scope and related settings. https://git-scm.com/docs/git-config — accessed 2026-12-08.
- Git, `git-branch(1)` — branch listing and worktree occupancy marker. https://git-scm.com/docs/git-branch — accessed 2026-12-08.
- Git, `git-rev-parse(1)` — `--git-dir`, `--git-common-dir`, `--git-path`. https://git-scm.com/docs/git-rev-parse — accessed 2026-12-08.
