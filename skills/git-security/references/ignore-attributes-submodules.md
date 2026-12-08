# Ignore, attributes and submodules

## When to load this reference

Load when `.gitignore`, `.gitattributes` or `.gitmodules` changes what is committed, reviewed or shipped; when a release archive must be trusted; or when a submodule or vendored repository is about to be used.

## `.gitignore` is hygiene, not access control

`.gitignore` specifies intentionally untracked files that Git should ignore. It does not affect files already tracked, does not remove content from history, and does not protect a secret. A tracked file stays tracked until it is removed from the index.

| Source | Scope | Shared? |
|---|---|---|
| Command-line patterns | One command | No |
| `.gitignore` in a directory and its parents | That subtree; lower-level files override higher-level ones | Yes, if committed |
| `$GIT_COMMON_DIR/info/exclude` | This repository, not committed | No |
| `core.excludesFile` (often a global ignore) | The user's repositories | No |

Rules that matter in review:

- A later matching pattern wins within a precedence level. Negation with `!` can re-include a file, but **not** if a parent directory is excluded; Git does not descend into excluded directories.
- Patterns from outside the working tree, such as `info/exclude` and the global excludes file, are treated as rooted at the working tree.
- `git add -f <path>` overrides ignore. Ignore is a default, not a prohibition.
- To stop tracking a file, use `git rm --cached <path>` and commit; add the path to `.gitignore` so it is not reintroduced. The working file remains unless it is also deleted.
- A file can be ignored for one developer and not another because global excludes differ. Do not rely on ignore for team-wide policy.

Verification:

```text
git check-ignore -v <path>
git ls-files -- <path>
git status --ignored --short
```

`git check-ignore -v` names the file and line that decided the match. If it prints nothing, the path is not ignored. `git ls-files` proves whether the path is tracked. A path can be both tracked and matched by an ignore rule; tracking wins.

`git update-index --assume-unchanged` and `--skip-worktree` are local index hints, not security controls. They do not remove content from the repository and can be reset by ordinary operations.

## `.gitattributes` changes content and review

Attributes apply per path and can be set, unset or given a value. Later matching lines override earlier ones per attribute; negative patterns are forbidden; a directory pattern does not recursively match every path inside it.

| Attribute | Effect | Security relevance |
|---|---|---|
| `export-ignore` | Path is omitted from `git archive` | Can remove a license, notice or security policy from a release; review the omission |
| `export-subst` | Expands `$Format:...$` placeholders in archived files | Release content differs from the checkout; verify what shipped |
| `text`, `eol` | Line-ending normalization | Reproducibility and diff noise; not a secret control |
| `filter=<driver>` | Selects a clean/smudge/process filter | The driver command is configured outside the repository and executes code |
| `merge=<driver>` | Selects a custom merge driver | The driver executes code and can change conflict results |
| `diff=<driver>` | Selects a diff driver or textconv command | External command runs during diff; output may expose content |
| `-diff` | Treats a path as binary for diffs | Hides content from textual review; do not use it to conceal a secret |

A repository can select a filter or merge driver by name, but the command is defined in Git configuration (`filter.<driver>.*`, `merge.<driver>.*`, `diff.<driver>.*`). A cloned repository does not normally carry that configuration, but a copied config, an included config or an administrator's global config can supply it. Treat a filter or merge driver as code execution in the user's context and review both the attribute and the configured command.

`export-ignore` and `export-subst` are not redaction. A file omitted from an archive is still in the repository and its history. `export-subst` can embed a commit ID or other formatted metadata into a shipped file; that is not a secret by itself, but it means the archive is not byte-identical to the checkout.

Verification:

```text
git check-attr -a -- <path>
git archive --format=tar <ref> | tar -tf -
```

The archive listing is the release content. If the build uses a hosting-generated source archive instead of `git archive`, do not assume the two are identical; follow the provider's documentation and verify the checksum or signature the release process publishes.

## Submodules are separate trust domains

`.gitmodules` is a versioned file in the superproject. It defines each submodule's `path`, `url` and optional `update` mode. The file is controlled by whoever controls the superproject, so a change to it is a supply-chain change, not a local preference.

| Key | Meaning | Review question |
|---|---|---|
| `submodule.<name>.path` | Checkout path in the superproject | Does it shadow or replace an existing path? |
| `submodule.<name>.url` | Clone URL, absolute or relative to the superproject origin | Which host, owner and protocol? Is it the expected repository? |
| `submodule.<name>.update` | `checkout`, `rebase`, `merge` or `none` | Does the mode preserve or rewrite the submodule's local history? |
| `submodule.<name>.branch` | Tracking branch for `--remote` | Is remote tracking intended, or should the pinned commit rule? |

A submodule records a **commit** (a gitlink) in the superproject tree, not a branch. Pinning the commit is the default integrity mechanism. `git submodule update --remote` moves to the branch tip and defeats that pin; use it only when the update policy is explicit.

Security rules:

- Review `.gitmodules` diffs like code. A URL change can redirect every future clone to an attacker-controlled repository.
- A relative URL resolves against the superproject origin; confirm the resulting host and path.
- `.gitmodules` cannot carry a `!command` update mode; Git refuses to copy a custom command from it for security reasons. A local `.git/config` can still define one, so a custom update command is local code execution and must be reviewed.
- Protocol restrictions are configuration, not a property of the file. Do not enable a transport or a local-file protocol for an untrusted repository without understanding the risk.
- Submodule hooks and filters are code from a separate repository. Do not run them just to inspect them.
- `git submodule status` and `git ls-tree <ref> <path>` show the recorded commit. Verify it against the submodule's reviewed release, not just the path.

```text
git submodule status
git config --get-regexp '^submodule\.'
git ls-tree <ref> <submodule-path>
```

Do not print a submodule URL that may contain credentials. Redact userinfo.

## Archives and release assets

`git archive` writes the tree at the selected commit or tree. It respects `export-ignore`, may expand `export-subst`, and does not recursively include submodule working trees: the superproject records a gitlink, not the submodule's files. An archive is a snapshot of one tree, not a clone and not a complete dependency closure.

| Risk | Why it matters | Control |
|---|---|---|
| Path prefix is not normalized | `--prefix` may contain leading slashes or `../`; consumers may warn or mis-handle it | Inspect the file list; extract into an empty directory |
| Symlinks and modes | An archive can contain symlinks and executable bits | Extract unprivileged; do not preserve ownership from an untrusted archive |
| Missing submodule content | The archive looks complete but the gitlink has no files | Fetch submodules separately at the pinned commits if the build needs them |
| `export-ignore` omission | A required notice, license or policy file is absent | Review attributes; include required files |
| Hosting-generated archive | May differ from `git archive` and may not be signed | Verify the provider's checksum, signature or immutable release record |
| Filename trust | A file named `*.tar.gz` is not proof of content | Verify hash or signature before extraction or publication |

Safe handling:

1. Resolve the release to an immutable commit or tag and verify the tag signature if the project signs releases.
2. List the archive contents before extracting. Reject absolute paths, `..` components, unexpected symlinks and device files.
3. Extract as an unprivileged user into an empty directory; do not run the extraction as root and do not preserve ownership.
4. Verify the published checksum or signature against the artifact actually downloaded.
5. Record the commit, archive hash and verification result in the release evidence.

An archive signature proves who signed the archive, not that its contents are safe to execute. Review the build or install step as code.

## Review checklist

- [ ] Every ignore rule is explained by `git check-ignore -v`; no secret relies on being ignored.
- [ ] A tracked file is removed from the index with `git rm --cached`, not merely added to `.gitignore`.
- [ ] `.gitattributes` changes are reviewed for archive omission, placeholder expansion, hidden diffs and external drivers.
- [ ] Filter, merge and diff drivers are identified and their commands reviewed; an unknown driver is treated as code execution.
- [ ] `.gitmodules` URLs, paths and update modes are reviewed; submodule commits are pinned and verified.
- [ ] Archive contents are listed and extracted unprivileged before use.
- [ ] Release checksums or signatures are verified against the downloaded artifact.
- [ ] No secret, token or private key is printed during the review.

## Sources

- Git project, `gitignore` manual, current documentation: precedence, pattern format, tracked-file behavior, `git rm --cached`. https://git-scm.com/docs/gitignore — accessed 2026-12-08.
- Git project, `gitattributes` manual, current documentation: attribute states, `export-ignore`, `export-subst`, `filter`, `merge`, `diff`. https://git-scm.com/docs/gitattributes — accessed 2026-12-08.
- Git project, `gitmodules` manual, current documentation: `path`, `url`, `update`, `branch`, and the `!command` restriction. https://git-scm.com/docs/gitmodules — accessed 2026-12-08.
- Git project, `git-submodule` manual, current documentation: `init`, `update`, custom commands and `--remote`. https://git-scm.com/docs/git-submodule — accessed 2026-12-08.
- Git project, `git-archive` manual, current documentation: tree snapshot, `--prefix` normalization warning, `--worktree-attributes`, formats. https://git-scm.com/docs/git-archive — accessed 2026-12-08.
- Git project, `git-check-ignore` and `git-check-attr` manuals, current documentation: explaining ignore and attribute decisions. https://git-scm.com/docs/git-check-ignore and https://git-scm.com/docs/git-check-attr — accessed 2026-12-08.
- GitHub Docs, "About push protection", living: provider-side scanning; not a substitute for repository hygiene. https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection — accessed 2026-12-08.
