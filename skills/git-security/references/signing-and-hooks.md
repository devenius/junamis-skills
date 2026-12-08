# Signing and hooks

## When to load this reference

Load when choosing or reviewing a commit/tag signing backend, when a signature verifies but the signer is unexpected, or when deciding whether a hook is real enforcement or developer feedback.

## Signing backends

| Backend | `gpg.format` | Tool | Identity binding | Notes |
|---|---|---|---|---|
| OpenPGP | `openpgp` (default) | `gpg` or compatible | Key UID and email, plus trust model | Mature; key discovery and trust can be confusing |
| SSH | `ssh` | `ssh-keygen` | Public key and principal in an allowed-signers file | Git 2.34+; convenient when SSH keys are already managed |
| X.509 | `x509` | `gpgsm` | Certificate chain and trust anchors | Fits PKI environments; more setup |

SSH signing uses the SSHSIG mechanism; confirm that the installed `ssh-keygen` supports signing, not only authentication. The Git 2.34 release notes introduced the feature; do not assume it exists on an older build. OpenSSH added the underlying signing mechanism in 8.0, but the Git and OpenSSH versions are separate dependencies.

Key custody matters more than the backend. Prefer a hardware token, OS agent or passphrase-protected key. An unencrypted private key on a shared filesystem is a finding even if every commit is signed.

## Configuration to inspect

| Key | Purpose | Caution |
|---|---|---|
| `user.name`, `user.email` | Commit identity fields | Not authentication; a forged author field is trivial without a signature |
| `user.signingkey` | Key used by `-S` and `-s` | Public key or key ID; never a private key in the repository |
| `gpg.format` | Selects `openpgp`, `ssh` or `x509` | Must match the key and verifier |
| `gpg.ssh.allowedSignersFile` | Trusted SSH principals and keys | Without it, SSH verification is untrusted and fails |
| `gpg.ssh.defaultKeyCommand` | Dynamic SSH key lookup | Runs a command; review it like code |
| `gpg.minTrustLevel` | Minimum OpenPGP trust for verification | Do not lower it to make a signature pass |
| `commit.gpgSign` | Sign every commit | Can sign many commits during rebase; agent must work |
| `tag.gpgSign` | Sign every tag | Lightweight tags still cannot carry a signature |

Read configuration with `git config --show-origin --get-regexp '^(user\.|gpg\.|commit\.gpgSign|tag\.gpgSign)'`. Origin matters: a repository-local setting can override the user's global intent.

## Signing objects

| Object | Command | Result |
|---|---|---|
| Commit | `git commit -S` | Signature in the commit object's `gpgsig` header |
| Merge commit | `git merge -S` | Signed merge commit; verify the result |
| Annotated tag | `git tag -s <name>` | Signature appended to the tag object |
| Tag with a specific key | `git tag -u <keyid> <name>` | Uses the named key; format depends on `gpg.format` |
| Cherry-pick | `git cherry-pick -S <commit>` | New commit, new signature |
| Revert | `git revert -S <commit>` | New commit, new signature |

A lightweight tag is a ref only and cannot be signed. If a release process creates lightweight tags, `git tag -v` has nothing to verify. Recreate the tag as annotated and signed only with the release owner's approval; moving a published tag is a separate decision.

Rebase, amend, cherry-pick and history filtering create new objects. A signature on the old object does not transfer. If the policy requires signed history, configure signing for the operation and verify the resulting range, not only the tip.

## Verifying

| Check | Command | What it proves |
|---|---|---|
| Commit signature | `git verify-commit <sha>` | The signature validates for that commit object |
| Tag signature | `git verify-tag <tag>` or `git tag -v <tag>` | The tag object is signed and the payload is intact |
| Signature display | `git log --show-signature -n <n>` | Human-readable verification for recent commits |
| Machine status | `git log --format='%H %G? %GS %GK'` | Status, signer name and key per commit |
| Tag target | `git rev-parse <tag>^{commit}` | The commit the tag ultimately names |
| Tag object | `git cat-file -p <tag>` | Annotated tag fields and signature block |

`%G?` status values:

| Value | Meaning |
|---|---|
| `G` | Good, valid signature |
| `B` | Bad signature |
| `U` | Good signature with unknown validity |
| `X` | Good signature that has expired |
| `Y` | Good signature made by an expired key |
| `R` | Good signature made by a revoked key |
| `E` | Signature cannot be checked, for example a missing key |
| `N` | No signature |

Do not collapse these into "verified". A `U`, `X`, `Y`, `R` or `E` result is not the same as `G`, and a `G` from an unexpected key is still a finding. Check `%GF` (fingerprint), `%GS` (signer) and the allowed-signers principal.

For SSH, verification fails unless the key is trusted through `gpg.ssh.allowedSignersFile`. The trust level is `fully` when the key is present and `undefined` otherwise. For OpenPGP, `gpg.minTrustLevel` sets the threshold; merge verification and other operations can have different defaults.

## Hooks: feedback versus enforcement

| Hook | Runs where | Can block? | Typical security use |
|---|---|---|---|
| `pre-commit` | Client, before commit | Yes, locally | Fast secret or lint check |
| `commit-msg` | Client, after message edit | Yes, locally | Trailer or message policy |
| `pre-push` | Client, before push | Yes, locally | Warn on protected branch or obvious secret |
| `pre-receive` | Server, before refs update | Yes, all refs atomically | Policy enforcement across the push |
| `update` | Server, per ref | Yes, that ref | Per-branch or per-tag rule |
| `post-receive` | Server, after update | No | Notification or audit record |
| `post-update` | Server, after update | No | Notification or housekeeping |

Client hooks are not cloned and are not policy. `git commit --no-verify` and `git push --no-verify` skip the applicable client hooks, and `core.hooksPath=/dev/null` disables the directory for a command. Treat a client-only secret check as a convenience that catches mistakes before they reach the server.

Server-side hooks are the enforcement point because the client cannot skip them. `pre-receive` receives one line per ref on standard input, `<old-oid> <new-oid> <ref-name>`. It can reject the entire push; `update` receives `<ref-name> <old-oid> <new-oid>` and can reject one ref. `post-receive` runs after the update and cannot reject it.

Hook review checklist:

- [ ] The file is executable, has a correct shebang, and is found via the intended `core.hooksPath`.
- [ ] The hook reads stdin or arguments without `eval`, word-splitting or unquoted expansion.
- [ ] Ref names and object IDs are treated as data, not commands.
- [ ] The hook fails closed on malformed input and has a bounded runtime.
- [ ] It does not fetch or execute code from the network or from the pushed tree.
- [ ] It prints names, paths and status, never secret values or credential-file contents.
- [ ] Its dependencies are pinned or limited to the base system, and its owner is recorded.
- [ ] A test in a scratch repository proves both the allow and deny paths.
- [ ] The team knows which checks are client-only and which are server-enforced.

Do not run an unreviewed hook just to inspect it; a hook is code. Read it first. `git hook run <name>` executes it, so use a scratch clone or a disposable worktree when testing.

## Signing and hook policy

A workable policy states:

1. Which objects must be signed: release tags, commits on protected branches, or all commits.
2. Which keys are trusted, by fingerprint or allowed-signers principal, and who maintains that list.
3. Where verification happens: locally, in CI, at the server, or at release promotion.
4. What happens on failure: reject, warn or require an approved exception.
5. How keys are rotated, revoked and re-issued, and how old signatures are treated.
6. Which hooks are advisory and which are server-enforced, with the bypass test recorded.

Signing without verification is documentation. A hook without a bypass test is an assumption.

## Sources

- Git project, `git-config` manual, current documentation: `gpg.format`, `user.signingkey`, `gpg.ssh.allowedSignersFile`, `gpg.ssh.defaultKeyCommand`, `gpg.minTrustLevel`, `commit.gpgSign`, `tag.gpgSign`. https://git-scm.com/docs/git-config — accessed 2026-12-08.
- Git project, `git-commit` manual, current documentation: `-S`, signed commits and identity fields. https://git-scm.com/docs/git-commit — accessed 2026-12-08.
- Git project, `git-tag` manual, current documentation: `-s`, `-u`, `-v`, annotated tags. https://git-scm.com/docs/git-tag — accessed 2026-12-08.
- Git project, `git-verify-commit` and `git-verify-tag` manuals, current documentation. https://git-scm.com/docs/git-verify-commit and https://git-scm.com/docs/git-verify-tag — accessed 2026-12-08.
- Git project, `git-log` manual, current documentation: `%G?`, `%GS`, `%GK`, `%GF` placeholders and status meanings. https://git-scm.com/docs/git-log — accessed 2026-12-08.
- Git project, `gitformat-signature` manual, current documentation: signature formats and embedding for tags, commits and mergetags. https://git-scm.com/docs/gitformat-signature — accessed 2026-12-08.
- Git project, `githooks` manual, current documentation: hook directory, `pre-receive`, `update`, `pre-push`, `post-receive`, stdin formats. https://git-scm.com/docs/githooks — accessed 2026-12-08.
- GitHub, "Highlights from Git 2.34", 2021-11-15: SSH signing introduced; `git commit -S`, `git merge -S`, `git tag -s`; allowed-signers verification. https://github.blog/open-source/git/highlights-from-git-2-34/ — accessed 2026-12-08.
