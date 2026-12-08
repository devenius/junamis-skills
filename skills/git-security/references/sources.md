# Sources

## When to load this reference

Load when you need the exact manual, version boundary or retrieval date behind a Git security statement, or when a claim depends on a signing backend, hook behavior or hosting feature that may not exist on the detected system.

## Register

| Source | What it supports | Version or date note |
|---|---|---|
| `git-config` manual | `gpg.format`, `user.signingkey`, allowed signers, trust level, `commit.gpgSign`, `tag.gpgSign`, credential settings, `core.hooksPath` | Current manual; SSH signing requires Git 2.34+ |
| `git-commit` manual | `-S`, signing behavior, identity fields are not authentication | Current manual |
| `git-tag` manual | `-s`, `-u`, `-v`, annotated versus lightweight tags | Current manual |
| `git-verify-commit` / `git-verify-tag` manuals | Signature validation commands | Current manual |
| `gitformat-signature` manual | OpenPGP, SSH and X.509 signature formats and embedding | Current manual |
| `git-log` manual | `%G?` status values, `%GS`, `%GK`, `%GF`, `%GT` | Current manual |
| `githooks` manual | Hook directory, executable bit, `pre-receive`, `update`, `pre-push`, stdin formats | Current manual |
| `gitcredentials` manual | Credential contexts, helper protocol, `credential.<url>` matching | Current manual |
| `git-credential-store` manual | Plaintext storage, default file locations, filesystem-permission-only protection | Current manual |
| `git-credential-cache` manual | In-memory cache and timeout | Current manual |
| `git-credential` manual | `fill`, `approve`, `reject` and the attribute format | Current manual |
| `gitignore` manual | Untracked-only scope, precedence, parent-directory exclusion, `git rm --cached` | Current manual |
| `gitattributes` manual | Attribute states, `export-ignore`, `export-subst`, filter/merge/diff drivers | Current manual |
| `gitmodules` manual | Submodule `path`, `url`, `update`, `branch`, and the `!command` restriction | Current manual |
| `git-submodule` manual | `init`, `update`, custom commands, `--remote` | Current manual |
| `git-archive` manual | Tree snapshot, `--prefix` normalization warning, `--worktree-attributes` | Current manual |
| `git-filter-branch` manual | Rewrite hazards; dedicated filtering tool recommended | Current manual |
| GitHub, "Highlights from Git 2.34" | SSH signing introduced; `git commit -S`, `git merge -S`, `git tag -s`; allowed-signers verification | Published 2021-11-15 |
| GitHub Docs, commit signature verification | Hosting-side verification and display; platform policy is deferred there | Living page |
| GitHub Docs, push protection | Provider-side secret scanning and push protection; edition-dependent | Living page |

## Version boundaries

- **Git 2.56.1** (2026-10-26) is the reference anchor, not an assumption about the user's machine.
- **SSH signing** was introduced in Git 2.34 and depends on an `ssh-keygen` that supports signing. Confirm both versions. OpenPGP remains the default `gpg.format`.
- **SSH trust** is established through `gpg.ssh.allowedSignersFile`; an SSH signature whose key is absent is untrusted and `git verify-commit`/`verify-tag` fails. OpenPGP trust uses `gpg.minTrustLevel` and the local keyring.
- **X.509** uses `gpgsm` and a certificate chain; do not describe it with OpenPGP trust terms.
- **`git hook run`** is unavailable on very old builds. Server-side hook behavior is a Git receive-pack feature and is not tied to a hosting brand, but the hosting platform may add its own policy layer.
- **`git-credential-store`** is plaintext on every version; do not present filesystem permissions as encryption.
- **`git archive`** respects `export-ignore` and does not recurse into submodule working trees. A hosting-generated source archive is not guaranteed to be identical; verify the provider's artifact.
- **History rewriting** changes object IDs; no signature, tag or open pull request survives unchanged. Verify the rewritten result rather than assuming equivalence.

## Source selection

Use the Git project's manuals for Git behavior. Use the hosting provider's documentation only for hosting-specific verification, protected refs, secret scanning and release policy. Use `git --version`, `git help <command>`, `gpg --version` and `ssh-keygen` support checks on the affected machine before prescribing a command. Do not cite a blog, forum answer or AI summary as the authority for key custody or a destructive rewrite.

The authoring environment ran `git --version` (2.47.3) and read the manuals and hosting pages listed below on 2026-12-08. No signature, hook, credential change or history rewrite was executed.

## Sources

- Git project documentation index: https://git-scm.com/docs — accessed 2026-12-08.
- `git-config`: https://git-scm.com/docs/git-config — accessed 2026-12-08.
- `git-commit`: https://git-scm.com/docs/git-commit — accessed 2026-12-08.
- `git-tag`: https://git-scm.com/docs/git-tag — accessed 2026-12-08.
- `git-verify-commit`: https://git-scm.com/docs/git-verify-commit — accessed 2026-12-08.
- `git-verify-tag`: https://git-scm.com/docs/git-verify-tag — accessed 2026-12-08.
- `gitformat-signature`: https://git-scm.com/docs/gitformat-signature — accessed 2026-12-08.
- `git-log`: https://git-scm.com/docs/git-log — accessed 2026-12-08.
- `githooks`: https://git-scm.com/docs/githooks — accessed 2026-12-08.
- `gitcredentials`: https://git-scm.com/docs/gitcredentials — accessed 2026-12-08.
- `git-credential-store`: https://git-scm.com/docs/git-credential-store — accessed 2026-12-08.
- `git-credential-cache`: https://git-scm.com/docs/git-credential-cache — accessed 2026-12-08.
- `git-credential`: https://git-scm.com/docs/git-credential — accessed 2026-12-08.
- `gitignore`: https://git-scm.com/docs/gitignore — accessed 2026-12-08.
- `gitattributes`: https://git-scm.com/docs/gitattributes — accessed 2026-12-08.
- `gitmodules`: https://git-scm.com/docs/gitmodules — accessed 2026-12-08.
- `git-submodule`: https://git-scm.com/docs/git-submodule — accessed 2026-12-08.
- `git-archive`: https://git-scm.com/docs/git-archive — accessed 2026-12-08.
- `git-filter-branch`: https://git-scm.com/docs/git-filter-branch — accessed 2026-12-08.
- GitHub, "Highlights from Git 2.34", 2021-11-15: https://github.blog/open-source/git/highlights-from-git-2-34/ — accessed 2026-12-08.
- GitHub Docs, "About commit signature verification": https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification — accessed 2026-12-08.
- GitHub Docs, "About push protection": https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection — accessed 2026-12-08.
