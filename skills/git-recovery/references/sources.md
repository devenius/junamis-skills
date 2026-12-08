# Sources

## When to load this reference

Load when you need the exact manual, version boundary or date behind a recovery statement, or when a claim depends on a Git feature that may not exist on the installed version.

## Register

| Source | What it supports | Version or date note |
|---|---|---|
| `git-reflog` manual | Reflog syntax, `list`/`exists`/`expire`, local scope, 90/30-day expiry defaults | Manual last updated in the 2.51 line; verify `list`/`write`/`drop` on older Git |
| `git-reset` manual | `--soft`, `--mixed`, `--hard`, `--merge`, `--keep`, path form, `ORIG_HEAD` | Current manual; `--hard` untracked-file risk is documented |
| `git-restore` manual | `--source`, `--staged`, `--worktree`, `--ours`, `--theirs`, `--conflict` | Introduced after older toolchains; verify `git restore -h` before prescribing |
| `git-revert` manual | Revert commits, `-m`, `--no-commit`, sequencer | Current manual |
| `git-bisect` manual | Terms, `--first-parent`, `--no-checkout`, skip, log/replay, `run` exit codes | `--reset-when-found` is Git 2.56 |
| `git-cherry-pick` manual | `CHERRY_PICK_HEAD`, conflict state, sequencer, `-m` | Current manual |
| `git-fsck` manual | `--unreachable`, `--lost-found`, `--no-reflogs`, `--connectivity-only` | Current manual |
| `git-gc` manual | Reflog pruning, `gc.pruneExpire`, `--prune=now` risk | Current manual |
| `git-prune` manual | Dry run (`-n`), expiry, promisor exclusion | Current manual |
| `git-stash` manual | `refs/stash`, apply versus pop, stash-like commits | Current manual |
| `git-bundle` manual | Create, verify, unbundle | Current manual |
| `git-clone` manual | Mirror clone; clones do not carry the source reflog | Current manual |
| `git-worktree` manual | Shared refs, branch occupancy | Current manual |
| `git-filter-branch` manual | History-rewrite hazards; dedicated filtering tool recommended | Current manual |
| Git 2.56.0 release notes | `git add --resolved`, `git bisect --reset-when-found`, `git branch --delete-merged` | Released 2026-09-28 |
| GitHub, "Highlights from Git 2.56" | Conflict staging behavior, bisect cleanup, path-walk context | Published 2026-09-28 |

## Version boundaries

- **Git 2.56.1** (2026-10-26) is the reference anchor. It is not an assumption about the user's installation.
- **Git 2.56** adds `git add --resolved` and `git bisect --reset-when-found`. On older Git, stage named unmerged paths and use `git bisect reset` manually.
- **`git restore` and `git switch`** do not exist on older installations. Confirm with `git restore -h` and `git switch -h`; fall back to `git checkout <rev> -- <path>` and `git checkout <branch>`.
- **`git reflog list`, `write` and `drop`** are documented in the current manual but may be absent on old builds. `show`, `expire` and `exists` are the safer baseline.
- Reflog expiry defaults can be changed by configuration; read `gc.reflogExpire` and `gc.reflogExpireUnreachable` rather than assuming 90/30.
- Server-side recovery after a force-push is hosting-specific and not guaranteed. Do not generalize from local reflog behavior.

## Source selection

Use the Git project's manuals and release notes first. Use `git --version` and `git help <command>` on the affected machine to confirm a flag. Use Pro Git or a hosting vendor's documentation only when the question is conceptual or platform-specific, and record the edition and date. Do not cite a blog, forum answer or AI-generated summary as the authority for a command that changes history.

The authoring environment ran `git --version` (2.47.3) and opened the manuals listed above on 2026-12-08. No recovery command was executed against a repository.

## Sources

- Git project documentation index, current manuals: https://git-scm.com/docs — accessed 2026-12-08.
- `git-reflog`: https://git-scm.com/docs/git-reflog — accessed 2026-12-08.
- `git-reset`: https://git-scm.com/docs/git-reset — accessed 2026-12-08.
- `git-restore`: https://git-scm.com/docs/git-restore — accessed 2026-12-08.
- `git-revert`: https://git-scm.com/docs/git-revert — accessed 2026-12-08.
- `git-bisect`: https://git-scm.com/docs/git-bisect — accessed 2026-12-08.
- `git-cherry-pick`: https://git-scm.com/docs/git-cherry-pick — accessed 2026-12-08.
- `git-fsck`: https://git-scm.com/docs/git-fsck — accessed 2026-12-08.
- `git-gc`: https://git-scm.com/docs/git-gc — accessed 2026-12-08.
- `git-prune`: https://git-scm.com/docs/git-prune — accessed 2026-12-08.
- `git-stash`: https://git-scm.com/docs/git-stash — accessed 2026-12-08.
- `git-bundle`: https://git-scm.com/docs/git-bundle — accessed 2026-12-08.
- `git-clone`: https://git-scm.com/docs/git-clone — accessed 2026-12-08.
- `git-worktree`: https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- `git-filter-branch`: https://git-scm.com/docs/git-filter-branch — accessed 2026-12-08.
- Git 2.56.0 release notes: https://github.com/git/git/blob/v2.56.0/Documentation/RelNotes/2.56.0.adoc — accessed 2026-12-08.
- GitHub, "Highlights from Git 2.56", 2026-09-28: https://github.blog/open-source/git/highlights-from-git-2-56/ — accessed 2026-12-08.
