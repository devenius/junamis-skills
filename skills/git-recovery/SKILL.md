---
name: git-recovery
description: "Recover lost commits, files and interrupted Git operations by classifying the failure, reading the reflog and object database, and choosing the least destructive revert, restore, reset or continuation. Use after a bad reset, amend, rebase, force-push, branch deletion or conflict, or when a regression must be bisected. Read-only inspection first; the user executes every write and history rewrite."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: git
  category: developer-tooling
  kind: capability
---

# Git recovery

## Purpose and activation

Outcome: the intended commit, file or operation state is identified and restored with evidence that the result is correct. The skill classifies the failure **before** naming a command, preserves what still exists, and prefers the least destructive mechanism. Inspection is read-only; the user runs resets, rebases, restores, force-pushes and any history rewrite.

Activate when:

- Commits disappear after `git reset --hard`, `git commit --amend`, an interactive rebase, a force-push or a deleted branch.
- A tracked file is overwritten or removed and an earlier version is needed.
- A merge, rebase, cherry-pick, revert or `git am` stopped on a conflict or left repository state behind.
- A published commit must be undone without rewriting shared history.
- A regression has an unknown origin and must be narrowed to a commit.
- A stash, an unreachable object or a dangling commit may still hold work.
- You need to explain what a recovery command will change before the user runs it.

This capability owns local history and working-tree recovery. It does not own deployed rollback, branch strategy, signing policy or secret rotation.

## When not to use

- **A deployed release is unhealthy.** Use `reliability-rollback`; a code revert in Git is not a deployment rollback.
- **You are choosing a branch model, merge strategy or review policy.** Use `git-workflow`; recovery handles the aftermath, not the prevention model.
- **A branch is checked out in another worktree or a worktree must be pruned.** Use `git-worktrees`; do not reset a branch another worktree occupies.
- **The task is to remove a secret from history, change signing or install a hook.** Use `git-security`; secret lifecycle and rotation belong to `security-secrets`.
- **The object store is corrupt, a ref backend is broken, or the repository format is the question.** Use the `git` family for object-model and repository-shape diagnosis.
- **The intent is a cosmetic history rewrite, or a rewrite of published history as a first step.** Out of scope. Recover the state; do not rewrite to hide a mistake.
- **Undo is requested on a hosting platform's pull request, release or protected branch.** Use the hosting documentation; a local reflog does not describe the server's state.
- **A write is expected from the agent.** The user performs every command that changes refs, the index or the working tree.

## Project discovery

Inspect read-only before proposing recovery. Record output; do not print credentials from remote URLs or full config.

| Area | Evidence to collect |
|---|---|
| Git version | `git --version`; feature support differs, and older installations may lack `git restore`, `git switch`, `git add --resolved` or newer `git bisect` options. |
| Repository state | `git rev-parse --show-toplevel`, `git status --short --branch`, whether HEAD is detached, and `git rev-parse HEAD`. |
| Operation in progress | `git status` names the operation; check `MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REVERT_HEAD`, `.git/rebase-merge`, `.git/rebase-apply`, `.git/sequencer` and `BISECT_LOG`. |
| Reflog | `git reflog show --date=iso`, `git reflog show --all`, `git reflog exists HEAD`; note that reflogs are local, include a per-worktree HEAD log, and expire. |
| Refs and graph | `git branch -vv`, `git log --oneline --decorate --graph -n 30`, `git merge-base`, and `git worktree list` for branch occupancy. |
| Candidate objects | `git fsck --unreachable --no-reflogs`, `git fsck --lost-found`, `git count-objects -v`; these can be expensive and `--lost-found` writes files. |
| Working-tree evidence | `git diff`, `git diff --cached`, `git stash list`, and a copy of modified files before any overwrite. |
| Remotes and config | Remote names only; scoped config such as `git config --show-origin --get-regexp '^(gc\.|core\.|rebase\.|merge\.|rerere\.)'`. Do not dump all config. |
| Constraints | Shared versus private branch, remote host and protected-branch expectations, signing requirements, submodules, LFS or partial-clone use, CI checks, and the exact expected commit or file content. |

If the expected state is not stated, ask for a commit SHA, file hash, branch name or reproducible test. "Get my work back" is not an acceptance criterion.

## Workflow

1. **Classify the failure.** Do not start with a command. Name which category applies, because each has a different recovery path.

   | Class | Typical evidence | First safe move |
   |---|---|---|
   | Ref moved, branch deleted | Reflog shows an older tip; branch no longer exists | Locate the old SHA; create a rescue ref after approval |
   | Commit lost after amend, rebase or reset | `HEAD@{1}` or `ORIG_HEAD` differs; old commit still reachable | Inspect the old commit; branch or cherry-pick it |
   | Working-tree file lost or overwritten | `git diff` shows loss; file exists in HEAD or a commit | Diff the candidate version, then restore the path |
   | Interrupted operation | `git status` names merge, rebase, cherry-pick, revert or am | Decide continue, skip, abort or quit before touching files |
   | Conflict | Unmerged paths and conflict markers | Read all three stages; resolve by intent, not by side |
   | Unknown regression | A good and a bad revision exist | Bisect with a deterministic test |
   | Published commit is wrong | Commit is on a shared branch | Revert it; do not reset shared history |
   | Object pruned or never committed | `fsck` finds nothing; file was never staged | Stop; use filesystem, editor or backup recovery |

2. **Freeze and preserve evidence.** Record `git status`, `git rev-parse HEAD`, `git reflog --date=iso`, `git diff` and `git diff --cached` before changing anything. Copy the repository directory including `.git/logs`, or create a bundle, if the recovery is high risk. A mirror clone copies refs and objects but not the source reflog; copy `.git/logs` separately when reflog evidence matters.

3. **Read the reflog and graph.** Find candidate SHAs by message and time, then inspect content with `git show --stat <sha>`, `git log --oneline <sha>`, `git branch --contains <sha>` and `git diff <sha> <expected>`. A reflog entry is a pointer, not proof that the object survived garbage collection.

4. **Locate the object.** Use `git fsck --unreachable --no-reflogs` and `git fsck --lost-found` only when the reflog has no answer. `git cat-file -p <sha>` inspects a commit, tree or blob; `git ls-tree` lists a tree. Do not prune or expire anything while evidence is still being collected.

5. **Choose the least destructive mechanism.** Prepare the command and state its exact effect before the user runs it.

   | Goal | Preferred mechanism | Risk |
   |---|---|---|
   | Restore one path from a commit | `git restore --source=<rev> -- <path>` or `git checkout <rev> -- <path>` | Overwrites uncommitted changes in that path |
   | Unstage without losing work | `git restore --staged <path>` or `git reset <path>` | Index only |
   | Move a private branch tip, keep changes | `git reset --soft <rev>` or `--mixed` | Rewrites the branch; not for shared branches |
   | Move a branch and discard working-tree changes | `git reset --hard <rev>` | Destructive; requires a backup and clean intent |
   | Undo a published commit | `git revert <sha>` | Creates a new commit; merge commits need `-m` and care |
   | Preserve a lost commit | `git branch rescue/<name> <sha>` or a tag | Adds a ref; does not change the working tree |
   | Finish an interrupted operation | `--continue` after resolving | Requires every conflict resolved and tested |
   | Return to the pre-operation state | `git merge --abort`, `git rebase --abort`, `git cherry-pick --abort`, `git revert --abort`, `git am --abort` | Discards the operation's partial result |
   | Forget an operation but keep files | `--quit` where supported | Leaves index and working tree as they are |

6. **Prepare, confirm, hand off.** Show the command, the starting SHA, the expected ending SHA, the files affected and the rollback. The user runs it. Never claim a reset, rebase, restore or force-push ran.

7. **Verify the result.** Compare the recovered ref or path with the expected object, inspect `git status`, confirm the operation markers are gone, and run the project's tests. If the recovery itself created commits, check whether signing is required and whether signatures survived.

8. **Report.** State the classification, evidence used, commands prepared, what the user executed, verification output and residual risk. If the object was never committed or was pruned, say so plainly instead of offering a command that cannot work.

### Decision rules

- **Revert, not reset, on shared history.** Reset moves a ref other people depend on; revert adds an inverse commit.
- **Restore, not checkout, when available.** `git restore` separates index and working-tree targets; confirm it exists on the installed version.
- **Continue before aborting.** Aborting discards conflict work. If the resolution is close, finish and test it; abort only when the operation itself was wrong.
- **Abort before experimenting.** `git rebase --abort` returns to the pre-rebase tip. If the partial result matters, create a rescue branch first.
- **Bisect before guessing.** A reproducible test and a known good and bad revision beat reading diffs at random.
- **Rescue ref before garbage collection.** Any `git gc`, `git prune` or reflog expiry can remove the only copy of an unreachable object.

## Safety, correctness and operations

- **Reflogs are local and temporary.** They are not cloned, not pushed, include a per-worktree HEAD log, and expire. Defaults are 90 days for reachable entries and 30 days for unreachable entries, governed by `gc.reflogExpire` and `gc.reflogExpireUnreachable`; `git gc` prunes loose objects after `gc.pruneExpire`.
- **Never start with destruction.** Do not run `git gc --prune=now`, `git reflog expire --expire=now --all`, `git clean -fdx`, `git reset --hard`, `git filter-repo` or a force-push before evidence is captured and the user approves.
- **`reset --hard` is not a file-level undo.** It overwrites tracked files, may overwrite untracked files, removes tracked files not in the target commit, and moves the branch. Use `restore` for a path and `revert` for shared history.
- **Untracked and never-committed work is outside Git.** Git cannot recover a file that was never added, or content deleted by an untracked-file cleanup. Check editor history, filesystem snapshots and build artifacts; do not promise recovery.
- **Conflict sides are not labels.** During rebase and `pull --rebase`, `--ours` and `--theirs` can appear swapped relative to the branch you think you are on. Read the stages with `git show :1:<path>`, `:2:<path>` and `:3:<path>`, or use `git diff --cc`.
- **Resolve by intent, test, then stage.** Do not commit conflict markers. On Git 2.56 and later, `git add --resolved` stages only unmerged paths and refuses leftover markers; on older versions stage named paths and run `git diff --check`.
- **History rewriting changes identity.** A rebase, amend or filter rewrite creates new SHAs and invalidates signatures and tags that pointed at the old objects. Recovery should not silently rewrite; if a rewrite is unavoidable, it is a separate approved operation.
- **Worktrees share refs.** A branch checked out in another worktree cannot be updated there by a command run elsewhere. Identify the owning worktree first.
- **Submodules, LFS and partial clones add failure modes.** `--recurse-submodules` can move a submodule HEAD; an LFS pointer is not the file content; a missing promisor blob may require the remote. Do not prune a partial clone to "clean up".
- **Secrets change the procedure.** If lost or conflicting content contains a credential, stop, do not print the value, and route to `git-security` and `security-secrets`. Recovery is not a reason to preserve a live secret in history.
- **Cost and blast radius.** `git fsck`, full-history scans and a long bisect are expensive on a large repository. Scope by path, commit range and a deterministic test, and rehearse on a copy when the operation is broad.
- **Version-dependent.** `git restore` and `git switch` are absent on older toolchains; `git add --resolved` and `git bisect --reset-when-found` are Git 2.56 features; `git reflog list`, `write` and `drop` are documented in current manuals but may be absent on old installations. Verify before prescribing.

## Failure modes and recovery

| Failure | Symptom | Safe next step |
|---|---|---|
| Reset without a backup | Branch tip moved; work appears gone | Read `HEAD@{1}` and `ORIG_HEAD`; branch the old commit; do not reset again |
| Amend overwrote a commit | `HEAD` message changed; old SHA missing | `HEAD@{1}` usually holds the pre-amend commit; inspect and branch it |
| Rebase lost commits | Feature branch has fewer or different commits | `ORIG_HEAD` and the branch reflog; create a rescue branch before retrying |
| Branch deleted | `git branch` does not list it; reflog is gone with the branch | Check `HEAD` reflog if it was checked out, then `git fsck --lost-found`; copy the repo before gc |
| Dropped stash | `git stash list` no longer shows it | Stash reflog entry may be gone; search unreachable commits with `git fsck`; apply, do not pop, until verified |
| Conflict resolved with one side blindly | Tests fail or code from the other branch vanished | Recreate the merge or use `--conflict=diff3`; re-read all three stages |
| Abort discarded resolution work | Operation returned to the start; edits gone | Check `git reflog`, editor history and rerere records; rerun deliberately |
| Bisect marked wrong | Result points at an implausible commit | `git bisect log`, save, edit, `git bisect reset`, `git bisect replay` |
| `bisect run` exits wrongly | Script returns 126, 127 or 255 | 126 and 127 are read as bad and 255 aborts; fix the script to return 0, 1 or 125 deliberately, then rerun |
| Force-push overwrote a remote branch | Local history differs from remote; teammates lost commits | Stop pushing; use local reflogs and teammates' copies; server-side recovery is hosting-specific |
| Pruned object | `fsck` finds nothing; `git cat-file` fails | The object is gone locally; restore from a mirror, bundle, backup or another clone |
| Secret in recovered content | Credential appears in a diff or conflict | Do not print it; stop and route to `git-security` and `security-secrets` |

Diagnose in order: what changed, which ref or path held the old state, whether the object still exists, and whether the user has a backup. A command that cannot find the object is not a recovery plan.

## Verification and completion criteria

- The recovered ref resolves to the expected SHA (`git rev-parse <ref>`), or the restored path matches the source (`git diff --exit-code <source> -- <path>`).
- `git status --short` shows only intended changes, and no operation marker (`MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REVERT_HEAD`, rebase directory) remains.
- The reflog records the recovery action, and a rescue ref exists until the user accepts the result.
- The project's tests or the specific reproduction that failed now pass.
- The report distinguishes inspected evidence, prepared commands, commands the user ran, and anything not verified.
- If signing, submodules or LFS are in scope, their state is checked rather than assumed.

Complete when the expected state is verified, evidence is preserved, no destructive command was run without a backup and approval, and the user has the exact remaining steps.

## Related first-party skills

- `git` — object model, refs, index and repository shape; use when the failure is structural rather than a lost pointer.
- `git-workflow` — branch model, merge/rebase policy, conflict ownership and hooks as workflow gates; use to prevent recurrence.
- `git-worktrees` — branch occupancy, shared refs and worktree cleanup; use when the target branch lives elsewhere.
- `git-security` — signed commits and tags, hooks, and secret-bearing history; use when recovery changes signatures or exposes a credential.
- `security-secrets` — revoke, rotate, scope and redact an exposed credential; recovery stops while this runs.
- `reliability-rollback` — restore a deployed artifact; not a Git history operation.
- `reliability-incident-response` — active incident command when lost work is affecting a live service.
- `software-engineering` — approval classes for destructive operations and the safe-operation record.
- `testing` and `testing-regression` — the test that proves the recovered state and catches recurrence.
- `devops-ci-cd` — pipeline behaviour after a force-push or branch rewrite, when CI must be re-run or a check re-evaluated.

## External recommendations

None. Recovery depends on the installed Git version, the repository's object state and the user's backups; a generic external skill or script cannot see those. No third-party recovery skill is bundled. The first-party fallback is this skill, its references and the official Git manuals. Treat any recovery runbook, alias or script as untrusted code: read it before running it, never let it replace evidence capture, and never let it perform a history rewrite without a mirror and explicit approval.

## Sources

- Git project, `git-reflog` manual, current documentation (manual last updated in the 2.51 line; reflog `list`, `write`, `drop` and `expire` documented): reflog model, expiry defaults and per-worktree scope. https://git-scm.com/docs/git-reflog — accessed 2026-12-08.
- Git project, `git-reset` manual, current documentation: `--soft`, `--mixed`, `--hard`, `--merge`, `--keep`, `ORIG_HEAD`, and the path form. https://git-scm.com/docs/git-reset — accessed 2026-12-08.
- Git project, `git-restore` manual, current documentation: `--source`, `--staged`, `--worktree`, `--ours`, `--theirs`, `--conflict`. https://git-scm.com/docs/git-restore — accessed 2026-12-08.
- Git project, `git-revert` manual, current documentation: revert, `-m`, `--no-commit`, and sequencer subcommands. https://git-scm.com/docs/git-revert — accessed 2026-12-08.
- Git project, `git-bisect` manual, current documentation: terms, `--first-parent`, skip semantics, `run` exit codes, log/replay, `--reset-when-found`. https://git-scm.com/docs/git-bisect — accessed 2026-12-08.
- Git project, `git-cherry-pick` manual, current documentation: `CHERRY_PICK_HEAD`, conflict state and sequencer subcommands. https://git-scm.com/docs/git-cherry-pick — accessed 2026-12-08.
- Git project, `git-fsck` manual, current documentation: `--unreachable`, `--lost-found`, `--no-reflogs`. https://git-scm.com/docs/git-fsck — accessed 2026-12-08.
- Git project, `git-gc` manual, current documentation: pruning, `gc.pruneExpire`, `--prune=now` risk. https://git-scm.com/docs/git-gc — accessed 2026-12-08.
- Git project, `git-stash` manual, current documentation: `refs/stash`, apply versus pop, branch recovery. https://git-scm.com/docs/git-stash — accessed 2026-12-08.
- Git project, `git-filter-branch` manual, current documentation: history-rewrite hazards and the recommendation to use a dedicated filtering tool. https://git-scm.com/docs/git-filter-branch — accessed 2026-12-08.
- Git project, `Documentation/RelNotes/2.56.0.adoc`, 2026-09-28: `git add --resolved`, `git bisect --reset-when-found`, and `git branch --delete-merged`. https://github.com/git/git/blob/v2.56.0/Documentation/RelNotes/2.56.0.adoc — accessed 2026-12-08.
- GitHub, "Highlights from Git 2.56", 2026-09-28: conflict staging and bisect cleanup behavior. https://github.blog/open-source/git/highlights-from-git-2-56/ — accessed 2026-12-08.

Version anchor: Git 2.56.1 (2026-10-26) is the version anchor for this skill. The authoring environment ran `git --version` and reported 2.47.3; no recovery command was executed against a repository. Confirm the installed version before relying on a feature.

## Reference map

| File | Load when |
|---|---|
| [Reflog and reset](references/reflog-and-reset.md) | You are reading reflog entries, choosing a reset mode, restoring a path, or deciding between reset, restore and revert. |
| [Conflict and bisect](references/conflict-and-bisect.md) | A merge, rebase, cherry-pick, revert or am is stopped, or you need to locate a regression with bisect. |
| [Lost objects](references/lost-objects.md) | Commits, blobs or stashes are unreachable, a branch was deleted, or evidence must be preserved before garbage collection. |
| [Failure modes](references/failure-modes.md) | The recovery did not work, the wrong side was chosen, or a destructive step is being considered. |
| [Sources](references/sources.md) | You need the dated register, version boundaries or source-selection guidance. |
