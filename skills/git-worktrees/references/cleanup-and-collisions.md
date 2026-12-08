# Worktree cleanup and path collisions

## When to load this reference

Load when removing, pruning, locking, unlocking, moving or repairing a worktree; when a path already exists; when a branch is checked out elsewhere; or when a worktree directory was deleted or moved outside Git.

## Cleanup decision table

| Situation | Command | Preconditions | Risk |
|---|---|---|---|
| Clean linked worktree, work merged | `git worktree remove <path>` | `git status` clean, branch preserved | Low; branch and objects remain |
| Dirty worktree, work intentionally discarded | `git worktree remove --force <path>` | Explicit owner approval; evidence captured | Uncommitted and untracked files are lost |
| Locked worktree | `git worktree unlock <path>`, then remove | Confirm the lock reason and owner | Unlocking may allow prune/move |
| Locked worktree that must be removed now | `git worktree remove --force --force <path>` | Two explicit approvals; reason recorded | Destroys a deliberately protected checkout |
| Directory already deleted manually | `git worktree prune --dry-run`, then `git worktree prune` | Confirm no work is needed | Removes administrative data, not files |
| Worktree moved manually | `git worktree repair` | Run from the moved worktree or specify paths | Wrong paths leave the link broken |
| Intended relocation | `git worktree move <path> <new-path>` | Not the main worktree; no submodules; unlocked | Can break tooling paths |
| Keep a checkout on removable storage | `git worktree lock --reason "<reason>" <path>` | Reason recorded | Blocks prune, move and removal |

The main worktree cannot be removed or moved. A linked worktree containing submodules cannot be moved with `git worktree move`.

## Removal sequence

1. **Inspect.** `git worktree list --porcelain`, then run `git status --short --branch` inside the target.
2. **Confirm branch state.** Is the branch merged, pushed, or still needed? Record its full HEAD.
3. **Preserve work.** Commit, push, stash or copy anything that must survive. Do not rely on the reflog for uncommitted files; it does not track them.
4. **Check locks.** `git worktree list -v` shows `locked` and the reason.
5. **Check submodules.** `git submodule status --recursive`; dirty submodules may require `--force`.
6. **Remove through Git.** Use `git worktree remove`, not `rm -rf`.
7. **Verify.** `git worktree list --porcelain` no longer shows the path; the branch still exists if it was not deleted.
8. **Prune only if needed.** Manual deletion leaves admin data; `prune --dry-run` first.

## Prune

`git worktree prune` removes entries in `$GIT_DIR/worktrees` whose working tree is missing. It does not delete a working directory and it does not delete branches.

```bash
git worktree prune --dry-run
git worktree prune -v
git worktree prune --expire <time>
```

- `--dry-run` reports what would be removed; use it first.
- `--expire <time>` only prunes entries older than the given time.
- Automatic pruning is governed by `gc.worktreePruneExpire`; do not change it casually.
- A locked worktree is not pruned.
- If a directory was moved rather than deleted, use `repair`, not `prune`.

## Path collisions

| Collision | Symptom | Resolution |
|---|---|---|
| Path exists and is not empty | `add` refuses or targets an existing directory | Choose a new path; do not delete the directory to force the add |
| Case-only difference | Works on one filesystem, fails on another | Use a distinct name that differs by more than case |
| Same branch in two worktrees | `add` refuses; `branch -vv` shows `+` | Use a new branch, detach, or finish the other checkout |
| Missing but registered path | `list` marks `prunable` | Confirm deletion, then `prune --dry-run` and prune |
| Locked path | `remove`/`move` refuses | Identify owner and reason; unlock only with approval |
| Nested worktree inside another checkout | Status/search sees unexpected files | Move it outside the tracked tree |
| Symlinked path | Git and tools resolve different real paths | Use the canonical path; verify `rev-parse --show-toplevel` |
| Network mount unavailable | Path appears missing; prune may be proposed | Lock before disconnection; do not prune a temporarily absent worktree |

## Move and repair

- `git worktree move <worktree> <new-path>` refuses the main worktree, locked worktrees (unless forced twice) and linked worktrees containing submodules.
- If the destination is already assigned to a missing worktree, `--force` may allow the move; confirm the old path is truly gone.
- After a manual move, run `git worktree repair` from the moved worktree. If the main worktree moved, run `repair` from the main worktree and pass the linked paths.
- Repair reconnects administrative links; it does not recover deleted files or commits.
- After a move, re-check absolute paths in build files, IDE projects, scripts and caches.

## Safety rules

- Never make `rm -rf` the first cleanup step. It bypasses Git's checks and leaves stale admin entries.
- `--force` on removal discards untracked and modified files. Capture `git status` and a diff before approving it.
- Do not prune while a worktree is temporarily unmounted, or while another operator may be using it.
- Do not remove a worktree owned by another user or task without confirming ownership.
- Do not delete a branch just because its worktree is removed; branch cleanup is a separate decision.
- If uncommitted work is lost, stop and use `git-recovery`; do not create more checkouts over the same paths.

## Evidence to record

- Command and path, plus the full HEAD before removal.
- `git status` result and whether any work was preserved.
- Lock state and reason.
- Branch state after removal: retained, merged, deleted or unknown.
- `git worktree list --porcelain` after the operation.
- Any worktree that could not be inspected and why.

## Sources

- Git, `git-worktree(1)`, manual updated for 2.56.0 — `remove`, `prune`, `lock`, `unlock`, `move`, `repair`, `--force` twice and the main-worktree restriction. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- Git, `gitrepository-layout(5)` — `worktrees/<id>/locked` and administrative files. https://git-scm.com/docs/gitrepository-layout — accessed 2026-12-08.
- Git, `git-config(1)` — `gc.worktreePruneExpire` and worktree configuration. https://git-scm.com/docs/git-config — accessed 2026-12-08.
- Git, `git-gc(1)` — worktree pruning relationship. https://git-scm.com/docs/git-gc — accessed 2026-12-08.
- Git, `git-branch(1)` — deleting branches and checking merged state. https://git-scm.com/docs/git-branch — accessed 2026-12-08.
