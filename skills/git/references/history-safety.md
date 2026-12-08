# Git history safety

## When to load this reference

Load before any operation that can move a shared ref, discard working-tree state, delete objects or rewrite commit IDs. Use it to classify the action, name the backup and approval, and choose a non-destructive alternative.

## Classification

| Class | Examples | Scope of loss | Default posture |
|---|---|---|---|
| Additive | New commit, new branch, new tag, `git revert`, `git fetch`, `git stash`, notes | None; previous commits remain reachable | Proceed after normal review |
| Local rewrite | `commit --amend`, `rebase`, `reset --soft/--mixed`, fixup/autosquash | Commit IDs in the current branch; reflog can recover for a period | Confirm the commits are unpublished and unshared |
| Shared rewrite | `push --force`, rebase of a published branch, tag move/delete, branch delete, history filtering | Other clones, reviews, CI and deployments diverge | Require a backup ref, explicit approval and consumer coordination |
| Working-tree destruction | `reset --hard`, `clean -fdx`, `restore`/`checkout -- .`, `stash drop/clear` | Uncommitted and untracked files | Stop; preserve or stash first |
| Object deletion | `gc --prune=now`, `reflog expire --expire=now`, aggressive prune | Unreachable commits and blobs | Treat as irreversible unless a backup exists |
| Administrative deletion | `worktree remove --force`, `worktree prune`, branch `-D` | Checkout or ref plus its reachability | Confirm ownership, status and backup |

A technically local command can still rewrite a shared ref: `git reset --hard` moves the current branch. Classify by what the ref update affects, not by whether the command runs locally.

## Decision rules

1. **Is the commit reachable from a shared ref?** Check `git branch -r --contains <commit>` and the hosting's default/protected branches. If yes, assume other people, CI and possibly production depend on it.
2. **Has it been reviewed, merged or deployed?** A commit ID in a release record, tag, pull request or deployment log is shared evidence. Rewriting it invalidates that record.
3. **Is there a known-good ref?** Record the exact full commit ID and propose `git branch backup/<purpose> <id>` or `git tag backup/<purpose> <id>`. The user creates it.
4. **Is a reflog sufficient?** No. Reflogs are local, expire (default 90 days for reachable and 30 days for unreachable entries), and do not exist on the remote or in other clones.
5. **Can the outcome be achieved additively?** Prefer `git revert` for a shared bad commit, a new commit for a fix, and a new branch or tag for an experiment. Revert is additive and reviewable.
6. **Who must approve?** Shared rewrites, protected-branch changes, tag moves/deletes, object deletion and forced worktree removal need an explicit owner decision. Record the approver and the reason.
7. **What is the rollback?** Name the backup ref, the old commit ID and the exact restore command. If no rollback exists, do not proceed.

## Guarded force-push

`git push --force` overwrites the remote ref without checking what is there. Safer options:

- `--force-with-lease` refuses the update if the remote-tracking ref is not what you last fetched. It still permits an overwrite when your expectation is stale but unchanged locally.
- `--force-with-lease=<ref>:<expect>` pins the exact expected remote value.
- `--force-if-includes` additionally requires that the remote-tracking tip has been integrated locally.

These reduce the chance of clobbering an unseen commit; they do not make rewriting a shared branch acceptable. Coordinate consumers, announce the change and prefer a revert on shared history. Never make force-push the first step.

## Destructive command matrix

| Command | What it changes | Safer alternative |
|---|---|---|
| `git reset --soft <commit>` | Moves branch, keeps index and working tree | Usually safe locally; confirm branch is not shared |
| `git reset --mixed <commit>` | Moves branch, resets index, keeps working tree | `git restore --staged` for index-only changes |
| `git reset --hard <commit>` | Moves branch, resets index and working tree | Stash or commit first; use `git restore` on named paths |
| `git clean -fdx` | Deletes untracked and ignored files | `git clean -ndx` first; remove named paths |
| `git restore <path>` | Discards working-tree changes | Copy or stash the file first |
| `git checkout -- .` | Discards all working-tree changes | Restore named paths after review |
| `git branch -D <branch>` | Deletes a branch even if unmerged | `git branch -d`; verify merged status |
| `git tag -d <tag>` | Deletes a local tag; a later push can delete remote | Confirm consumers; tags are release identity |
| `git stash drop/clear` | Deletes stash entries | Keep until the work is merged or backed up |
| `git gc --prune=now` | Drops unreachable objects immediately | Default `gc`; investigate before pruning |
| `git reflog expire --expire=now` | Removes recovery history | Leave defaults unless policy requires otherwise |
| `git worktree remove --force` | Deletes a dirty worktree | Inspect status, preserve work, remove cleanly |

`git filter-repo` is a separate tool, not core Git. History filtering is a shared rewrite with its own backup, coordination, mirror and hosting steps; do not treat it as a local cleanup.

## Reflog limits

- `git reflog` records local ref updates; `git reflog show <ref>` shows one ref.
- Defaults come from `gc.reflogExpire` (90 days) and `gc.reflogExpireUnreachable` (30 days).
- Reflogs are not transferred by fetch or push. A fresh clone has no history of commits it never saw.
- `git reflog expire` and `git gc --prune=now` can remove the evidence recovery depends on. Do not run them during an investigation.

## Safe sequence for a risky change

1. Capture `git status`, the current branch, full `HEAD`, upstream and `git worktree list --porcelain`.
2. Identify every consumer: remote branches, open reviews, tags, release records, CI and other worktrees.
3. Create or propose a backup ref at the exact current tip. Verify it resolves to the same commit.
4. Write the plan: commands, expected result, rollback, approver and stop condition.
5. Prefer an additive route when it satisfies the goal.
6. Let the user execute the rewrite or destructive command. Do not run it.
7. Verify the new ref, the backup and the working tree. Report what changed and what remains unverified.

## Evidence rules

- Record full commit IDs for the old tip, new tip and backup.
- Record whether the branch is protected and whether force-push is allowed; if the host setting was not inspected, say so.
- Do not describe a reflog as a backup or a remote-tracking ref as the remote's live state.
- Never claim a push, reset, prune, worktree removal or history rewrite was executed by this skill.

## Sources

- Git, `git-push(1)` — `--force`, `--force-with-lease`, `--force-if-includes` and rejection behavior. https://git-scm.com/docs/git-push — accessed 2026-12-08.
- Git, `git-reset(1)`, `git-restore(1)` and `git-clean(1)` — index, working-tree and untracked-file effects. https://git-scm.com/docs/git-reset and https://git-scm.com/docs/git-clean — accessed 2026-12-08.
- Git, `git-reflog(1)` — local-only logs and 90/30-day default expiry. https://git-scm.com/docs/git-reflog — accessed 2026-12-08.
- Git, `git-gc(1)` — reachability, pruning and `--prune` semantics. https://git-scm.com/docs/git-gc — accessed 2026-12-08.
- Git, `git-worktree(1)` — removal, `--force`, lock and prune. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- Pro Git, 2nd edition, Ch. 7 "Rewriting History" — the caution that rewritten commits are new commits. https://git-scm.com/book/en/v2/Git-Tools-Rewriting-History — accessed 2026-12-08.
- Git, `v2.56.1` release notes — current security release. https://github.com/git/git/tree/master/Documentation/RelNotes — accessed 2026-12-08.
