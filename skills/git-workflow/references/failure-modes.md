# Workflow failure modes

## When to load this reference

Load when a branch, merge, rebase, cherry-pick, review or hook has already gone wrong and you need to classify the failure before changing anything. Use it with the main skill's recovery table, not as a substitute for `git-recovery`.

## Triage sequence

1. **Stop mutating.** Do not reset, force-push or delete a branch to "clean up" an unexplained state.
2. **Record the operation.** Merge, rebase, cherry-pick, revert, commit, push or hook; note the exact command and current commit.
3. **Read `git status` and the graph.** Identify the current branch, base, upstream, in-progress state and conflicted paths.
4. **Classify with the table below.**
5. **Preserve evidence.** Save the error, the full commit IDs and the branch names. Do not expire the reflog.
6. **Choose one corrective action.** Prefer an additive or abort path; escalate to `git-recovery` for lost objects.
7. **Re-run the required checks.** Report what passed and what remains unverified.

## Classes

| Class | Signature | First check |
|---|---|---|
| Wrong base | Pull request shows unrelated commits | `git merge-base`, `git log base..HEAD` |
| Diverged branch | Non-fast-forward, long conflict list | `git fetch`, `git log --left-right --graph` |
| Shared rewrite | Duplicate or missing commits after force-push | Reflog, backup ref, remote-tracking ref |
| Conflict resolution error | Tests fail after a clean merge | Merge base and both sides; `git diff` |
| Duplicate cherry-pick | Same change appears twice | `git log --grep`, patch ID comparison |
| Hook malfunction | Commit or push blocked unexpectedly | Hook path, mode, output, `core.hooksPath` |
| Hook bypass | Required check absent from a commit | CI record, `--no-verify` audit if available |
| Protected-branch mismatch | Local process and host policy disagree | Host settings, required checks, bypass list |
| Accidental merge commit | Unexpected merge on a linear branch | `git log --merges`, `pull.ff`/`pull.rebase` |
| Lost commit | Branch no longer contains work | `git reflog`, backup ref, `git fsck --lost-found` |
| Squash loss | Authorship or trailer missing | Compare original commits with the squashed commit |
| Stale review | Review is against an old commit | `git range-diff`, pull request head SHA |

## Wrong base

**Symptom.** The diff includes another contributor's commits or files unrelated to the task.

**Diagnosis.** `git merge-base <intended-base> HEAD`; `git log --oneline <intended-base>..HEAD`; compare with the pull request target.

**Recovery.** Re-target or rebase onto the correct base while the branch is private. If the branch is shared, add a merge or revert rather than rewriting. Confirm the resulting diff contains only the intended change.

## Shared-branch rewrite

**Symptom.** A force-push replaced commits; collaborators see duplicated commits or cannot fast-forward.

**Diagnosis.** Identify the old tip from a backup, reflog or another clone. Compare the remote-tracking ref with the remote's current state. Check who has based work on the old commits.

**Recovery.** Stop further pushes. Preserve the old tip as a backup ref. Notify consumers. Restore the shared branch or publish the replacement with a clear mapping. Recovery of lost commits belongs to `git-recovery`; never make force-push the first corrective step.

## Conflict resolution error

**Symptom.** The merge is clean but behavior regressed, or one side's change disappeared.

**Diagnosis.** Re-read the merge base and both sides (`git show :1:`, `:2:`, `:3:`). Diff the resolution against each parent. Run tests that cover both changes.

**Recovery.** Add a corrective commit or redo the merge if it has not been shared. Do not amend a shared merge commit. Record the resolution rule that was missed.

## Duplicate cherry-pick

**Symptom.** The same logical change appears twice, often with conflicts on the second application.

**Diagnosis.** Search the log for the source commit and the issue reference; compare patches with `git patch-id` where available. Check whether the change was also merged.

**Recovery.** Revert the duplicate, record the source and target commits, and use one documented backport path. Do not keep cherry-picking to paper over a merge that already happened.

## Hook malfunction or bypass

**Symptom.** A commit is blocked by a hook that should pass, or a required check is missing.

**Diagnosis.** `git rev-parse --git-path hooks`; inspect the hook, its executable bit and `core.hooksPath`; run it manually with a harmless input. For a bypass, inspect the commit and CI record, not just the hook file.

**Recovery.** Fix the hook or the input; move slow checks to CI; re-run the check on the affected commit. If a bypass reached a protected branch, treat it as a policy incident and record the approver and reason.

## Protected-branch mismatch

**Symptom.** A direct push succeeds where the docs say it should fail, or a required check is not required.

**Diagnosis.** Read the host settings and ruleset, including administrator bypass and pattern scope. A clone cannot prove protection.

**Recovery.** Record the actual setting, escalate to the owner, and restore the intended rule. Review any change that landed through the gap. Do not claim protection that was not verified.

## Lost commit or squash loss

**Symptom.** A branch no longer contains work, or a squashed commit lacks authorship/trailers.

**Diagnosis.** `git reflog`, backup refs, other worktrees and clones, `git fsck --lost-found` (recovery territory). For a squash, compare the original series with the final commit.

**Recovery.** Hand off to `git-recovery` for lost objects. For a squash, redo it from the original commits preserving trailers, then verify the tree matches what was reviewed.

## Stale review

**Symptom.** Review comments refer to code that has moved; the reviewer cannot tell what changed.

**Diagnosis.** Compare the reviewed head with the current head; use `git range-diff`.

**Recovery.** Provide a range-diff or a summary of the delta, re-request review of the changed part, and avoid another full rewrite without explanation.

## Report template

```text
Operation:    <merge | rebase | cherry-pick | revert | push | hook>
Branch/base:  <names and full commit IDs>
State:        <in progress | clean | rejected | unknown>
Class:        <table class>
Evidence:     <commands and output references>
Cause:        <confirmed or hypothesis>
Safe next:    <abort | additive fix | user action>
Backup:       <ref and commit ID, if any>
Unverified:   <remote, host policy, checks not run>
```

Never present a hypothesis as a confirmed cause or an unrun check as passed.

## Sources

- Git, `git-merge(1)`, `git-rebase(1)` and `git-cherry-pick(1)` — abort, continue and conflict behavior. https://git-scm.com/docs/git-merge — accessed 2026-12-08.
- Git, `git-reflog(1)` — local recovery evidence and expiry. https://git-scm.com/docs/git-reflog — accessed 2026-12-08.
- Git, `git-range-diff(1)` — comparing rewritten series. https://git-scm.com/docs/git-range-diff — accessed 2026-12-08.
- Git, `githooks(5)` — hook path, executable requirement and bypass. https://git-scm.com/docs/githooks — accessed 2026-12-08.
- Git, `gitworkflows(7)` — merge-upwards and topic-branch hygiene. https://git-scm.com/docs/gitworkflows — accessed 2026-12-08.
