# Reflog and reset

## When to load this reference

Load when a ref moved, a branch tip is uncertain, or you must choose between `reset`, `restore` and `revert`. Load it before preparing any command that changes `HEAD`, the index or a working-tree path.

## Reflog model

A reflog records when a ref tip changed **in this local repository**. `HEAD@{2}` means "where HEAD pointed two moves ago"; `main@{one.week.ago}` means where `main` pointed a week ago locally. Reflogs are not pushed, not cloned, not shared across machines, and include a per-worktree HEAD log. A server-side "undo" is a different mechanism and is hosting-specific.

| Question | Read-only command | Interpretation |
|---|---|---|
| What happened recently? | `git reflog show --date=iso` | HEAD movements, including branch switches |
| What did this branch do? | `git reflog show --date=iso <branch>` | Branch-specific movements |
| Which refs have reflogs? | `git reflog list` | Refs with a log in this worktree; verify support on old Git |
| Does HEAD have one? | `git reflog exists HEAD` | Exit status, no output |
| Where was HEAD before the last action? | `git rev-parse HEAD@{1}` | A candidate SHA, not a guarantee the object is present |
| What changed in that entry? | `git show --stat <sha>` and `git log --oneline <sha>` | Content and ancestry |
| Is the old tip still reachable? | `git branch --contains <sha>` and `git fsck --unreachable` | Reachability, not recoverability after pruning |

Reflog entries are easy to misread. `HEAD@{1}` is the previous **HEAD** position, which may be a different branch after a switch. The reflog message (for example `reset: moving to HEAD~1`) describes the action, not the user's intent. Confirm the candidate by content, author, date and parent, not by position alone.

## Expiry and garbage collection

| Setting | Default | Effect |
|---|---|---|
| `gc.reflogExpire` | 90 days | Reachable reflog entries older than this are pruned |
| `gc.reflogExpireUnreachable` | 30 days | Unreachable entries older than this are pruned |
| `gc.pruneExpire` | 2 weeks | Loose objects older than this may be pruned by `git gc` |

`git gc` also prunes reflog entries and stale worktree metadata. `git gc --prune=now` prunes loose objects regardless of age and increases corruption risk if another process is writing. `git reflog expire --expire=now --all` removes the history that makes reflog recovery possible. Neither is a safe cleanup step during an incident.

A rescue ref protects an object from pruning. A reflog entry alone does **not** guarantee the object survives a future `gc`, and a branch reflog is removed when the branch is deleted. If the object matters, create a branch or tag at it after the user approves; that is a write.

## Reset modes

`git reset [<mode>] <commit>` moves the current branch tip and sets `ORIG_HEAD` to the previous tip before the operation. The mode controls the index and working tree.

| Mode | HEAD | Index | Working tree | Use when |
|---|---|---|---|---|
| `--soft` | Moves | Unchanged | Unchanged | Combine or re-commit work; all changes become staged |
| `--mixed` (default) | Moves | Reset to commit | Unchanged | Unstage everything; changes remain in the working tree |
| `--hard` | Moves | Reset to commit | Overwritten to match; may overwrite untracked files and removes tracked files not in the commit | Discard work deliberately, with a backup |
| `--merge` | Moves | Reset | Keeps changes that differ between index and working tree; aborts if a path changed in both | Clear unmerged index entries |
| `--keep` | Moves | Reset | Keeps local changes; aborts if a path changed in both | Move a branch while preserving unrelated local edits |

`git reset <path>` is different: it updates only the staged version of the named paths and does not move `HEAD`. It is equivalent to `git restore --staged <path>`.

`ORIG_HEAD` is set by reset and by several other operations that move the tip. It is one previous position, not a full history. Read it with `git rev-parse ORIG_HEAD`; do not assume it points where you expect after a chain of commands.

## Restore

`git restore` restores paths, not commits. By default it restores the working tree from the index; with `--staged` it restores the index from `HEAD`; with both it restores both. `--source=<tree>` selects another commit, branch or tag.

| Goal | Command shape | Note |
|---|---|---|
| Undo unstaged edit to one file | `git restore -- <path>` | Overwrites the working-tree file |
| Unstage a file | `git restore --staged <path>` | Index only |
| Restore index and working tree | `git restore --staged --worktree -- <path>` | Overwrites both |
| Take a file from an older commit | `git restore --source=<rev> -- <path>` | Does not move the branch |
| Recreate conflict markers | `git restore --merge -- <path>` | Uses the unmerged index stages |
| Choose one conflict side | `git restore --ours -- <path>` or `--theirs` | Sides can be swapped during rebase; read stages first |

Before restoring a path, capture `git diff -- <path>` and `git diff --cached -- <path>`. `restore` does not ask for confirmation. If the edit is valuable, save it to a patch or copy it outside the repository first. With a directory pathspec, the default no-overlay mode removes tracked files that are absent from the source; use a file path or check the overlay behavior before restoring a tree.

## Reset, restore or revert

| Intent | Command | Why |
|---|---|---|
| Undo a local, unpublished commit and keep the changes | `git reset --soft HEAD~1` | Moves the branch; work stays staged |
| Undo a local commit and discard its changes | `git reset --hard HEAD~1` | Destructive; requires a rescue ref or backup |
| Undo one file to an earlier version | `git restore --source=<rev> -- <path>` | Path-scoped; no history change |
| Undo a published commit on a shared branch | `git revert <sha>` | Adds an inverse commit; does not rewrite history |
| Undo a merge on a shared branch | `git revert -m <parent> <merge>` | Records that the merge's changes are not wanted; later merges need care |
| Return to the pre-operation state | `git reset --hard ORIG_HEAD` or the operation's `--abort` | The abort is usually clearer and handles operation state |

`revert` requires a clean working tree. It can conflict; the sequencer then supports `--continue`, `--skip`, `--abort` and `--quit`. `revert -m 1` is not a generic answer: parent 1 is the mainline of that merge, and reverting a merge changes what future merges bring back.

## Preparing a safe recovery

1. Record `git rev-parse HEAD`, `git rev-parse ORIG_HEAD`, `git status --short`, `git reflog show --date=iso -n 20` and the diffs that matter.
2. Identify the target by content, not only by `HEAD@{n}`.
3. Create a rescue ref at the current tip and, if the target is unreachable, at the target. Both are writes; ask first.
4. Prefer a path-scoped `restore` over a repository-wide `reset`.
5. Prefer `revert` over `reset` when the commit is shared.
6. State the before and after SHA, the affected paths and the rollback.
7. Verify with `git rev-parse`, `git diff --exit-code`, `git status` and the project tests.

## Sources

- Git project, `git-reflog` manual, current documentation: reflog syntax, `list`/`exists`/`expire`, expiry defaults and `--single-worktree`. https://git-scm.com/docs/git-reflog — accessed 2026-12-08.
- Git project, `git-reset` manual, current documentation: modes, path form, `ORIG_HEAD`, `--recurse-submodules`. https://git-scm.com/docs/git-reset — accessed 2026-12-08.
- Git project, `git-restore` manual, current documentation: `--source`, `--staged`, `--worktree`, `--ours`, `--theirs`, `--conflict`. https://git-scm.com/docs/git-restore — accessed 2026-12-08.
- Git project, `git-revert` manual, current documentation: `-m`, `--no-commit`, sequencer subcommands. https://git-scm.com/docs/git-revert — accessed 2026-12-08.
- Git project, `git-gc` manual, current documentation: `--prune=<date>`, `gc.pruneExpire`, `--prune=now` risk. https://git-scm.com/docs/git-gc — accessed 2026-12-08.
