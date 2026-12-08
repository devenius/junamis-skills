# Git object model, refs, index and worktrees

## When to load this reference

Load when you need to explain or inspect what a repository actually stores: object types and IDs, branch/tag/remote refs, pseudorefs, index stages, linked worktrees, submodules, shallow or partial clones, and SHA-1/SHA-256 or files/reftable formats. Load it before recommending tooling that reads `.git` directly.

## The four layers

| Layer | What it holds | Scope | Inspect with |
|---|---|---|---|
| Object database | Blobs, trees, commits, annotated tags | Shared by all worktrees | `git cat-file -t <id>`, `git cat-file -p <id>`, `git count-objects -vH` |
| Refs | Names for commits or objects: branches, tags, remotes, notes | `refs/` shared except a few namespaces | `git show-ref`, `git for-each-ref`, `git rev-parse` |
| Index | Staged tree, stat data, conflict stages | Per worktree | `git ls-files --stage`, `git ls-files -u`, `git status` |
| Worktree | Checked-out files plus `HEAD` and index | One main, zero or more linked | `git worktree list --porcelain`, `git status` |

### Objects

| Object | Contains | Notes |
|---|---|---|
| Blob | File content only | No name, mode or history; identical content deduplicates. |
| Tree | Entries of mode, type, object ID and name | Represents one directory snapshot; subtrees are tree entries. |
| Commit | Root tree, parent IDs, author, committer, message | Changing any field or parent changes the commit ID and all descendants. |
| Annotated tag | Target object, tag name, tagger, message, optional signature | A tag object is distinct from the lightweight ref that points at a commit. |

- Object IDs are content-addressed. The default storage format is SHA-1; SHA-256 repositories exist and are opt-in. Check `git rev-parse --show-object-format` before assuming a hash length.
- `git cat-file -p <rev>` pretty-prints the object; `git rev-parse <rev>^{commit}` peels a tag or verifies the type.
- Tree entries carry file modes (regular, executable, symlink, gitlink). A gitlink is a submodule commit reference, not file content.
- Replace refs (`refs/replace/*`) and grafts can alter history presentation. Treat an unexpected history as possibly rewritten by configuration, not necessarily corrupt.

### Refs and pseudorefs

| Name | Meaning | Shared across worktrees? |
|---|---|---|
| `refs/heads/*` | Local branches | Yes |
| `refs/tags/*` | Tags, lightweight or annotated | Yes |
| `refs/remotes/<remote>/*` | Remote-tracking observations from the last fetch | Yes |
| `refs/notes/*` | Notes attached to objects | Yes |
| `HEAD` | Current branch symref or detached commit | No, per worktree |
| `ORIG_HEAD` | Previous tip saved by some operations | No |
| `MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REBASE_HEAD` | In-progress operation state | No |
| `refs/bisect/*`, `refs/worktree/*`, `refs/rewritten/*` | Operation-specific refs | No |

- `git symbolic-ref HEAD` shows the branch `HEAD` points to; `git rev-parse HEAD` shows the commit.
- Newer Git can store refs in the `reftable` backend instead of loose files plus `packed-refs`. Check `git rev-parse --show-ref-format`; do not parse `.git/refs` by hand.
- Reflogs are local per-ref update logs. They are not fetched or pushed and expire; they are not a shared backup.
- Remote-tracking refs are observations, not the remote's live state. A stale fetch makes `--force-with-lease` compare against an old expectation.

### Index

- The index is a binary staged snapshot, not a directory of files. `git ls-files --stage` shows mode, object ID, stage and path.
- During a conflict, one path can have stages 1 (base), 2 (ours) and 3 (theirs). `git ls-files -u` lists them.
- `git diff` compares working tree to index; `git diff --cached` compares index to `HEAD`; `git diff HEAD` compares working tree to `HEAD`.
- The index is per worktree. Two linked worktrees never share staged state.
- Sparse checkout changes which paths are materialized but not the committed tree; it is configuration plus a per-worktree pattern file.

### Worktrees

- A repository has one main worktree unless bare, plus zero or more linked worktrees.
- Each linked worktree has a private `$GIT_DIR` under `$GIT_COMMON_DIR/worktrees/<id>` and a `.git` file pointing to it. Objects and most refs live in `$GIT_COMMON_DIR`.
- Resolve paths with `git rev-parse --git-path <name>` instead of assuming `$GIT_DIR` or `$GIT_COMMON_DIR`.
- A branch is normally checked out in only one worktree. `git branch -vv` marks other-worktree branches with `+`; `git worktree add` refuses a branch already checked out unless forced.
- Per-worktree configuration requires the `extensions.worktreeConfig` extension and `git config --worktree`. Without it, `core.bare` and `core.worktree` have main-worktree exceptions.

### Submodules, shallow and partial clones

- A submodule is a gitlink in the superproject tree plus `.gitmodules` metadata. The superproject records a commit ID, not the submodule's files.
- Submodule initialization and update are separate per checkout. Multiple-worktree submodule support is incomplete; test the actual layout.
- A shallow clone records cut-off history in `.git/shallow`. Merge-base, blame, bisect and some log ranges can fail until history is fetched.
- A partial clone (`--filter`) omits objects and fetches them on demand from a promisor remote. Offline or missing-remote operations can fail.
- `--reference`/alternates borrow objects from another repository. Deleting or pruning the source can break the borrower.

## Safe inspection sequence

```bash
git --version
git rev-parse --show-toplevel --git-dir --git-common-dir
git rev-parse --is-bare-repository --is-shallow-repository
git rev-parse --show-object-format --show-ref-format
git status --short --branch
git show-ref --heads --tags
git for-each-ref --format='%(refname) %(objectname) %(upstream:short)'
git worktree list --porcelain
git count-objects -vH
```

For a suspected integrity problem, `git fsck --no-progress` reads the object graph. Treat its output as evidence, not a licence to delete objects.

## Evidence rules

- Record the full commit ID, not a short hash, when a decision depends on an exact revision.
- Record object format and ref format before recommending third-party tooling.
- Distinguish "not fetched" from "does not exist". A remote-tracking ref missing locally may exist on the remote.
- Do not claim a repository is shallow, partial, bare or corrupt without the matching `rev-parse` or `fsck` output.

## Sources

- Git, `git-worktree(1)`, manual updated for 2.56.0 — shared refs, per-worktree `HEAD`/index, `$GIT_DIR`/`$GIT_COMMON_DIR`. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- Git, `gitrepository-layout(5)` — objects, refs, `packed-refs`, `worktrees/<id>`, `config.worktree`. https://git-scm.com/docs/gitrepository-layout — accessed 2026-12-08.
- Git, `git-rev-parse(1)` — `--show-object-format`, `--show-ref-format`, `--git-common-dir`, `--git-path`. https://git-scm.com/docs/git-rev-parse — accessed 2026-12-08.
- Git, `git-init(1)` — `--object-format` and `--ref-format` including reftable. https://git-scm.com/docs/git-init — accessed 2026-12-08.
- Git, `git-clone(1)` — shallow, partial and reference clones. https://git-scm.com/docs/git-clone — accessed 2026-12-08.
- Pro Git, 2nd edition, Ch. 10 "Git Internals" — objects, trees, commits and refs. https://git-scm.com/book/en/v2/Git-Internals-Git-Objects — accessed 2026-12-08.
- Git, `v2.56.1` release notes — current security release. https://github.com/git/git/tree/master/Documentation/RelNotes — accessed 2026-12-08.
