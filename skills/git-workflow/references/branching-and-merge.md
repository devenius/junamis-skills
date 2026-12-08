# Branching models and integration strategy

## When to load this reference

Load when choosing or reviewing a branch model, deciding how a change reaches the default branch, planning a release or maintenance branch, or resolving disagreement about merge, rebase, squash and cherry-pick.

## Model selection

| Model | Shape | Best fit | Costs |
|---|---|---|---|
| Trunk-based | Short-lived topic branches, frequent integration to one trunk | Continuous delivery, strong automated checks, feature flags | Requires discipline and fast review; unfinished work must be hidden behind flags |
| GitHub-flow-like | Branch from default, pull request, merge, deploy | Small teams, web services, one production version | Weak fit for multiple supported releases |
| Release branches | Trunk plus `release/x.y` and maintenance branches | Versioned libraries, regulated or scheduled releases | Backport and merge-upkeep work |
| Git-Flow-shaped | `main`, `develop`, feature, release, hotfix | Long release cycles with explicit stabilization | Many long-lived branches, complex merges, slow feedback |
| Stacked branches | A chain of small dependent pull requests | Large changes split for review | Restacking and rebase coordination |

Choose from release cadence, number of supported versions, review capacity, deploy frequency and rollback model. Do not adopt a model because it is popular; write down the constraints it satisfies.

### Branch roles

| Branch | Purpose | Lifetime | Protection |
|---|---|---|---|
| Default/trunk | Integrated, deployable history | Permanent | Required review and checks; no force-push |
| Topic/feature | One change set | Days to a few weeks | Owner-controlled; rebase allowed while private |
| Release | Stabilization for a version | Until support ends | Restricted merges; signed tags |
| Maintenance | Fixes for an older supported version | Support window | Restricted merges; backport path |
| Hotfix | Urgent production fix | Hours to days | Same checks as release, with an emergency audit path |
| Throw-away integration | Test combined topics | Hours | Never base work on it |

## Integration decision

| Strategy | Command shape | History | Use when | Avoid when |
|---|---|---|---|---|
| Fast-forward | `git merge --ff-only <branch>` | Linear | Branch is current with the base | Non-fast-forward would need a merge commit |
| Merge commit | `git merge --no-ff <branch>` | Topology preserved | You want the integration point and individual commits | Policy requires linear history |
| Squash | `git merge --squash <branch>` then commit | One commit | Topic history is noisy and the change is one unit | Commits carry bisect, backport or authorship value |
| Rebase + fast-forward | `git rebase <base>` then `git merge --ff-only` | Linear, new IDs | Branch is private and owned by one author | The branch is published or shared |
| Cherry-pick | `git cherry-pick -x <commit>` | New commit | Backport or selective fix | The same change is already merging to the same branch |
| Merge queue | Host-managed | Policy-dependent | Base moves often and checks are reliable | Checks are flaky or the host lacks a queue |

`git merge` fast-forwards when possible by default. `--no-ff` forces a merge commit; `--ff-only` refuses anything else. Current Git uses `ort` as the default strategy for a single head. Confirm the installed version before naming strategy options.

## Choosing by change type

- **Feature on trunk-based delivery:** short-lived branch, small commits, rebase while private, squash or merge according to review policy, deploy behind a flag.
- **Library release:** topic branch to trunk, release branch cut at the release commit, tag the release, cherry-pick fixes to maintenance with `-x`, merge maintenance upward where the model requires it.
- **Hotfix:** branch from the deployed tag or maintenance branch, minimal fix, same checks, tag and deploy, then backport or merge to trunk. Do not fix only the release branch and forget trunk.
- **Revert of a shared change:** `git revert` creates an additive commit. Prefer it to rewriting a published branch.
- **Large refactor:** stacked or sequential pull requests; keep mechanical renames separate from behavior changes.

## Upstream and base hygiene

- Confirm the base commit with `git merge-base --is-ancestor <base> HEAD` and `git log --oneline <base>..HEAD`.
- Keep `pull.ff=only` or a deliberate `pull.rebase` setting so a routine `pull` does not create an accidental merge commit.
- Fetch before comparing; a stale remote-tracking ref is not the remote's current state.
- When the base moves, either merge it in (preserves history) or rebase the private branch (linear, new IDs). State which and why.
- Delete merged topic branches after confirming they are merged, not merely closed.

## Backports

1. Fix on the oldest branch that needs the fix, or on trunk and backport deliberately.
2. Use `git cherry-pick -x <commit>` to record the source commit in the message.
3. Resolve differences caused by the older codebase; do not blindly take the newer file.
4. Run the older branch's checks, which may differ from trunk.
5. Record the source and target commits in the release or issue record.
6. Do not cherry-pick a commit that is also being merged into the same target; that creates duplicate changes.

## Evidence to record

- Model and constraints, branch roles and lifetimes.
- Base commit and the command proving ancestry.
- Integration strategy and who applies it.
- For a backport: source commit, target commit and check results.
- For a release branch: cut point, tag and supported-version window.

## Anti-patterns

- Long-lived feature branches that merge once per quarter.
- Mixing merge commits and rebases on the same shared branch without a rule.
- Rebasing a branch other people have based work on.
- Squashing without preserving authorship or trailers.
- Cherry-picking to "fix" a merge conflict instead of understanding the base.
- Treating a green pull request as proof that the merged result is green.

## Sources

- Git, `gitworkflows(7)` — topic branches, merge-upwards, throw-away integration and release tagging. https://git-scm.com/docs/gitworkflows — accessed 2026-12-08.
- Git, `git-merge(1)` — `ort` default, `--ff`, `--no-ff`, `--ff-only`, `--squash` and conflict presentation. https://git-scm.com/docs/git-merge — accessed 2026-12-08.
- Git, `git-rebase(1)` — rewrite semantics, `--rebase-merges`, `--update-refs`. https://git-scm.com/docs/git-rebase — accessed 2026-12-08.
- Git, `git-cherry-pick(1)` — `-x`, conflict continuation and duplicate-commit implications. https://git-scm.com/docs/git-cherry-pick — accessed 2026-12-08.
- Pro Git, 2nd edition, Ch. 5 "Distributed Git" — integration and patch workflows. https://git-scm.com/book/en/v2/Distributed-Git-Distributed-Workflows — accessed 2026-12-08.
