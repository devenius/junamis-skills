---
name: git-workflow
description: "Design and review a Git collaboration workflow: branching model, atomic commits, merge/rebase/cherry-pick strategy, reviewable history, conflict policy, hooks as workflow gates and protected-branch expectations. Use when a team needs a branch strategy, history is hard to review, integration strategy is inconsistent, or conflicts and hooks keep blocking work. The user performs merges, rebases and pushes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: git
  category: developer-tooling
  kind: capability
---

# Git workflow

## Purpose and activation

Outcome: a branch and integration model that a team can follow, commit history a reviewer can reason about, and conflicts resolved once with evidence. The workflow is a team agreement backed by hooks and hosting rules, not a preference for one command.

Activate when:

- A repository has no stated branch model, or long-lived branches drift and merge painfully.
- Commits mix refactors, formatting and behavior, making review, revert or bisect unreliable.
- The team argues between merge, rebase, squash and cherry-pick, or different people use different strategies on the same branch.
- A pull request is large, has a confusing commit list, or needs a clean history before review.
- Merge conflicts recur, conflict resolutions lose changes, or lockfiles and generated files conflict constantly.
- Hooks are inconsistent or bypassed, or protected-branch checks do not match the documented process.
- A release or hotfix needs a backport and the correct integration path is unclear.

## When not to use

- **Recovering lost commits, undoing a bad merge or finishing an interrupted rebase.** Use `git-recovery`.
- **Running several branches at once in separate checkouts, or cleaning up worktrees.** Use `git-worktrees`.
- **Commit/tag signing, credential policy, hook trust or secrets in history.** Use `git-security`.
- **Implementing GitHub/GitLab branch protection, required checks or a merge queue.** Use the detected hosting documentation; on GitHub, `github-actions-workflows` covers required-check and merge-queue mechanics. This skill defines the expectation, not the platform setting.
- **CI stage design, deployment or release versioning.** Use `devops-ci-cd`, `devops-deployment` or `devops-release`.
- **Reviewing code for correctness or severity.** Use `software-engineering-code-review`; this skill covers the history that review depends on.
- **A single local commit message with no collaboration impact.** Not worth a workflow review.

## Project discovery

Read-only first. Record what exists before proposing a model.

| Area | What to find |
|---|---|
| Version and defaults | `git --version`; `pull.ff`, `pull.rebase`, `merge.ff`, `rebase.autoSquash`, `merge.conflictStyle`, `rerere.enabled`, `core.hooksPath`. |
| Current topology | `git log --oneline --graph --decorate -n 40`; merge commits, branch length, tag placement. |
| Branches | `git branch -vv`; default branch, stale branches, upstream tracking, branches checked out in worktrees. |
| Remote policy | Default branch, protected branches, required checks and merge method as visible in hosting settings or repository docs. |
| Team shape | Number of contributors, release cadence, supported versions, review capacity, deploy model. |
| Commit convention | Subject/body rules, issue trailers, `Signed-off-by`, generated files, language and scope conventions. |
| Hooks | `git rev-parse --git-path hooks`; installed hooks, `core.hooksPath`, whether hooks are tracked and how they are installed. |
| Checks | Local test/lint/typecheck commands and the CI checks that must pass before merge. |
| Conflict hotspots | Files that conflict repeatedly, lockfiles, generated code, binary assets, rename-heavy areas. |
| History evidence | `git range-diff`, `git diff --stat base...head`, `git rev-list --count base..head`. |
| Acceptance | The review and merge condition that closes the task, and who owns the branch policy. |

Hosting settings are not visible from a clone. Mark them unverified until someone with access confirms them.

## Workflow

1. **State the collaboration constraint.** Trunk-based, GitHub-flow, release-branch or Git-Flow-shaped are options, not defaults. Choose from release cadence, supported versions, review capacity, deploy frequency and regulatory gates. Write the choice and the reason.
2. **Define branch roles and lifetimes.** Name the default branch, topic branch pattern, release/maintenance branches and hotfix path. Set a target lifetime for topic branches and say what happens when they exceed it.
3. **Define the commit unit.** One logical change per commit; a commit should build and pass its focused checks where practical. Separate mechanical reformatting from behavior change. Write the subject in imperative mood, explain why in the body, and use trailers the project actually consumes (`Signed-off-by`, `Co-authored-by`, issue references).
4. **Choose the integration strategy explicitly.** Use the table below. Apply the same strategy to the same class of change; do not let the hosting default decide silently.
5. **Make history reviewable.** Prefer a small number of coherent commits over one huge commit or dozens of fixups. Before review, use `git range-diff` to show what changed after a rewrite. Use `--fixup` plus interactive `--autosquash` only on unpublished branch commits.
6. **Set the conflict policy.** Identify the merge base, read both sides and the base, resolve by intent, regenerate lockfiles with the package manager, and run the affected tests. Record recurring resolutions with `rerere` only after review. Never commit conflict markers.
7. **Treat hooks as local gates, not authority.** Pre-commit, commit-msg and pre-push catch issues early; they are client-side and bypassable with `--no-verify`. Repeat the required checks in CI or a server-side hook. Keep hooks fast, deterministic and free of secrets.
8. **State protected-branch expectations.** Required review, required status checks, linear history or merge commits, signed commits, no force-push or deletion, administrators included, and merge queue if used. Hand platform implementation to the hosting skill.
9. **Handle backports deliberately.** Cherry-pick to the oldest supported branch, record the source commit with `-x`, then merge upward where the model requires it. Do not cherry-pick a commit that is also being merged into the same branch.
10. **Verify before asking for merge.** Check base freshness, diff scope, commit messages, tests, hooks and required checks. Record the exact commands and results.
11. **Report and stop.** Return the model, strategy table, conflict and hook policy, evidence and the actions the user must perform. Never claim a merge, rebase, push or protected-branch change ran.

### Integration strategy

| Strategy | Resulting history | Choose when | Avoid when |
|---|---|---|---|
| Fast-forward only (`merge --ff-only`) | Linear, no merge commit | Topic is current with the base and rebased before merge. | The branch diverged and linear history is required without a rebase. |
| Merge commit (`merge --no-ff`) | Preserves branch topology and integration point | You need to see when a topic landed and keep individual commits. | The team requires strictly linear history or merge commits obscure a small change. |
| Squash merge | One new commit on the base | Topic history is noisy and the change is one logical unit. | Individual commits carry meaningful review, bisect or backport value. |
| Rebase, then fast-forward | Replayed commits with new IDs, linear | Branch is unpublished or exclusively owned, and linear history is required. | Anyone else has based work on those commits. |
| Cherry-pick | New commit with different ID | Backport or selective fix to another branch. | The same change is already being merged; duplicate commits cause conflicts. |
| Merge queue | Serialized integration after checks | The host supports it and the base moves frequently. | The project cannot run the required checks reliably. |

`git merge` defaults to fast-forward when possible; `--no-ff` forces a merge commit and `--ff-only` refuses a non-fast-forward. `ort` is the default single-head merge strategy in current Git; verify the version before relying on strategy names.

### Commit and review rules

- A commit message subject is a convention, not a Git constraint. Enforce it with `commit-msg` and CI, and document the convention in the repository.
- Do not rewrite a commit that is already on a shared branch unless the team explicitly agrees. Amend and interactive rebase are for unpublished work.
- Preserve authorship and trailers when squashing. A squash that drops `Co-authored-by` or `Signed-off-by` changes the record.
- Keep generated files, vendored dependencies and lockfile churn in separate commits where the project allows it.
- Review the diff against the merge base, not against the current tip of the base: `git diff base...head` shows the change the branch introduces.
- A force-push for review must be paired with a range-diff or a clear summary so reviewers do not re-read the whole change.

## Correctness, security, performance and operations

**Correctness**

- Confirm the branch is based on the intended commit. After fetching, `git merge-base --is-ancestor <base> HEAD` is evidence; an outdated base is a common source of false conflicts.
- A conflict resolution must preserve both sides' intent. Run tests that cover both changes, not only the files that conflicted.
- Do not remove a required check, weaken a hook or rewrite history to make a branch green. Fix the cause or record a time-boxed exception with an owner.
- Squash and cherry-pick create new commit IDs. Record the mapping when traceability matters.

**Security**

- Review the staged diff for credentials, tokens, private keys and personal data before commit; a secret in history survives a later deletion.
- Hooks execute code from the repository. Do not run an unreviewed hook from an untrusted branch; hook trust and signing belong to `git-security`.
- Protected branches are a security control. A bypass path, administrator override or force-push exception must be documented and audited.
- Do not paste secret values into a commit message, issue, review comment or conflict-resolution note.

**Performance**

- Long-lived branches increase merge cost and review latency. Measure branch age and divergence, not just commit count.
- Large binary or generated files inflate every clone and merge. Keep them out of the normal workflow unless the project has a deliberate asset strategy.
- Hooks on every commit must stay fast; move slow suites to pre-push or CI. A slow hook invites `--no-verify`.
- Fetch and prune regularly, but do not run aggressive garbage collection while other worktrees or reviewers depend on objects.

**Operations**

- Name the protected branches and who may merge to each. An unowned default branch accumulates risk.
- Freeze merges during a release or incident only with a stated end condition and an emergency path that keeps the audit trail.
- Keep the default branch deployable. If it is not, say so and name the actual release branch.
- Record the merge strategy in repository documentation and in the hosting settings; a mismatch between the two is a recurring failure.
- Treat a merge queue or required-check change as a policy change, reviewed like code.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong base branch | The pull request contains unrelated commits or a huge diff | Rebase or re-target onto the correct base; do not merge the unrelated history. |
| Shared-branch rewrite | Reviewers see duplicated or missing commits after a force-push | Stop, restore the previous tip from a backup or reflog, and coordinate; recovery belongs to `git-recovery`. |
| Rebase of a published branch | Everyone's clones diverge; duplicate commits appear | Stop rebasing, restore the shared tip, and rebase only private branches in future. |
| Conflict resolution loses a side | Tests fail later or a feature disappears | Re-read the merge base and both sides, restore the lost change, and add a regression test. |
| Squash drops trailers | Authorship or sign-off disappears | Recover the original commits and redo the squash preserving trailers; update the policy. |
| Hook bypass | A commit or push reaches the remote without the required check | Run the check, fix or revert the change, and enforce the check server-side. |
| Stale branch | Merge conflicts accumulate and review takes days | Rebase or merge the base deliberately, re-run checks, and shorten branch lifetime. |
| Duplicate cherry-pick | The same change lands twice with different IDs | Revert the duplicate, record the source commit, and use the documented backport path. |
| Protected-branch mismatch | Local policy says one thing, hosting allows another | Record the actual settings, escalate to the owner, and do not claim protection that was not verified. |
| Unverified merge | "Merged and green" without a run or commit ID | Mark the claim unverified, name the missing check and keep the task open. |

Diagnose in this order: identify the branch and base, read the commit graph, inspect the diff against the merge base, check the conflict and hook state, then change one thing. Never "fix" a red check by deleting it.

## Verification and completion criteria

Use read-only or user-run evidence; record command, branch and result.

```bash
git status --short --branch
git log --oneline --graph --decorate base..HEAD
git diff --stat base...HEAD
git diff --check
git merge-base --is-ancestor <base> HEAD
git range-diff <old-base>..<old-head> <new-base>..<new-head>  # after a rewrite
git rev-list --count base..HEAD
git branch --contains <commit>
git config --get pull.ff
git config --get core.hooksPath
```

Structural checks:

- The branch model, branch lifetimes and integration strategy are written and consistent with hosting settings.
- Each commit is a coherent unit and the message follows the documented convention.
- The diff against the merge base contains only the intended change; no secrets, generated churn or unrelated refactor.
- Conflicts were resolved against the merge base and the affected tests pass.
- Hooks and required checks run in more than one place, and a bypass is detectable.
- Protected-branch expectations are stated, with platform implementation explicitly handed off.
- Every merge, rebase, push and policy change remains a user action.

Complete when a reviewer can identify the base, the commits, the conflict decisions, the checks that passed and the merge strategy without asking the author, and every unverified host setting is named.

## Related first-party skills

- `git` — parent model for objects, refs, index, worktrees and history safety; load it when the repository shape is unclear.
- `git-recovery` — lost commits, interrupted rebase/merge, reset/restore/revert and bisect.
- `git-worktrees` — parallel checkouts and branch occupancy when a workflow uses more than one working tree.
- `git-security` — signing, hook trust, credentials and secret hygiene in history.
- `github-actions-workflows` — required-check and merge-queue mechanics when GitHub is the host; protection and rulesets come from the hosting documentation.
- `software-engineering-code-review` — review severity and correctness findings; this skill supplies the reviewable history.
- `testing` — the suites and regression coverage that gates should enforce.
- `devops-ci-cd` — pipeline stages and required checks; `devops-release` — release branches, tags and version policy.
- `monorepo-builds`, `monorepo-structure` — affected-project checks and ownership routing in a monorepo.
- `security-secrets` — leaked-secret response if history review finds a credential.

If a related skill is unavailable, apply this skill's method and record the gap; do not invent its procedure.

## External recommendations

None. Branch policy depends on team size, release cadence, hosting edition and review capacity, so a generic external workflow or template would impose assumptions the repository has not accepted. The first-party fallback is this skill, its references and the repository's own documented policy; any external guidance is a link to evaluate, not a bundled artifact.

## Sources

- Git, `gitworkflows(7)` — topic branches, merge-upwards, throw-away integration, patch and merge workflows. https://git-scm.com/docs/gitworkflows — accessed 2026-12-08.
- Git, `git-merge(1)` — `ort` default for a single head, `--ff`/`--no-ff`/`--ff-only`, `--squash`, conflict presentation and `merge.conflictStyle`. https://git-scm.com/docs/git-merge — accessed 2026-12-08.
- Git, `git-rebase(1)` — `--rebase-merges`, `--update-refs`, `--autosquash`, `--autostash` and rewrite cautions. https://git-scm.com/docs/git-rebase — accessed 2026-12-08.
- Git, `git-cherry-pick(1)` — commit duplication, `-x` source recording and conflict continuation. https://git-scm.com/docs/git-cherry-pick — accessed 2026-12-08.
- Git, `git-push(1)` — `--force-with-lease` and `--force-if-includes` as the guarded alternatives to `--force`. https://git-scm.com/docs/git-push — accessed 2026-12-08.
- Git, `githooks(5)` — client hooks, `core.hooksPath`, `--no-verify` bypass and server-side hooks. https://git-scm.com/docs/githooks — accessed 2026-12-08.
- Git, `git-branch(1)` — `--merged`, `--no-merged`, `--contains` and worktree occupancy markers. https://git-scm.com/docs/git-branch — accessed 2026-12-08.
- Git, `git-reflog(1)` — local-only reflog and default expiry, which limits its use as a shared backup. https://git-scm.com/docs/git-reflog — accessed 2026-12-08.
- Pro Git, 2nd edition, Ch. 5 "Distributed Git" and Ch. 7 "Git Tools" — distributed workflows and rewriting-history cautions. https://git-scm.com/book/en/v2 — accessed 2026-12-08.
- Git, `v2.56.1` release notes — current security release, confirming the version anchor. https://github.com/git/git/tree/master/Documentation/RelNotes — accessed 2026-12-08.

Version-specific defaults change. Confirm `git --version`, configuration and hosting policy before recommending a flag or claiming a protected-branch behavior.

## Reference map

| File | Load when |
|---|---|
| [Branching and merge](references/branching-and-merge.md) | You are choosing a branch model, integration strategy or backport path. |
| [Review and history](references/review-and-history.md) | A change must be split, reordered, squashed or presented as reviewable history. |
| [Conflict policy](references/conflict-policy.md) | Conflicts recur, a resolution is ambiguous, or lockfiles/generated files conflict. |
| [Hooks and protected branches](references/hooks-and-protected-branches.md) | You are defining a workflow gate, installing hooks, or mapping policy to hosting rules. |
| [Failure modes](references/failure-modes.md) | A merge, rebase, cherry-pick or review workflow has already gone wrong. |
