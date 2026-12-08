# Conflict and bisect

## When to load this reference

Load when `git status` reports a merge, rebase, cherry-pick, revert or `am` in progress; when a conflict must be resolved without losing either side; or when a regression must be narrowed to a commit. Load it before running `--continue`, `--abort` or `--skip`.

## Interrupted operations

| Operation | State left behind | Continue | Return to start | Keep state, forget operation |
|---|---|---|---|---|
| Merge | `MERGE_HEAD`, `MERGE_MSG`; unmerged index entries | `git merge --continue` after staging the resolution | `git merge --abort` | `git merge --quit` where supported |
| Rebase | `.git/rebase-merge` or `.git/rebase-apply`; `REBASE_HEAD` in some states | `git rebase --continue` | `git rebase --abort` | `git rebase --quit` |
| Cherry-pick | `CHERRY_PICK_HEAD`; sequencer state | `git cherry-pick --continue` | `git cherry-pick --abort` | `git cherry-pick --quit` |
| Revert | `REVERT_HEAD`; sequencer state | `git revert --continue` | `git revert --abort` | `git revert --quit` |
| `git am` | `.git/rebase-apply`; patch state | `git am --continue` | `git am --abort` | `git am --quit` |
| Bisect | `BISECT_LOG`, `BISECT_START`, `refs/bisect/*` | next `good`/`bad`/`skip` | `git bisect reset` | not applicable |

Read `git status` first. It names the operation and the exact subcommands available. Do not delete `.git/MERGE_HEAD`, `.git/rebase-merge` or `.git/sequencer` by hand; that leaves a half-applied state that is harder to recover than an abort.

`--abort` generally returns to the pre-operation state and discards the partial result. `--quit` forgets the operation state but leaves `HEAD`, the index and the working tree where they are; it is useful when the operation should not continue but the files must be kept. `--skip` drops the current commit or patch and continues, which is only correct when that change is genuinely irrelevant.

Before aborting a long rebase, create a rescue branch at the current state if the partial result has value. That is a write; the user performs it.

## Resolving a conflict

A conflicted path has up to three index stages:

| Stage | Meaning | Inspect with |
|---|---|---|
| 1 | Common ancestor (base) | `git show :1:<path>` |
| 2 | Current side ("ours") | `git show :2:<path>` |
| 3 | Incoming side ("theirs") | `git show :3:<path>` |

`git diff --cc -- <path>` shows the combined diff. `git diff` shows conflict markers in the working tree. The labels are relative to the operation, not to the branch you have in mind: during `git rebase` and `git pull --rebase`, "ours" is the upstream side being rebased onto and "theirs" is your commit being replayed. Confirm by reading the stages, not by trusting the label.

Resolution procedure:

1. Read the base, ours and theirs versions and the surrounding callers or tests.
2. Edit the file to the intended final content. Preserve both changes when they are independent; choose a side only when the other is obsolete.
3. Remove every conflict marker. `git diff --check` reports leftover markers and whitespace errors.
4. Stage only the resolved path. On Git 2.56 and later, `git add --resolved` considers only unmerged paths, scans regular files for markers and refuses to stage anything if a selected file still contains one. On older versions, `git add <path>` and re-check the diff.
5. Run the smallest test that exercises the merged behavior. A clean index is not a correct merge.
6. Continue the operation, or abort if the resolution shows the operation itself was wrong.

Useful aids:

- `git restore --conflict=diff3 -- <path>` or `git checkout --conflict=diff3 -- <path>` recreates markers with the common ancestor, making intent easier to see. `merge.conflictStyle` can default to `diff3` or `zdiff3`.
- `git mergetool` opens the configured tool. Treat a tool's automatic result as a proposal; review the file and test it.
- `git rerere` records and reuses resolutions when `rerere.enabled` is set. It is not enabled by default, only helps with repeated conflicts, and can replay a wrong resolution. Review what it applied; `--no-rerere-autoupdate` keeps the result out of the index until checked.
- `git restore --ours -- <path>` and `--theirs` select a whole side. They are a last resort for generated files or when one side is known to be obsolete; they discard the other side entirely.

Never commit with markers. Never resolve by deleting the other side's tests to make the build green.

## Abort or continue

| Situation | Choose |
|---|---|
| The operation is correct and the conflict is understood | Resolve, test, continue |
| The operation is correct but one commit is irrelevant or already applied | `--skip` that commit, then continue |
| The operation itself was wrong (wrong base, wrong branch, wrong order) | `--abort`, then prepare a new operation |
| The partial result is valuable but the operation cannot finish | Create a rescue branch, then `--quit` or `--abort` |
| The conflict involves a secret or generated credential | Stop; do not print it; route to `git-security` and `security-secrets` |

An abort is not a failure. It is the correct action when continuing would bake a wrong decision into history.

## Bisect

Bisect needs a **known bad** revision and one or more **known good** revisions. It checks out candidates and narrows the range until it finds the first bad commit.

```text
git bisect start
git bisect bad <bad-rev>
git bisect good <good-rev>
# test the checked-out candidate
git bisect good        # or: git bisect bad
git bisect reset       # return to the commit checked out before start
```

| Need | Command | Note |
|---|---|---|
| General terms instead of good/bad | `git bisect start --term-old <old> --term-new <new>` | Terms cannot mix with good/bad in one session |
| Ignore merge topology | `git bisect start --first-parent` | Reports the merge that introduced the regression; ancestors are not tested |
| Test without a working tree | `git bisect start --no-checkout` | Updates `BISECT_HEAD` instead of checking out |
| Skip an untestable commit | `git bisect skip` | Also accepts a revision or range |
| Ask for the next candidate | `git bisect next` | Useful after inspecting a different revision |
| Record and replay decisions | `git bisect log`, `git bisect replay <file>` | Edit the log after `reset` to correct a mistake |
| Clean up automatically when found | `git bisect run --reset-when-found <cmd>` | Git 2.56; default returns to the original checkout, `found` leaves the culprit checked out |

`git bisect run <cmd>` interprets exit status: **0** means good/old, **1–127 except 125** means bad/new, **125** means skip, and any other status aborts the bisect. A script that exits 255, or is killed by a signal, will stop the run. Make the test deterministic and independent of network access or shared state. Print a decision, not a secret.

When the bisect finishes, `refs/bisect/bad` points at the first bad commit. Inspect it with `git show --stat` and `git log -1`, reproduce the failure at that commit, and then choose the response: revert it, fix it forward, or continue investigating. Do not assume the culprit is the root cause; a merge commit may only be where a branch landed.

If the result is implausible, check that the initial good and bad revisions were correct and that the test was measuring the same thing at every step. `git bisect log` is the record; edit it and `replay` rather than guessing a new range.

## Sources

- Git project, `git-bisect` manual, current documentation: start, terms, `--first-parent`, `--no-checkout`, skip, log/replay, `run` exit codes, `--reset-when-found`. https://git-scm.com/docs/git-bisect — accessed 2026-12-08.
- Git project, `git-cherry-pick` manual, current documentation: conflict state, `CHERRY_PICK_HEAD`, sequencer subcommands, `-m`. https://git-scm.com/docs/git-cherry-pick — accessed 2026-12-08.
- Git project, `git-revert` manual, current documentation: `REVERT_HEAD`, sequencer subcommands, merge reverts. https://git-scm.com/docs/git-revert — accessed 2026-12-08.
- Git project, `git-restore` manual, current documentation: `--ours`, `--theirs`, `--merge`, `--conflict`. https://git-scm.com/docs/git-restore — accessed 2026-12-08.
- Git project, `git-rerere` manual, current documentation: recorded resolutions, `rerere.enabled`, autoupdate. https://git-scm.com/docs/git-rerere — accessed 2026-12-08.
- Git project, `Documentation/RelNotes/2.56.0.adoc`, 2026-09-28: `git add --resolved` and `git bisect --reset-when-found`. https://github.com/git/git/blob/v2.56.0/Documentation/RelNotes/2.56.0.adoc — accessed 2026-12-08.
