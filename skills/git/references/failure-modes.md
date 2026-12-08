# Git failure modes and diagnosis

## When to load this reference

Load when a Git command failed, left an unexpected state, or produced a result you cannot explain: detached HEAD, unborn branch, index lock, missing objects, wrong configuration, stale worktree, rejected push, or a repository that another tool cannot read. Diagnose before changing anything.

## Diagnosis order

1. **Identify the repository and checkout.** `git rev-parse --show-toplevel --git-dir --git-common-dir`; confirm you are in the intended worktree.
2. **Identify the operation state.** `git status --short --branch`; look for merge, rebase, cherry-pick, revert, bisect or am markers.
3. **Identify the exact revision.** Full `HEAD`, target branch, upstream and merge base. Short hashes are not enough.
4. **Identify the layer.** Object corruption, ref update, index, working tree, configuration, transport or hosting policy.
5. **Read the first error, not the last.** Git often prints advice after the cause.
6. **Reproduce read-only.** Use `git status`, `git log`, `git diff`, `git config --show-origin`, or a dry run. Avoid a second mutating command while the state is unclear.
7. **Change one thing.** Re-check after each step; preserve output.
8. **Report unverified conditions.** A remote rejection message is evidence; the remote's current branch protection may still be unverified.

## Failure classes

| Class | Signature | First check |
|---|---|---|
| Not a repository | `not a git repository` | Working directory, `GIT_DIR`, mount, parent traversal |
| Ownership | `dubious ownership` | `safe.directory`, file owner, container UID mapping |
| Detached HEAD | `HEAD detached at ...` | `git symbolic-ref -q HEAD`, commit ID, intended branch |
| Unborn branch | `does not have any commits yet` | `git rev-parse --verify HEAD`, initial branch name |
| Index lock | `index.lock: File exists` | Active Git process, lock age, crash evidence |
| Operation in progress | `MERGE_HEAD exists`, rebase directory present | `git status`, operation-specific `--abort`/`--continue` |
| Ref conflict | `cannot lock ref`, `non-fast-forward` | Ref value, upstream, concurrent fetch/push |
| Missing object | `bad object`, `unable to read tree` | `git fsck`, shallow/partial clone, alternates |
| Corrupt object | `object file is empty`, hash mismatch | Backup, `git fsck`, source remote |
| Config | Setting ignored or wrong value | `--show-origin --show-scope`, protected scope |
| Transport | Auth, host key, TLS, timeout | Remote URL, helper, proxy, network |
| Hosting policy | Push rejected by hook or protection | Server message, branch rules, signed-commit rule |
| Worktree admin | `not a working tree`, prunable entry | `git worktree list --porcelain`, `repair` |
| Submodule | Empty directory or wrong commit | `git submodule status`, gitlink, `.gitmodules` |

## Detached HEAD

**Symptom.** `git status` says `HEAD detached at <id>`; new commits do not advance a branch.

**Diagnosis.** Read the commit ID and decide whether the detached state is intentional (inspection, build, bisect) or accidental (checkout of a tag or remote ref).

**Recovery.** If work exists, create a branch at the current commit with the user's approval. If no work exists, switch to the intended branch. Do not delete the commit until it is reachable from a ref.

## Unborn branch and empty repository

**Symptom.** `HEAD` points to a branch that has no commit; `git log` fails.

**Diagnosis.** Confirm `git rev-parse --verify HEAD` fails and that the repository is newly initialized rather than damaged.

**Recovery.** Create the intended first commit on the intended branch. If history is expected, stop: a missing history is a different problem.

## Index lock

**Symptom.** `Unable to create '.git/index.lock': File exists`.

**Diagnosis.** Check for a running Git process, an interrupted command, a stale lock from a crashed editor or filesystem, and whether a network filesystem is involved.

**Recovery.** Wait or stop the owning process first. Remove the lock only after confirming no Git process is active, and only with user approval. Never delete it as a reflex; a concurrent process can corrupt the index.

## Interrupted merge, rebase or cherry-pick

**Symptom.** `git status` names an in-progress operation and lists conflicted paths.

**Diagnosis.** Identify the operation, the original branch, the current commit and the remaining todo. `git status` gives the supported next commands.

**Recovery.** Continue after resolving, or abort with the operation's `--abort` if it is safe. Recovery of lost commits and conflict state belongs to `git-recovery`; this reference only prevents compounding the state.

## Missing or corrupt objects

**Symptom.** `bad object`, `unable to read tree`, `fatal: loose object ... is corrupt`, or a clone that cannot check out.

**Diagnosis.** Run `git fsck --no-progress`, check `git rev-parse --is-shallow-repository`, inspect alternates and partial-clone configuration, and compare with the remote.

**Recovery.** Preserve the repository before attempting repair. Re-fetch from a trusted remote or restore from a backup. Do not delete objects or reinitialize the repository to "fix" it. If the only copy is corrupt, say so and stop.

## Shallow or partial clone surprises

**Symptom.** Merge base not found, blame incomplete, bisect cannot test an old commit, or an object is fetched only when online.

**Diagnosis.** Check `--is-shallow-repository` and the promisor/partial-clone configuration. Confirm network access to the promisor remote.

**Recovery.** Fetch the required history or objects. Record that earlier conclusions were based on incomplete history; do not present them as complete.

## Configuration and ownership

**Symptom.** A setting is ignored, a hook does not run, or the repository is rejected as dubiously owned.

**Diagnosis.** Use `git config --list --show-origin --show-scope`; check protected-scope rules, `core.hooksPath`, and ownership/UID mapping.

**Recovery.** Change the narrowest scope with review. Add `safe.directory` only after confirming why ownership differs. Do not weaken a protected setting to make an untrusted repository work.

## Ref and push rejection

**Symptom.** `non-fast-forward`, `cannot lock ref`, `protected branch hook declined`, or a server-side policy message.

**Diagnosis.** Fetch and compare the remote-tracking ref with local. Read the server message. Check whether the branch is protected, whether force-push is allowed, and whether a required signature or review is missing.

**Recovery.** Integrate the remote change or ask the owner. Force-push only as a deliberate shared rewrite with a backup and approval, never as the first response.

## Worktree and submodule state

**Symptom.** A path is registered but missing, `not a working tree`, a branch is checked out elsewhere, or a submodule is empty.

**Diagnosis.** `git worktree list --porcelain`, `git branch -vv`, `git rev-parse --git-path`, `git submodule status --recursive`.

**Recovery.** Use `repair`, `prune --dry-run`, `lock`/`unlock`, or submodule initialization as appropriate. Preserve dirty work before any removal. Detailed worktree procedures are in `git-worktrees`.

## Reporting template

```text
Repository:   <toplevel, git dir, common dir>
Version:      <git --version>
Format:       <object format, ref format>
State:        <branch or detached, operation in progress, worktrees>
Layer:        <object | ref | index | worktree | config | transport | hosting>
Evidence:     <command and observed output reference>
Cause:        <confirmed or hypothesis>
Safe next:    <read-only check or user action>
Backup:       <ref and commit ID, if any>
Unverified:   <remote, host policy, backup not inspected>
```

Never present a hypothesis as a confirmed cause, a local inspection as a remote fact, or an unrun recovery as complete.

## Sources

- Git, `git-status(1)` — branch, detached HEAD and in-progress operation reporting. https://git-scm.com/docs/git-status — accessed 2026-12-08.
- Git, `git-fsck(1)` — object and ref integrity checks. https://git-scm.com/docs/git-fsck — accessed 2026-12-08.
- Git, `git-rev-parse(1)` — repository, worktree and format checks. https://git-scm.com/docs/git-rev-parse — accessed 2026-12-08.
- Git, `git-config(1)` — scopes, protected configuration and `safe.directory`. https://git-scm.com/docs/git-config — accessed 2026-12-08.
- Git, `git-worktree(1)` — prune, repair, lock and branch occupancy. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- Git, `git-clone(1)` — shallow, partial and reference clone limitations. https://git-scm.com/docs/git-clone — accessed 2026-12-08.
- Git, `githooks(5)` — hook path and client/server distinction. https://git-scm.com/docs/githooks — accessed 2026-12-08.
