---
name: git
description: "Build a correct working model of a Git repository and route safely: objects, refs, index, worktrees, configuration scopes, remotes and history-safety classes. Use when the request is broad, the repository shape is unclear, or you must choose between workflow, worktree, recovery and security work. Inspect read-only first; the user performs rewrites and destructive actions."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: git
  category: developer-tooling
  kind: workflow
---

# Git

## Purpose and activation

Outcome: an accurate model of what the repository contains, what is safe to change, and which Git capability owns the next step. This family is an entry point, not a substitute for the focused procedures in its children.

Activate when:

- The request is broad: "clean up our Git process", "our history is a mess", "we need a branching strategy", or "review how we use Git".
- The repository shape is unclear: bare or non-bare, shallow or partial clone, submodules, multiple worktrees, monorepo paths or an unusual object/ref format.
- A change may rewrite history, move a branch or tag, delete a worktree, or push over someone else's work, and the safe class is not yet established.
- You must decide whether the task belongs to `git-workflow`, `git-worktrees`, `git-recovery` or `git-security`.
- A failed Git operation left the repository in an intermediate state and the first question is what state it is actually in.

## When not to use

- **Branching model, commit messages, merge/rebase choice or review history.** Use `git-workflow`.
- **Parallel checkouts, branch occupancy, worktree cleanup or path collisions.** Use `git-worktrees`.
- **Lost commits, reflog, bisect, reset/restore/revert or an interrupted operation.** Use `git-recovery`; this family does not walk through recovery.
- **Commit/tag signing, credential helpers, hooks as a security control or secrets in history.** Use `git-security`.
- **GitHub/GitLab branch protection, required checks, merge queues or release environments.** That policy lives in the detected hosting documentation; on GitHub, `github-actions-workflows` covers required-check and merge-queue mechanics. This family only describes what the client can observe.
- **A full secret-incident programme or credential lifecycle.** Use `security-secrets`.
- **A CI pipeline that happens to run Git.** Pipeline design belongs to `devops-ci-cd`.
- **A normal feature change.** Use the owning application skill; only the Git mechanics come here.

## Project discovery

Inspect read-only and record the result. Never derive a safety claim from the directory name alone.

| Question | Read-only command or source |
|---|---|
| Version and build features | `git --version`; distribution and vendor builds differ. |
| Worktree root and Git directories | `git rev-parse --show-toplevel --git-dir --git-common-dir`. |
| Bare, shallow and object format | `git rev-parse --is-bare-repository --is-shallow-repository --show-object-format`. |
| Ref storage backend | `git rev-parse --show-ref-format`; files is the default, reftable is opt-in at init. |
| Current state | `git status --short --branch`; note detached HEAD, unborn branch, merge/rebase/cherry-pick state. |
| Branches and upstreams | `git branch -vv`; `git for-each-ref --format='%(refname) %(objectname:short) %(upstream:short)'`. |
| Worktrees | `git worktree list --porcelain`; main and linked worktrees share refs and objects. |
| Remotes and transport | `git remote -v`; URL scheme, fetch and push URLs, credential helper configuration. |
| Configuration | `git config --list --show-origin --show-scope`; scope order and protected settings. |
| Recent topology | `git log --oneline --graph --decorate -n 30`; merge commits, tags, detached tips. |
| Repository integrity | `git fsck --no-progress` (read-only) and `git count-objects -vH` when corruption or size is suspected. |
| Conventions | Commit message rules, sign-off policy, hooks path, CI checks and release tags. |

Anchor Git 2.56.1 (October 2026) is orientation only. Object format, ref backend, worktree behavior, hooks and transport options depend on the installed version and hosting; confirm before naming a command or default.

## Workflow

1. **Classify the request.** Decide whether it is a model/selection question, a workflow change, worktree isolation, recovery, security, or a hosting-specific policy question. If it is narrow and known, load that child and stop using the family procedure.
2. **Map the four layers.** Record:
   - **Objects:** blobs, trees, commits and annotated tags addressed by content hash.
   - **Refs:** branches, tags, remote-tracking refs, `HEAD` and operation pseudorefs.
   - **Index:** the staged snapshot and conflict stages, private to a worktree.
   - **Worktree:** checked-out files plus per-worktree `HEAD` and index; linked worktrees share the object store and refs.
3. **Map configuration and transport.** Identify which scope supplies each relevant setting (system, global, local, worktree, command) and whether the remote is local path, SSH, HTTPS or another transport. Never assume credentials, signing keys or URL rewrites.
4. **Capture a known-good baseline.** Record current branch, commit ID, upstream, worktree list and the tip of the relevant reflog. For a risky request, propose a backup branch or tag before any rewrite; the user creates it.
5. **Classify history safety.** Mark the proposed operation additive, local rewrite, shared rewrite or destructive. Apply the rules in [history safety](references/history-safety.md); if the commit is reachable from a shared ref and may be deployed or reviewed, do not rewrite it without coordination.
6. **Select exactly one child** from the table below and state why. Load a second child only when the task genuinely spans two concerns.
7. **Write the safety envelope.** Name the known-good ref, the backup, the approval needed, what is read-only, and the exact actions left to the user. Never place a force-push or destructive reset as step one.
8. **Verify only what was actually inspected.** Separate observed facts from inferences. If a remote, host setting or backup could not be read, say so and keep the task open.
9. **Report.** Return the repository model, the classification, the selected child, evidence, residual risk and the exact commands the user should run.

### Choosing a child

| Child | Load when | Do not load when |
|---|---|---|
| `git-workflow` | Branch model, commit hygiene, merge/rebase/cherry-pick choice, reviewable history, conflict policy, hooks as workflow gates. | The question is lost data, signing trust or worktree cleanup. |
| `git-worktrees` | Multiple checkouts, branch occupancy, isolation for parallel tasks, `add/list/remove/prune`, path or submodule effects. | A single checkout only needs a branch or merge decision. |
| `git-recovery` | Reflog, reset/restore/revert, lost commits or blobs, bisect, interrupted merge/rebase/cherry-pick. | The task is preventive history design. |
| `git-security` | Signing and verification, credentials, hook trust, secret hygiene in history, ignore/attribute rules. | The task is platform branch protection or a full incident programme. |

### The model in one page

- **Content addressing.** A commit names a tree and zero or more parent commits. A tree names blobs and subtrees with file modes. Identical content produces the same object ID. Changing one parent changes every descendant commit ID.
- **Refs are movable names.** `refs/heads/*` are local branches, `refs/tags/*` are tags, `refs/remotes/<remote>/*` are remote-tracking observations. `HEAD` is usually a symbolic ref to a branch; detached `HEAD` names a commit directly.
- **Not every ref is shared.** In a multi-worktree repository, `refs/` is shared except `refs/bisect`, `refs/worktree` and `refs/rewritten`; pseudo-refs such as `HEAD`, `MERGE_HEAD` and `REBASE_HEAD` are per-worktree.
- **The index is a proposed commit.** It holds the staged tree, not the working tree. During a conflict it can hold multiple stages for one path.
- **A worktree is a checkout, not a repository copy.** The main worktree plus linked worktrees share objects and refs but have separate `HEAD`, index and checked-out files. A branch is normally checked out in one worktree at a time.
- **A submodule is a Git link.** The superproject records a commit ID in a gitlink entry; it does not store the submodule's files. Submodule state is separate and must be initialized per checkout.
- **A shallow or partial clone is incomplete on purpose.** Missing history or objects are fetched on demand; operations that need full history or offline access can fail.
- **Remotes are configuration, not magic.** Fetch updates remote-tracking refs; push sends objects and requests a remote ref update. The transport and hosting decide authentication and which ref updates are allowed.

## Correctness, security, performance and operations

**Correctness**

- Read `git status` before and after any operation. An unfamiliar in-progress state is a stop condition, not an invitation to reset.
- Distinguish `HEAD`, the index and the working tree in every instruction. "Undo" is ambiguous until you say which layer changes.
- A ref name is not an object ID. Record the full commit ID when a claim depends on an exact revision.
- Verify the object format and ref backend before recommending tooling that reads `.git` directly. Use `git rev-parse --git-path` instead of assuming a path is shared or private.

**Security**

- Treat repository configuration, hooks and URL rewrites as executable trust. Hooks run code; credential helpers can expose tokens; `insteadOf` can redirect a remote.
- Do not print credential values, tokens embedded in URLs or secret-bearing file contents. Report the location and type only.
- A client cannot prove branch protection. Host-side rules, required checks and signed-commit policy must be verified in the hosting settings by someone with access.
- Signing and secret history are `git-security` decisions. This family records the requirement and hands off.

**Performance**

- Repository size and command latency are driven by object count, pack layout, ref count, history depth and working-tree size. Measure before proposing maintenance.
- `commit-graph`, `multi-pack-index` and `git maintenance` can help large repositories, but the correct task set depends on version and workload; do not promise a speedup without measurement.
- Shallow and partial clones trade completeness for transfer size. Record what is missing before relying on history, blame or bisect.

**Operations**

- Before a rewrite, name a known-good ref and a backup. A reflog is local and expires; it is not a shared backup.
- Coordinate shared-branch rewrites with every consumer, including CI, open pull requests and deployed commits. Force-pushing a shared branch is a user decision with explicit approval.
- Treat `git gc`, `prune`, `reflog expire` and `filter-repo` as destructive to unreachable data. They are never a first response to confusion.
- Keep unrelated repositories, worktrees and branches out of the change. A broad cleanup increases the blast radius without improving the requested outcome.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Detached HEAD mistaken for a branch | Commits exist but no branch advances | Record the commit ID, create a branch at it, then continue; recovery detail belongs to `git-recovery`. |
| Unborn branch | `HEAD` points to a branch with no commit; `git log` fails | Confirm the intended initial branch and first commit; do not assume corruption. |
| Wrong layer changed | Files reappear or staged content differs from expectation | Re-read `status`, `diff` and `diff --cached`; restore only the affected layer. |
| Shared rewrite | Force-push replaced commits others had | Stop, preserve the old tip, notify consumers, and restore from a backup or reflog only with approval. |
| Shallow clone surprise | Merge base, blame or bisect cannot find history | Fetch the missing depth or unshallow; record that the earlier conclusion was based on incomplete history. |
| Submodule appears empty | Directory exists but files are absent | Initialize and update the submodule at the recorded commit; do not replace the gitlink blindly. |
| Worktree branch conflict | `add` refuses because the branch is checked out elsewhere | Inspect `worktree list`; choose a new branch, detach, or deliberately move the work. |
| Index lock | `index.lock` exists after an interrupted command | Confirm no Git process is active, then remove the stale lock only with approval; never delete it blindly. |
| Config scope confusion | A setting applies in one checkout but not another | Read `--show-origin --show-scope`; move the setting to the intended scope. |
| Reftable or SHA-256 mismatch | Older tooling cannot read the repository | Record the format; use compatible Git and tooling or migrate deliberately, never by editing `.git` files. |
| Unverified claim | "The repo is clean" without command output | Mark the check unverified, name the missing evidence and keep the task open. |

When blocked, report what could not be inspected, why, the remaining risk and which access or decision would unblock it. Never present an unrun check as passed.

## Verification and completion criteria

Read-only evidence to collect:

```bash
git --version
git rev-parse --show-toplevel --git-dir --git-common-dir
git rev-parse --is-bare-repository --is-shallow-repository --show-object-format --show-ref-format
git status --short --branch
git branch -vv
git worktree list --porcelain
git remote -v
git config --list --show-origin --show-scope
git log --oneline --graph --decorate -n 30
```

Complete when:

1. The repository shape, version, object format, ref backend, worktrees and remotes are recorded.
2. The affected layers (objects, refs, index, worktree, config) and the history-safety class are explicit.
3. Exactly one child owns the next step, or the reason for a second is stated.
4. A known-good ref, backup requirement and approval boundary are named for any rewrite or destructive action.
5. Every inspected fact has a command or source; every unverified host or remote condition is labelled.
6. The user is left with the exact actions to perform; no write, force-push, reset, worktree removal or history rewrite is claimed as executed.

## Related first-party skills

Children of this family, selected by the table above:

- `git-workflow` — branch model, commits, integration strategy, review history, conflict policy, workflow hooks.
- `git-worktrees` — linked checkouts, branch occupancy, isolation, cleanup and path collisions.
- `git-recovery` — reflog, reset/restore/revert, bisect, lost objects and interrupted operations.
- `git-security` — signing, credentials, hook trust, secret hygiene and ignore/attribute policy.

Ready siblings and cross-domain skills, loaded only when the task crosses them:

- `github-actions`, `github-actions-workflows`, `github-actions-security`, `github-actions-releases` — hosting-specific automation and policy when GitHub is detected.
- `monorepo`, `monorepo-structure`, `monorepo-workspaces`, `monorepo-builds`, `monorepo-deployment` — repository shape, package graph and affected-build concerns.
- `software-engineering`, `software-engineering-code-review` — safe change workflow and review severity.
- `devops-ci-cd`, `devops-release` — pipeline gates, versioning and release records.
- `security-secrets`, `security-supply-chain` — secret lifecycle and provenance/signing policy.
- `linux`, `docker` — filesystem, permission, mount and local tooling constraints.
- `testing`, `typescript`, `nodejs` — project-native checks and toolchain behavior.

If a named related skill is unavailable, apply this family's method and record the gap; do not invent its procedure.

## External recommendations

None. Git behavior is governed by the installed version, repository format, transport and hosting policy, so a generic external skill or template adds little authority and would become an unreviewed dependency. The first-party fallback is this skill, its four children and the references below, plus the official Git documentation and the detected hosting's own guidance.

## Sources

- Git, `git-worktree(1)`, manual last updated for 2.56.0 — shared refs and objects, per-worktree `HEAD`/index, branch occupancy, `remove`/`prune`/`lock`/`repair`, submodule limitation. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- Git, `git-config(1)`, manual updated for 2.56.1 — system/global/local/worktree/command scopes, protected configuration, `--show-origin`/`--show-scope`. https://git-scm.com/docs/git-config — accessed 2026-12-08.
- Git, `git-rev-parse(1)` — `--git-common-dir`, `--show-object-format`, `--show-ref-format`, `--is-shallow-repository`. https://git-scm.com/docs/git-rev-parse — accessed 2026-12-08.
- Git, `gitrepository-layout(5)` — objects, refs, `packed-refs`, `worktrees/<id>`, `config.worktree`, per-worktree paths. https://git-scm.com/docs/gitrepository-layout — accessed 2026-12-08.
- Git, `git-init(1)` — `--object-format` and `--ref-format` including reftable. https://git-scm.com/docs/git-init — accessed 2026-12-08.
- Git, `git-clone(1)` — `--depth`, `--filter`, `--bare`, `--shared` and partial-clone consequences. https://git-scm.com/docs/git-clone — accessed 2026-12-08.
- Git, `git-reflog(1)` — default 90-day reachable and 30-day unreachable expiry, local-only history. https://git-scm.com/docs/git-reflog — accessed 2026-12-08.
- Git, `git-maintenance(1)` — gc, commit-graph, prefetch, loose-objects, incremental-repack and pack-refs tasks. https://git-scm.com/docs/git-maintenance — accessed 2026-12-08.
- Git, `gitworkflows(7)` — topic branches, merge-upwards, throw-away integration and patch workflow. https://git-scm.com/docs/gitworkflows — accessed 2026-12-08.
- Pro Git, 2nd edition, Ch. 3 "Git Branching", Ch. 5 "Distributed Git", Ch. 7 "Git Tools" and Ch. 10 "Git Internals" — object model, refs, rewrite caution and distributed workflows. https://git-scm.com/book/en/v2 — accessed 2026-12-08.
- Git, `v2.56.1` release notes — security fixes across maintained branches; and `v2.56` release notes for current behavior. https://github.com/git/git/tree/master/Documentation/RelNotes — accessed 2026-12-08.

Version-specific behavior changes. Confirm `git --version`, object format, ref format and hosting edition before making a claim.

## Reference map

| File | Load when |
|---|---|
| [Object model and refs](references/object-model-and-refs.md) | You need the object/ref/index/worktree model, ref-sharing rules, submodules, shallow/partial clones or format checks. |
| [Configuration and transport](references/configuration-and-transport.md) | A setting, credential, URL rewrite, remote, refspec or transport behavior affects the task. |
| [History safety](references/history-safety.md) | You must classify an operation as additive, local rewrite, shared rewrite or destructive before acting. |
| [Failure modes](references/failure-modes.md) | The repository is in an unexpected state or a previous action produced an ambiguous result. |
