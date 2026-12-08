# Git configuration, remotes and transport

## When to load this reference

Load when a setting behaves differently than expected, a remote uses an unfamiliar URL or credential path, fetch or push updates the wrong ref, or you must explain configuration precedence and transport trust before changing repository behavior.

## Configuration scopes and precedence

| Scope | Typical location | Selected with | Trust |
|---|---|---|---|
| system | `$(prefix)/etc/gitconfig` | `--system` | Protected |
| global | `$XDG_CONFIG_HOME/git/config` and `~/.gitconfig` | `--global` | Protected |
| local | `$GIT_DIR/config` | `--local` | Repository-controlled |
| worktree | `$GIT_DIR/config.worktree` | `--worktree` | Repository-controlled; needs `extensions.worktreeConfig` |
| command | `-c key=value`, `GIT_CONFIG_COUNT` environment | `-c` | Protected |

Reading follows system, global, local, worktree, then command; a later value normally wins. Writing changes one file at a time. Use:

```bash
git config --list --show-origin --show-scope
git config --get <key>
git config --show-origin --get <key>
```

- `extensions.worktreeConfig` must be enabled before `git config --worktree` is usable. Older Git refuses repositories with unknown extensions.
- Some settings are honoured only in protected configuration (system, global, command) so an untrusted repository cannot redirect behavior. Do not move a protected setting into local config to "make it work".
- `safe.directory` exists because ownership checks can reject a repository owned by another user. Add a path only after verifying why ownership differs.
- Configuration can execute code or redirect traffic: `core.hooksPath`, `core.sshCommand`, `core.fsmonitor`, filters, credential helpers and `url.*.insteadOf`. Treat an unexpected value as a security finding.

### Settings that change workflow behavior

| Key | Effect | Check before advising |
|---|---|---|
| `pull.ff` | Whether `pull` may fast-forward, must fast-forward or may merge | `git config --get pull.ff` |
| `pull.rebase` | Whether `pull` rebases instead of merging | `git config --get pull.rebase` |
| `merge.ff` | Default fast-forward behavior for merge | `git config --get merge.ff` |
| `merge.conflictStyle` | `merge`, `diff3` or `zdiff3` conflict markers | `git config --get merge.conflictStyle` |
| `rerere.enabled` | Reuse recorded conflict resolutions | `git config --get rerere.enabled` |
| `core.hooksPath` | Hooks directory, possibly outside `.git` | `git rev-parse --git-path hooks` |
| `core.sparseCheckout` | Sparse working tree | Per-worktree check |
| `commit.gpgsign`, `tag.gpgsign` | Automatic signing | Hand off to `git-security` |
| `push.default` | Which local branch a bare `push` sends | `git config --get push.default` |
| `protocol.file.allow` | Whether file-protocol submodules are allowed | Security-sensitive; do not loosen casually |

## Remotes

- `remote.<name>.url` is the fetch URL; `remote.<name>.pushurl` can differ. `git remote -v` shows both.
- `remote.<name>.fetch` is a refspec, usually `+refs/heads/*:refs/remotes/<name>/*`. The leading `+` permits non-fast-forward updates of the remote-tracking ref.
- `branch.<name>.remote` and `branch.<name>.merge` define upstream tracking. `git branch -vv` shows the result.
- `git remote show <name>` contacts the remote and reports its view; `git ls-remote <name>` lists refs without fetching objects. Both are network reads.
- `git fetch --prune` removes remote-tracking refs whose remote branch is gone. It does not delete local branches.
- `git remote prune <name> --dry-run` previews stale remote-tracking refs.

### Fetch and push refspecs

| Form | Meaning |
|---|---|
| `refs/heads/*:refs/remotes/origin/*` | Fetch all branches into remote-tracking refs |
| `+refs/heads/main:refs/remotes/origin/main` | Force-update that remote-tracking ref |
| `main:main` | Push local `main` to remote `main` |
| `local:remote` | Push a local ref to a differently named remote ref |
| `:remote` | Delete the remote ref (with `--delete` or an empty source) |
| `--tags` | Include tags in the transfer |
| `--follow-tags` | Push annotated tags reachable from the pushed commits |

A push can be rejected by non-fast-forward, branch protection or a server hook. That rejection is information; do not respond with `--force` until the remote state and ownership are known.

## Transport and credentials

| Transport | Properties | Risks |
|---|---|---|
| Local path | Filesystem access, hardlinks possible | Permissions, shared ownership, `safe.directory` |
| `file://` | Explicit local URL | Same as local plus URL parsing |
| SSH | Encrypted, key or agent authentication | Host-key trust, agent forwarding, `core.sshCommand` |
| HTTPS | Encrypted, password or token authentication | Credential helper storage, proxy interception, token scope |
| `git://` | Unauthenticated and unencrypted | No integrity or confidentiality; not for private or write access |
| Bundle/archive | Offline transfer or export | No live refs; verify the bundle's prerequisites |

- Credentials belong in a helper or short-lived token, never in a URL committed to a remote or pasted into logs. Report only the location and type of an exposure.
- `credential.helper` can be `store` (plaintext file), `cache` (memory with timeout), or an OS keychain/manager. Know which one is active before calling storage "secure".
- `url.<base>.insteadOf` and `pushInsteadOf` rewrite URLs. An unexpected rewrite can send a push to a different host; inspect before pushing.
- Proxy and TLS settings (`http.proxy`, `http.sslVerify`) affect verification. Disabling TLS verification is a security exception, not a troubleshooting default.
- For diagnosis, `GIT_TRACE=1`, `GIT_CURL_VERBOSE=1` and `GIT_SSH_COMMAND` can reveal the path taken. Redact secrets and tokens from any captured output.

## Safe inspection sequence

```bash
git remote -v
git config --list --show-origin --show-scope
git config --get-regexp '^(remote|branch|url|credential|http|core\.sshCommand|core\.hooksPath|protocol)\.'
git branch -vv
git config --get push.default
git config --get pull.ff
git config --get pull.rebase
git ls-remote --heads <remote>
```

`git ls-remote` and `git remote show` require network access; if unavailable, record the remote as unverified rather than guessing.

## Change rules

1. Read the effective value with origin and scope before changing anything.
2. Change the narrowest scope that owns the behavior. Do not edit system/global config for a repository-specific problem.
3. Keep credentials out of command lines, URLs, tracked files and shell history where the environment records it.
4. A URL rewrite, hook path or credential-helper change is a security-relevant change; require review and record the previous value.
5. After a change, re-read the effective value and test with a read-only command such as `git ls-remote` or `git fetch --dry-run`.
6. Never claim a remote fetch or push succeeded without its output.

## Failure signatures

| Signature | Likely class | First check |
|---|---|---|
| Authentication failed or 403 | Credential, token scope or helper | Active helper, token expiry, remote URL, SSO policy |
| Host key verification failed | SSH trust | `known_hosts`, host key algorithm, `core.sshCommand` |
| Repository not found over HTTPS but exists | URL rewrite, case, redirect or auth | `git remote -v`, `insteadOf`, credential identity |
| Push rejected non-fast-forward | Remote moved or wrong branch | Fetch, compare commits, confirm ownership |
| Push rejected by hook or policy | Server-side protection | Remote message, protected branch, signed-commit rule |
| TLS certificate error | Proxy, CA bundle or interception | `http.sslCAInfo`, proxy, corporate trust store |
| Setting ignored | Wrong scope or protected-only key | `--show-origin --show-scope` |
| Worktree config missing | Extension not enabled | `extensions.worktreeConfig` |

## Sources

- Git, `git-config(1)`, manual updated for 2.56.1 — scopes, protected configuration, `--show-origin`, `--show-scope`. https://git-scm.com/docs/git-config — accessed 2026-12-08.
- Git, `git-fetch(1)` and `git-push(1)` — refspecs, prune, force-with-lease, tags and atomic push. https://git-scm.com/docs/git-fetch and https://git-scm.com/docs/git-push — accessed 2026-12-08.
- Git, `git-remote(1)` — remote configuration and `show`/`prune`. https://git-scm.com/docs/git-remote — accessed 2026-12-08.
- Git, `gitcredentials(7)` — credential helpers and storage trade-offs. https://git-scm.com/docs/gitcredentials — accessed 2026-12-08.
- Git, `git-worktree(1)` — worktree configuration and `extensions.worktreeConfig`. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- Pro Git, 2nd edition, Ch. 4 "Git on the Server" and Ch. 6 "GitHub" — transport and credential context. https://git-scm.com/book/en/v2 — accessed 2026-12-08.
