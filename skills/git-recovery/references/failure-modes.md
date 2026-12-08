# Failure modes

## When to load this reference

Load when the first recovery attempt did not restore the expected state, when a command's effect is uncertain, when someone proposes a destructive shortcut, or when the task must be reported as blocked.

## Diagnosis sequence

Work in this order; do not skip to a command.

1. **What changed?** The last command, its arguments and its timestamp. A reflog message is a clue, not a full explanation.
2. **What state is expected?** A SHA, a file hash, a branch name, a passing test. Without this, "recovered" is undefined.
3. **Does the object exist?** `git cat-file -t <sha>` and `git show --stat <sha>`. If the object is gone, stop looking for a Git command that will recreate it.
4. **Is it reachable?** `git branch --contains <sha>`, `git tag --contains <sha>`, `git fsck --unreachable --no-reflogs`.
5. **Is a backup available?** A mirror, bundle, another clone, a teammate's copy, a filesystem snapshot. Prefer the backup over a risky local repair.
6. **What is the least destructive action?** Path restore before branch reset; rescue ref before garbage collection; revert before rewrite.
7. **What is the rollback for that action?** If there is none, do not propose it without a backup and explicit approval.

## Commands that commonly make recovery worse

| Command | Why it is dangerous | Safer alternative |
|---|---|---|
| `git reset --hard <rev>` | Moves the branch and overwrites tracked files; may overwrite untracked files and removes tracked files not in the target | Capture diffs, create a rescue ref, then reset only if that is the intent |
| `git clean -fdx` | Deletes untracked and ignored files permanently | List with `git clean -ndx` first; recover files before cleaning |
| `git restore .` or `git checkout .` | Overwrites every working-tree change from the index | Restore named paths after diffing them |
| `git gc --prune=now` | Prunes loose objects regardless of age; concurrent writers increase corruption risk | Create rescue refs; use normal `git gc` only after recovery |
| `git reflog expire --expire=now --all` | Deletes the map to old tips | Leave reflogs alone until the object is secured |
| `git prune` | Removes unreachable objects | `git prune -n` to inspect; rescue refs first |
| `git filter-repo` or `git filter-branch` | Rewrites every affected SHA; requires coordination and a mirror | Recover first; treat rewrite as a separate approved project |
| `git push --force` | Replaces remote history; other clones and automation may lose work | Revert on shared history; force only with a lease and a plan |
| `git branch -D <name>` | Deletes the branch and its reflog | `git branch -d` refuses unmerged work; preserve the tip first |
| `git stash clear` | Drops all stash entries and makes them prunable | Apply or branch the stash before clearing |
| `git update-ref -d <ref>` | Deletes a ref without the safety checks of porcelain | Use `git branch -d`/`git tag -d`, after a rescue ref |
| `rm -rf .git` or re-initialising over the repository | Destroys reflogs, refs and operation state | Never; copy the repository and diagnose |

A fresh clone is not a recovery step. It discards local reflogs, unpushed commits, stashes and operation state. Use it only as a comparison copy, never as an overwrite of the damaged repository.

## Wrong-side conflict resolution

| Symptom | Likely cause | Correction |
|---|---|---|
| Code from the branch you were rebasing disappeared | `--ours`/`--theirs` were interpreted as branch names, not operation sides | Recreate the operation with `--conflict=diff3`; read stages 1/2/3 |
| Build passes but a feature is missing | One side was selected wholesale for a file with independent changes | Re-merge the file by intent; restore the lost side from the stage or commit |
| Conflict markers committed | Staging happened before editing finished | Fix in a new commit; do not rewrite published history to hide it |
| Generated file conflicts repeatedly | Both sides regenerate it | Choose the generated result from the correct source, or exclude it from the merge by policy |

Rebase swaps the meaning of "ours" and "theirs" relative to a merge. The only reliable check is the index stage content and the commit being replayed.

## Recovery of the recovery

- **Reset twice?** The first reset's old tip is in `ORIG_HEAD` and `HEAD@{1}`; the second reset's old tip is now `HEAD@{1}`. Walk the reflog by content, not by a fixed offset.
- **Aborted the wrong operation?** The partial result may be in the reflog, rerere records, editor history or a build artifact. Do not rerun the same operation blindly.
- **Deleted the branch?** Check the `HEAD` reflog if it was checked out; then `git fsck --lost-found`. Copy the repository before any gc.
- **Ran gc after losing the object?** If no rescue ref, bundle, mirror or other clone exists, the object is likely gone. Say so; do not invent a recovery.
- **Force-pushed over a teammate?** Stop pushing. Their clone and local reflog may have the old tip; the hosting platform may retain it. Recovery is a coordination task, not a local command.
- **Recovered content contains a secret?** Stop. Do not print, diff or commit it. Revoke and rotate first; route to `git-security` and `security-secrets`.

## Reporting blocked work

Use a short, evidence-based report:

```text
Status: blocked
Failure class: <lost ref | lost object | interrupted operation | conflict | regression>
Evidence: <reflog entries, fsck output, SHAs, paths>
What still exists: <refs, objects, backups, teammate copies>
What is missing: <object, file, permission, version, approval>
Options: <least destructive first, with risk>
Decision needed: <owner and exact question>
Not verified: <checks that could not run>
```

Do not present a prepared command as executed. Do not present an unrun test as passing. Do not promise that a hosting platform retains a force-pushed commit unless its documentation or an administrator confirms it.

## Sources

- Git project, `git-reset`, `git-restore`, `git-clean`, `git-gc`, `git-prune`, `git-reflog` manuals, current documentation: command effects and destructive options. https://git-scm.com/docs — accessed 2026-12-08.
- Git project, `git-filter-branch` manual, current documentation: rewrite hazards and the recommendation to use a dedicated filtering tool. https://git-scm.com/docs/git-filter-branch — accessed 2026-12-08.
- Git project, `git-stash` manual, current documentation: `clear`, `drop`, apply versus pop. https://git-scm.com/docs/git-stash — accessed 2026-12-08.
