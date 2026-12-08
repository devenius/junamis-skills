# Credentials and secrets

## When to load this reference

Load when reviewing how Git stores or supplies credentials, when a token is embedded in a remote URL, when a credential helper is proposed, or when a secret is found in the working tree, index, history, tags, LFS or release assets.

## Credential flow

Git asks a credential helper for a username and password (or token) for a **credential context** derived from the URL. Helpers receive an operation — `get`, `store` or `erase` — and a set of attributes on standard input. A helper may return a subset; Git stops consulting further helpers once both username and password are available.

| Layer | Mechanism | Security property |
|---|---|---|
| OS keychain or credential manager | Platform helper or reviewed third-party manager | Encrypted or access-controlled storage, often with OS session binding |
| In-memory cache | `git-credential-cache` | Credentials live for a bounded time; still readable by the user's processes |
| Plaintext file | `git-credential-store` | Unencrypted URLs in `~/.git-credentials` or the XDG credentials file; filesystem permissions only |
| URL userinfo | `https://user:token@host/repo` | Token appears in remote config, process arguments, logs and support bundles |
| Environment or askpass | `GIT_ASKPASS`, `core.askPass`, `SSH_ASKPASS` | The helper program sees the prompt; the secret may still reach logs or process state |
| SSH key | Key file plus agent | Key possession authenticates; passphrase and file permissions protect the key |

`git credential fill` prints the credential to standard output, including the password. Do not run it in a shared terminal, CI log, screen share or ticket. `git credential approve` and `git credential reject` update helpers; they do not revoke the credential on the server.

## Configuration review

| Setting | What to check |
|---|---|
| `credential.helper` | Which helper, in what order, and whether an empty value resets the list |
| `credential.<url>.helper` | Per-host or per-path scoping; exact protocol and host matching |
| `credential.useHttpPath` | Whether the path is part of the context; enabling it separates repositories on one host |
| `credential.username` | Static username is not a secret, but it identifies the account |
| `credential.interactive` | `false` prevents prompts in automation; failure must be explicit |
| `core.askPass`, `GIT_ASKPASS`, `SSH_ASKPASS` | The program that receives the prompt; review it as code |
| `remote.<name>.url` | Whether userinfo is embedded; do not print the URL if it may contain a token |
| `http.<url>.extraHeader` | Authorization headers in config; a secret outside the helper |

Read only what is needed:

```text
git config --show-origin --get-all credential.helper
git config --show-origin --get-regexp '^credential\.'
git remote
```

List remote names before URLs. If a URL must be inspected, redact the userinfo. Do not dump the entire config; it can contain tokens, headers and local paths.

## Replacing weak storage

1. Identify every helper in order and every credential context in use.
2. Choose an OS keychain or reviewed manager; scope it to the hosts and paths that need it.
3. Remove embedded URL credentials with the platform's remote-URL command, then rotate the old token. Removing the string does not revoke the credential.
4. Clear the old helper's stored entry using its own erase operation or documented command.
5. Set `credential.interactive=false` and `GIT_TERMINAL_PROMPT=0` in automation so a missing credential fails instead of hanging or prompting.
6. Verify with a fetch that uses the new path, then confirm the old credential is denied.
7. Record the helper, scope, owner and rotation date; do not record the value.

A helper name is executed by the shell. A helper configured by an untrusted repository, a copied config or a wrapper script is code execution with the user's privileges. Prefer a reviewed absolute path or the platform's manager. `git help -a` lists installed `credential-*` helpers; installation does not imply trust.

## Secret hygiene

### Prevent

- Keep local environment files, key material and generated credentials out of the index; add rules to `.gitignore` or `.git/info/exclude` for local paths.
- Enable the hosting provider's secret scanning and push protection where available. Treat the provider as detection, not authorization.
- Use a `pre-commit` or `pre-push` check for fast feedback; remember that `--no-verify` bypasses it.
- Keep credentials in a manager and inject them at runtime; a `.env` file on disk is not a secret store.
- Never place a secret in a commit message, tag message, test fixture, example, issue template or release note.

### Detect

Search **paths and metadata**, not values. A command line containing the secret is itself a leak into shell history and process listings.

```text
git grep -l -I '<non-secret pattern>' -- .
git log --all --name-only -- <suspicious-path>
git log --all --oneline -- <suspicious-path>
git rev-list --objects --all
```

`git grep -l` prints only matching paths; `-I` skips binary files. `git log -S<string>` and `git log -G<regex>` search content changes, but the search string is visible in the command line and output can expose the value. Prefer a local scanner with masked output, or search by path and commit first. A scanner finding is a location and type; never paste the value into a ticket, chat or prompt.

### Respond

| Step | Action | Evidence |
|---|---|---|
| 1 | Stop using the credential; do not test it against a live service | Time, actor, affected repository |
| 2 | Revoke it at the issuer | Revocation confirmation, not the value |
| 3 | Rotate dependents and update consumers | New credential ID or version, owner |
| 4 | Assess scope: what could it access, from where, for how long | Access logs, token scope, audit records |
| 5 | Preserve non-secret evidence: paths, commit SHAs, tag names, scanner rule IDs | Redacted report |
| 6 | Remove from the tip if appropriate: `git rm --cached <path>` and commit | New commit SHA; working file preserved if intended |
| 7 | Plan history, tag, LFS and cache cleanup only after rotation | Mirror, backup, approval, coordination |

Deleting a file and committing removes it from the current tree, not from history, tags, forks, clones, caches, CI logs, release assets or the reflog. `git rm --cached` also leaves the file in the working tree, where it can be re-added by accident. Do not describe tip removal as removal from the repository.

## History rewriting, last

History rewriting is a separate, destructive project. It changes every descendant SHA, invalidates signatures, breaks open pull requests and requires every clone to re-synchronize. Do not recommend it as the first response to a secret.

Before any rewrite:

- [ ] The credential is revoked and rotated; the old value is confirmed denied.
- [ ] Scope and misuse assessment is recorded; incident response is engaged if needed.
- [ ] A mirror or bundle and a filesystem copy exist, including tags and refs.
- [ ] The rewrite is rehearsed in a separate clone, not the only copy.
- [ ] Tags, notes, replace refs, LFS objects and submodule references are inventoried.
- [ ] The owner approves the rewrite, the force-push window and the communication plan.
- [ ] Every collaborator knows to stop pushing and to re-clone or reset after the rewrite.
- [ ] Signatures are re-created where policy requires them; old signatures do not survive.
- [ ] Forks, caches, release assets and CI logs are handled separately; a rewrite does not reach them.

The Git project recommends a dedicated history-filtering tool over `git filter-branch`; `git filter-repo` is the tool named in the `git-filter-branch` manual. It is a tool, not a bundled skill, and the user runs it. BFG is a third-party tool with its own trust and licensing; this library does not bundle or recommend it. Any filter must be reviewed before it rewrites objects, and the result must be verified in a mirror before any force-push.

After a rewrite, verify the new history, tags and signatures, confirm the secret is absent from the rewritten objects, and only then coordinate the force-push. A force-push can be rejected by server policy, and a protected ref may require an administrator; that is a hosting decision, not a Git command.

## Special locations

| Location | Why it is missed | Handling |
|---|---|---|
| Tag and release messages | Tag objects are separate from commits | Inspect `git cat-file -p <tag>`; delete and recreate signed tags with approval |
| LFS objects | Git stores a pointer, not the content | Inventory the LFS store and remote; rotate, then handle LFS objects separately |
| Submodule history | A separate repository with its own refs | Assess and clean the submodule repository independently |
| CI logs and artifacts | Outside the Git object store | Route to `security-secrets`; purge or expire per platform |
| Fork network and caches | Copies outside the origin | Hosting-specific; a rewrite in the origin does not reach them |
| Reflog and dangling objects | Local, not pushed | Rotation first; clean only with a mirror and approval |

## Sources

- Git project, `gitcredentials` manual, current documentation: credential contexts, helper protocol, `get`/`store`/`erase`, helper selection. https://git-scm.com/docs/gitcredentials — accessed 2026-12-08.
- Git project, `git-credential-store` manual, current documentation: plaintext storage, file locations, filesystem permissions only. https://git-scm.com/docs/git-credential-store — accessed 2026-12-08.
- Git project, `git-credential-cache` manual, current documentation: in-memory cache and timeout. https://git-scm.com/docs/git-credential-cache — accessed 2026-12-08.
- Git project, `git-credential` manual, current documentation: `fill`, `approve`, `reject` and the input/output format. https://git-scm.com/docs/git-credential — accessed 2026-12-08.
- Git project, `git-config` manual, current documentation: `credential.helper`, `credential.<url>.helper`, `credential.useHttpPath`, `credential.interactive`. https://git-scm.com/docs/git-config — accessed 2026-12-08.
- Git project, `git-filter-branch` manual, current documentation: rewrite hazards and the recommendation to use a dedicated filtering tool. https://git-scm.com/docs/git-filter-branch — accessed 2026-12-08.
- Git project, `git-rm` manual, current documentation: `--cached` removes from the index, not history. https://git-scm.com/docs/git-rm — accessed 2026-12-08.
- GitHub Docs, "About push protection", living: secret scanning and push protection availability. https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection — accessed 2026-12-08.
