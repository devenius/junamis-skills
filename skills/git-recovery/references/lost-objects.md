# Lost objects and evidence

## When to load this reference

Load when a commit, tree or blob is no longer reachable from a branch; a branch was deleted; a stash was dropped; a force-push replaced a remote tip; or evidence must be preserved before `git gc`. Load it before any prune, expiry or filesystem cleanup.

## What Git can and cannot recover

| Lost thing | Still recoverable while… | Primary evidence |
|---|---|---|
| Commit after amend or rebase | The old commit is in a reflog, `ORIG_HEAD`, or unreachable objects | `git reflog`, `git fsck --unreachable` |
| Branch tip after `branch -D` | The commit is still reachable from HEAD or another ref, or unreachable but not pruned | `HEAD` reflog, other refs, `git fsck --lost-found` |
| File content committed earlier | The blob is reachable from a commit or tree | `git log --all -- <path>`, `git rev-list --objects` |
| Staged content | The index still has the blob, or an object was created | `git ls-files --stage`, `git fsck` |
| Dropped stash | The stash commit is unreachable but not pruned | `git fsck --unreachable`, then `git stash apply <sha>` |
| File never added to Git | No object exists | Editor local history, filesystem snapshots, backups |
| Untracked file removed by `clean` | No object exists | Filesystem or backup recovery only |
| Remote history after a force-push | A local clone, bundle or server-side retention exists | Teammate clones, hosting support, protected-ref retention |

Git is not a backup system. A commit that was never created, or an untracked file that was never staged, has no object to recover. State that plainly.

## Preserve evidence first

1. Stop commands that write: no `gc`, `prune`, `reflog expire`, `reset --hard`, `clean`, rebase or force-push.
2. Record `git status`, `git rev-parse HEAD`, `git reflog show --date=iso --all`, `git fsck --unreachable --no-reflogs`, `git count-objects -v` and `git worktree list`.
3. Copy the repository directory including `.git/logs`, or create a bundle for the objects and refs. A mirror clone copies refs and objects but **not** the source reflog; copy `.git/logs` separately when the reflog is evidence.
4. If the repository uses Git LFS, preserve the LFS object store as well as the Git objects. A Git blob may only contain a pointer.
5. Only then inspect candidates and create rescue refs. Creating a ref is a write; the user performs it.

Useful read-only commands:

```text
git fsck --unreachable --no-reflogs
git fsck --lost-found
git cat-file -p <sha>
git cat-file -t <sha>
git ls-tree -r <tree-ish>
git log --oneline --decorate --graph <sha>
git show --stat <sha>
git diff <sha> <expected>
git rev-list --objects --all
```

`git fsck --lost-found` writes dangling objects into `.git/lost-found/commit/` or `.git/lost-found/other/`; for a blob it writes the content into a file named by the object ID. It preserves data but does not restore it to the working tree, and it does not repair refs. Treat the output directory as evidence, not as a recovery target.

`git fsck --unreachable --no-reflogs` answers "what exists but is not reachable from a ref, ignoring reflog-only reachability?" It can be expensive on a large repository and can report missing objects in a partial clone. Do not prune because the output looks noisy.

## Recovering a commit

A lost commit is a real commit object with a parent, tree, author and message. Confirm it is the one you want before attaching a ref.

```text
git show --stat <sha>
git log --oneline <sha>
git branch rescue/<name> <sha>
git switch rescue/<name>
```

Then choose:

- **Keep it as a branch** when the commit is the tip you want.
- **Cherry-pick it** onto the current branch when only its change is needed; the new commit gets a new SHA and must be re-signed if signing is required.
- **Merge it** when its ancestry matters.
- **Create a tag** when it is a release or audit point; an annotated tag is a separate object and must be signed separately if required.

Do not `git reset --hard <sha>` on a shared branch to "put it back". A rescue branch plus a merge or revert is reviewable and does not move history other people depend on.

## Recovering a file or blob

| Goal | Command shape | Check |
|---|---|---|
| Restore a path from a commit | `git restore --source=<rev> -- <path>` | `git diff --exit-code <rev> -- <path>` |
| Inspect a blob without writing | `git cat-file -p <blob>` | Type is `blob` |
| Recover a blob to a file | redirect `git cat-file -p <blob>` to a path the user chooses | Compare `git hash-object <file>` with the blob ID |
| List a tree | `git ls-tree -r <tree-ish>` | Path and mode match |
| Find the last commit touching a path | `git log --all --oneline -- <path>` | Commit is the content source |

If the blob is an LFS pointer, `git cat-file -p` shows `version https://git-lfs.github.com/spec/v1` and an object ID; the content is in the LFS store or remote, not in the Git object. Do not present the pointer as the file.

## Stash recovery

A stash is a commit (or a small commit graph) referenced by `refs/stash` and its reflog. `git stash apply` leaves the stash entry in place; `git stash pop` removes it after applying. Prefer `apply` until the result is verified.

If the entry was dropped, the commit may still be unreachable. `git fsck --unreachable` can find a commit whose message looks like `WIP on <branch>` or `On <branch>: <message>`. `git stash apply <sha>` accepts a commit that looks like a stash commit. Apply it to a clean tree, inspect the diff, and only then drop or delete anything.

`git stash clear` removes all entries and makes them subject to pruning. It is not a cleanup command to run during an incident.

## Amend, rebase, reset and force-push

| Event | Where the old tip usually survives |
|---|---|
| `git commit --amend` | `HEAD@{1}` in the current branch reflog |
| `git rebase` | `ORIG_HEAD`, the branch reflog, and the rebase's temporary refs while it runs |
| `git reset --hard` | `ORIG_HEAD` and `HEAD@{1}` |
| `git branch -D` | `HEAD` reflog if it was checked out; otherwise the branch reflog is gone, and the object may be unreachable |
| `git push --force` | Local reflog of the remote-tracking ref only if it was updated locally; teammates' clones and hosting retention may help |

A force-push does not create a local reflog entry for every remote change. The remote-tracking ref records what this clone last fetched, not the server's full history. Server-side recovery is hosting-specific; say so rather than promising it.

## Garbage collection and pruning

`git gc` prunes unreachable objects after `gc.pruneExpire` (default two weeks), prunes reflog entries after the reflog expiry settings, and may remove stale worktree metadata. `git prune` removes unreachable objects; `git prune -n` is a dry run. `git gc --prune=now` removes loose objects regardless of age and increases corruption risk if another process writes concurrently.

Before any garbage collection:

- Create rescue refs for every object that matters.
- Copy the repository or bundle it.
- Confirm the reflog evidence is preserved outside `.git/logs` if it will be pruned.
- Confirm no other Git process is writing.
- Get explicit approval; garbage collection is irreversible.

Do not run `git reflog expire --expire=now --all` to "clean up" during recovery. It removes the map to the objects you are trying to find.

## Partial clones, alternates and multiple worktrees

A partial clone may omit blobs and fetch them on demand from a promisor remote. `git fsck` can report missing objects that are intentionally absent; do not prune them. A missing blob may require network access to the promisor.

Alternates and shared object stores mean the object may live outside this repository. Inspect the path printed by `git rev-parse --git-path objects/info/alternates`, and use `git count-objects -v`; do not delete a shared object store to reclaim space.

Worktrees share refs and objects. A branch checked out in another worktree may hold the only ref to a commit; `git worktree list` shows occupancy. Do not remove a worktree or its branch until its refs and working-tree changes are accounted for.

## Sources

- Git project, `git-fsck` manual, current documentation: `--unreachable`, `--lost-found`, `--no-reflogs`, `--connectivity-only`. https://git-scm.com/docs/git-fsck — accessed 2026-12-08.
- Git project, `git-gc` manual, current documentation: reflog pruning, `gc.pruneExpire`, `--prune=now` risk. https://git-scm.com/docs/git-gc — accessed 2026-12-08.
- Git project, `git-prune` manual, current documentation: `-n` dry run, `--expire`, promisor exclusion. https://git-scm.com/docs/git-prune — accessed 2026-12-08.
- Git project, `git-stash` manual, current documentation: `refs/stash`, apply versus pop, stash-like commits. https://git-scm.com/docs/git-stash — accessed 2026-12-08.
- Git project, `git-cat-file` manual, current documentation: object inspection and batch modes. https://git-scm.com/docs/git-cat-file — accessed 2026-12-08.
- Git project, `git-bundle` manual, current documentation: create, verify and unbundle. https://git-scm.com/docs/git-bundle — accessed 2026-12-08.
- Git project, `git-clone` manual, current documentation: mirror clone and what a clone copies. https://git-scm.com/docs/git-clone — accessed 2026-12-08.
- Git project, `git-worktree` manual, current documentation: shared refs and worktree occupancy. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
