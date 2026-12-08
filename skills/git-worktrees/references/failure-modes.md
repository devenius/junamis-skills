# Worktree failure modes

## When to load this reference

Load when `git worktree` refuses an operation, a path is stale or locked, a branch is occupied, a submodule is wrong, or a checkout was removed or moved unexpectedly. Diagnose the administrative state before creating or deleting anything.

## Triage sequence

1. **Do not delete the directory.** `rm -rf` bypasses Git's dirty and lock checks and leaves stale admin data.
2. **List all worktrees.** `git worktree list --porcelain`.
3. **Inspect the target.** `git status --short --branch`, full `HEAD`, branch and submodule state.
4. **Resolve the Git directories.** `git rev-parse --git-dir --git-common-dir --git-path hooks`.
5. **Check locks and prune markers.** `git worktree list -v`.
6. **Classify with the table below.**
7. **Preserve work before any forced action.**
8. **Verify after the fix.** Re-list worktrees and re-check status.

## Classes

| Class | Signature | First check |
|---|---|---|
| Path exists | `already exists` | Path contents and ownership |
| Branch occupied | `already checked out` | `git branch -vv`, worktree list |
| Missing path | `prunable` annotation | Is the directory deleted or just unmounted? |
| Locked | `locked` annotation, `remove`/`move` refusal | Lock reason and owner |
| Dirty removal | `contains modified or untracked files` | `git status`, diff, untracked list |
| Stale admin | `not a working tree`, broken gitdir link | `repair`, `prune --dry-run` |
| Moved worktree | Path changed outside Git | `repair` from the new path |
| Main moved | Linked worktrees cannot find the main repository | `repair` from the main worktree |
| Submodule | Empty directory or wrong commit | `git submodule status --recursive` |
| Hook mismatch | Expected hook did not run | `git rev-parse --git-path hooks` |
| Tool collision | Port, database, cache or container conflict | Per-worktree tooling config |
| Shared-ref surprise | Branch moved in every checkout | Shared refs are expected; re-read status |

## Path already exists

**Symptom.** `add` refuses because the target path exists and is not empty.

**Diagnosis.** Determine whether the directory is an unrelated project, an old checkout, or a path registered to a missing worktree. An existing empty directory is accepted; confirm it is the intended target.

**Recovery.** Choose a new path. If it is an old worktree, use the normal remove or prune path. Do not delete an unrelated directory to make `add` succeed.

## Branch already checked out

**Symptom.** `fatal: '<branch>' is already checked out at '<path>'`.

**Diagnosis.** `git branch -vv` shows `+` for the branch; `git worktree list --porcelain` identifies the path and HEAD.

**Recovery.** Use a new branch (`-b`), a detached checkout (`--detach`), or finish and remove the other checkout. `--force` creates two indexes for one branch and is not a fix. If two checkouts are truly required, use a separate clone or distinct branches.

## Missing but registered path

**Symptom.** `git worktree list` marks the entry `prunable`; the directory is gone.

**Diagnosis.** Confirm the directory is actually deleted, not on an unmounted or disconnected volume. Check the lock marker and whether the path is on removable storage.

**Recovery.** `git worktree prune --dry-run`, then `git worktree prune` with approval. If the path is temporarily unavailable, lock the worktree instead of pruning it.

## Locked worktree

**Symptom.** `remove` or `move` refuses because the worktree is locked.

**Diagnosis.** `git worktree list -v` shows the reason. Confirm the owner and whether the lock still applies.

**Recovery.** `git worktree unlock <path>` only with owner approval. Removal of a locked worktree requires `--force` twice; treat that as a deliberate destructive action. Unlocking also makes the worktree eligible for prune and move.

## Dirty removal

**Symptom.** `remove` refuses because of modified or untracked files.

**Diagnosis.** Read `git status`, the tracked diff and the untracked list. Check ignored files separately; `--force` can remove them too.

**Recovery.** Commit, push, stash or copy the work. Then remove cleanly. Use `--force` only with explicit approval and a record of what was discarded.

## Stale admin or moved directory

**Symptom.** `not a working tree`, `invalid gitdir`, or the worktree cannot find the common repository.

**Diagnosis.** Check the `.git` file, the `gitdir` file under `$GIT_COMMON_DIR/worktrees/<id>`, and whether the main worktree moved.

**Recovery.**
- Moved linked worktree: run `git worktree repair` from the new path.
- Moved main worktree: run `git worktree repair` from the main worktree and pass linked paths.
- Deleted directory: prune, not repair.
- Do not hand-edit `gitdir` unless repair is unavailable and the exact paths are known.

## Submodule problems

**Symptom.** The submodule directory is empty, at the wrong commit, or blocks a move/removal.

**Diagnosis.** `git submodule status --recursive`, `.gitmodules`, and the superproject's gitlink. Check whether the submodule itself has uncommitted work.

**Recovery.** Initialize and update at the recorded commit in that worktree. Preserve submodule work before removal. `git worktree move` refuses linked worktrees containing submodules; relocate deliberately or recreate the worktree. Multiple-checkout submodule support is incomplete, so test rather than assume.

## Hook mismatch

**Symptom.** A commit in a linked worktree does not run the hook that runs in the main worktree.

**Diagnosis.** `git rev-parse --git-path hooks` and `git config --get core.hooksPath`. Default hooks resolve through the common Git directory, so compare the resolved path and any override before assuming the hook is missing.

**Recovery.** Install in the shared hooks path or set a reviewed `core.hooksPath`; a relative `core.hooksPath` resolves from each worktree root. Do not copy hooks from an untrusted branch.

## Tooling collision

**Symptom.** Port already in use, tests truncate another checkout's database, containers replace each other, or a cache serves stale output.

**Diagnosis.** Compare environment files, ports, database names, Compose project names, cache directories and generated paths across worktrees.

**Recovery.** Assign unique names and paths per worktree; regenerate path-bearing files; rebuild caches. Do not disable isolation checks to make the collision disappear.

## Shared-ref surprise

**Symptom.** A fetch, branch move or commit appears in another worktree.

**Diagnosis.** This is expected: refs and objects are shared; only `HEAD`, index and files are private.

**Recovery.** Re-read status in the affected worktree. Do not reset a shared ref to restore one checkout's view. If a branch moved unexpectedly, treat it as a ref-safety question and involve `git-recovery` if work was lost.

## Report template

```text
Worktree:     <path>
Git dirs:     <git-dir, common-dir>
HEAD/branch:  <full commit and branch or detached>
State:        <locked | prunable | dirty | clean | unknown>
Class:        <table class>
Evidence:     <commands and output references>
Work at risk: <commits, uncommitted files, submodule state>
Safe next:    <repair | prune dry-run | unlock | user action>
Unverified:   <paths or storage not inspected>
```

Never claim a worktree was removed, pruned, moved or repaired without the command output.

## Sources

- Git, `git-worktree(1)`, manual updated for 2.56.0 — add/remove/prune/lock/move/repair behavior and `--force` requirements. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- Git, `gitrepository-layout(5)` — worktree administrative files. https://git-scm.com/docs/gitrepository-layout — accessed 2026-12-08.
- Git, `git-submodule(1)` — initialization and status. https://git-scm.com/docs/git-submodule — accessed 2026-12-08.
- Git, `githooks(5)` — hook path resolution. https://git-scm.com/docs/githooks — accessed 2026-12-08.
- Git, `git-branch(1)` — occupancy markers and branch deletion. https://git-scm.com/docs/git-branch — accessed 2026-12-08.
