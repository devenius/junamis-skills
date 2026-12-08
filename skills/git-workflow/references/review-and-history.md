# Reviewable commits and history

## When to load this reference

Load when a change must be split, reordered, squashed, rebased or presented for review, or when reviewers cannot tell what a branch actually changes. Use it to shape history before publication, not to rewrite shared history.

## Commit unit

A commit should be one coherent change that a reviewer can accept or reject on its own. It should build and pass its focused checks where practical. Separate:

- mechanical formatting from behavior;
- dependency or lockfile churn from code that uses the dependency;
- generated or vendored files from source;
- a migration from the application change that depends on it when ordering matters;
- a revert from unrelated cleanup.

If a commit cannot be described in one sentence without "and", it is probably two commits.

## Message shape

| Part | Guidance | Enforced by |
|---|---|---|
| Subject | Imperative, specific, approximately 50–72 characters by convention | `commit-msg` hook, CI, review |
| Body | Why the change is needed, constraints, alternatives rejected | Review |
| Trailers | `Signed-off-by`, `Co-authored-by`, issue or ticket references | Project policy and hooks |
| References | Issue, design or incident link when the project uses them | Project convention |

These are conventions, not Git rules. Git accepts any message; the repository must enforce what it needs. Do not invent a subject-length rule and present it as a Git requirement.

## Preparing a reviewable branch

1. **Confirm the base and scope.** `git log --oneline --graph base..HEAD`, `git diff --stat base...HEAD`, `git diff base...HEAD`.
2. **Split by intent.** Use interactive rebase to reorder and split commits only while the branch is private. `git rebase -i <base>` and `edit`/`split` are user actions.
3. **Fold fixups.** Create `git commit --fixup=<commit>` and use `git rebase -i --autosquash <base>` while private. Do not autosquash shared commits.
4. **Re-run checks after every rewrite.** A clean history that no longer builds is worse than a messy one that does.
5. **Show the delta after review.** After a force-push, provide `git range-diff <old-base>..<old-head> <new-base>..<new-head>` or an equivalent summary.
6. **Keep the branch current deliberately.** Rebase a private branch or merge the base in; state the choice. Avoid habitual merge-from-base commits that clutter history.

## Presenting the change

- Put the problem, the approach and the risk in the pull request description. The commit list is not the description.
- Call out the commit that contains the behavioral change and any commit that is purely mechanical.
- List the checks actually run, with the command and result. Do not say "tests pass" without evidence.
- Identify what was not tested and why.
- For a stacked change, state the dependency order and the base of each pull request.
- For a revert, link the original commit and explain why reverting is safer than fixing forward.

## Squash rules

Squashing is appropriate when the individual commits add no review, bisect or backport value. When squashing:

- preserve `Co-authored-by`, `Signed-off-by` and issue trailers;
- write a final message that describes the whole change, not the last fixup;
- confirm the squashed tree equals the reviewed tree (`git diff <reviewed-head> <squashed-commit>` should be empty);
- do not squash across logically separate changes just to reduce the count.

## Rewrite safety

| Situation | Allowed | Not allowed |
|---|---|---|
| Private topic branch, no one else based work on it | Amend, rebase, autosquash, force-with-lease | Force without checking the remote |
| Published topic branch under review | Add commits, or coordinated rebase with range-diff | Silent rewrite that loses reviewer context |
| Shared default or release branch | Additive commits, revert | Rebase, amend, force-push |
| Commit already tagged or deployed | Additive fix or revert | Moving or deleting the tag without an explicit release decision |

## Verification commands

```bash
git status --short --branch
git log --oneline --graph --decorate base..HEAD
git diff --stat base...HEAD
git diff --check
git range-diff <old-base>..<old-head> <new-base>..<new-head>  # after a rewrite
git rev-list --count base..HEAD
git show --stat <commit>
git log --format='%h %s%n%b' base..HEAD
```

`git diff --check` reports whitespace errors and conflict markers. `git range-diff` compares two versions of a series and is the clearest evidence that a rewrite preserved intent.

## Review evidence checklist

- The diff against the merge base contains only the intended change.
- Each commit has a coherent message and no secret or generated churn.
- The branch builds and passes the checks the project requires.
- Conflict resolutions, if any, are explained and tested.
- The final tree matches what was reviewed.
- The merge strategy and target branch are stated.
- Every unverified check or host setting is labelled.

## Anti-patterns

- "Fix review comments" commits left in the final history instead of fixups.
- A single commit containing a rename, a dependency upgrade and a behavior change.
- Force-pushing without a range-diff and then asking for a fresh review.
- Rewriting a branch after reviewers have left line comments, without preserving context.
- Using commit count as a quality metric.
- Rewriting shared history to make the graph look tidy.

## Sources

- Git, `git-rebase(1)` — interactive rebase, `--autosquash`, `--rebase-merges` and `--update-refs`. https://git-scm.com/docs/git-rebase — accessed 2026-12-08.
- Git, `git-commit(1)` — `--fixup`, `--amend`, trailers and message handling. https://git-scm.com/docs/git-commit — accessed 2026-12-08.
- Git, `git-range-diff(1)` — comparing two versions of a commit series. https://git-scm.com/docs/git-range-diff — accessed 2026-12-08.
- Git, `git-diff(1)` — `--check`, `--stat` and three-dot range semantics. https://git-scm.com/docs/git-diff — accessed 2026-12-08.
- Pro Git, 2nd edition, Ch. 7 "Rewriting History" — amend, rebase and the caution that rewritten commits are new commits. https://git-scm.com/book/en/v2/Git-Tools-Rewriting-History — accessed 2026-12-08.
