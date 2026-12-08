---
name: git-security
description: "Harden and verify the security of a Git repository: commit and tag signing, signature verification, hooks as an enforcement boundary, credential helpers and storage, secret hygiene in history, .gitignore and .gitattributes limits, and submodule/archive trust. Use when configuring signed commits or releases, reviewing hooks or credentials, or responding to a committed secret. Excludes hosting branch-protection implementation and credential lifecycle."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: git
  category: developer-tooling
  kind: capability
---

# Git security

## Purpose and activation

Outcome: every security-relevant Git property is named, configured at the right layer and verified rather than assumed. Identity is signed and checked; hooks have a stated enforcement boundary; credentials are not stored in plaintext or embedded in URLs; secrets are handled by revocation before cleanup; ignore and attribute rules are treated as hygiene, not access control; submodule and archive content is trusted only after inspection.

Activate when:

- Commits or tags must be signed, or an existing signing and verification setup must be reviewed.
- A release tag or commit must be verified before publication.
- Hooks are proposed as a security control, or a pre-commit, pre-push or server-side hook needs review.
- Credential helpers, tokens in remote URLs, SSH keys or `git credential` storage are in scope.
- A secret is found in the working tree, index, history, tags or release assets.
- `.gitignore`, `.gitattributes`, `.gitmodules` or archive contents affect what is committed, reviewed or shipped.
- A submodule, vendored repository or source archive is about to be trusted.

This capability owns the Git-side control and the evidence that it works. It does not own platform branch protection, the full credential lifecycle or deployed artifact signing.

## When not to use

- **Implementing GitHub or GitLab branch protection, rulesets, required checks or required signatures.** Use the hosting documentation. `github-actions-security` covers workflow tokens, fork hazards and action trust, not repository policy configuration.
- **Rotating, storing, redacting or inventorying a credential as a lifecycle problem.** Use `security-secrets`; this skill covers the Git-specific detection and cleanup sequence.
- **Signing build artifacts, SBOMs, provenance or container images.** Use `security-supply-chain`; `github-actions-releases` covers release-environment and OIDC mechanics.
- **Designing CI stages, approvals or deployment.** Use `devops-ci-cd` and `devops-release`.
- **Choosing a branching model, commit message style or merge strategy.** Use `git-workflow`.
- **Recovering a lost commit or finishing an interrupted operation.** Use `git-recovery`.
- **Commanding an active compromise or abuse incident.** Use `reliability-incident-response`; this skill supplies Git evidence and containment steps.
- **Making legal, certification or key-custody claims.** Counsel or the compliance owner decides; implement the verified requirement.
- **Running the writes.** The user installs hooks, changes signing configuration, rotates keys, moves tags, rewrites history and force-pushes.

## Project discovery

Read-only first. Do not print private keys, tokens, credential-helper output or secret values.

| Area | Evidence to collect |
|---|---|
| Git version | `git --version`; SSH signing needs Git 2.34 or later, and `git hook run` is not present on very old builds. Confirm each feature with `git help <command>`. |
| Identity | `user.name`, `user.email`, and whether commits are authored with a personal or shared identity. Git does not authenticate these fields; a signature binds a key holder to the object, not the name. |
| Signing backend | `gpg.format` (`openpgp`, `ssh`, `x509`), `user.signingkey`, `gpg.ssh.allowedSignersFile`, `gpg.ssh.defaultKeyCommand`, `gpg.minTrustLevel`, `commit.gpgSign`, `tag.gpgSign`. Record key custody and expiry, not key material. |
| Verification today | `git log --show-signature -n 5`, `git verify-commit <sha>`, `git verify-tag <tag>`, `git tag -v <tag>`, and the `%G?` status. Distinguish "no signature" from "bad signature" and "untrusted key". |
| Tags | Annotated versus lightweight tags, who may create or move them, whether tags are signed, and whether a signed tag points at the expected commit. |
| Hooks | `core.hooksPath`, executable files in the hooks directory, server-side `pre-receive`/`update`/`post-receive`, and whether client hooks can be bypassed with `--no-verify`. |
| Credentials | `credential.helper` and per-URL helpers, `credential.useHttpPath`, `GIT_ASKPASS`, `GIT_TERMINAL_PROMPT`, SSH agent and key files, and whether a remote URL embeds a token. Do not print the URL if it may contain one. |
| Repository hygiene | `.gitignore`, `.git/info/exclude`, global excludes, `.gitattributes`, `.gitmodules`, `export-ignore`, `export-subst`, and any filter or merge driver. |
| History exposure | Sensitive paths and commits, not values: `git log --all --name-only`, `git grep -l`, release assets, forks, caches and CI logs. |
| Hosting | Platform and edition, repository visibility, secret scanning and push protection, signature verification support, and who administers protected refs. Defer policy details. |
| Acceptance | The exact signer, fingerprint, tag target, hook behavior, credential store or secret-cleanup proof that closes the task, and the owner who accepts residual risk. |

If the signing key, credential helper or hook source cannot be identified, stop and report the gap. A policy that cannot name the key and the verifier is not a control.

## Workflow

1. **Name the property before the control.** Separate four questions: who authored this object (authenticity), has it changed (integrity), may this identity push or tag (authorization), and does it contain a secret (confidentiality). Signing answers the first two, not authorization or confidentiality.
2. **Choose a signing backend and custody model.** OpenPGP, SSH (Git 2.34+) or X.509. Prefer a hardware token, OS agent or passphrase-protected key over an unencrypted key on disk. Map the key to the identity that reviewers expect; a signature from an unknown key is not a trust decision.
3. **Sign the right objects.** Commits with `git commit -S`, merges with `git merge -S`, annotated tags with `git tag -s`. Lightweight tags cannot carry a signature. Set `commit.gpgSign`/`tag.gpgSign` only after confirming the key and agent work non-interactively where automation needs them.
4. **Verify, do not just sign.** `git verify-commit` and `git verify-tag` validate the signature; for SSH, the signer must be in `gpg.ssh.allowedSignersFile` or verification fails as untrusted. Check the fingerprint and principal, the tag's target commit, and the `%G?` status. "Good signature" with an unexpected key is a finding.
5. **Place hooks at the correct boundary.** Client hooks (`pre-commit`, `commit-msg`, `pre-push`) are fast feedback: they are not cloned, can be skipped with `--no-verify`, and can be disabled with `core.hooksPath`. Server-side `pre-receive` and `update` are the enforcement point for pushes. Keep hooks small, reviewed, dependency-light and free of secret output.
6. **Replace weak credential storage.** Prefer an OS keychain or credential manager, short-lived tokens and per-host scope. `credential.helper=store` writes credentials unencrypted to `~/.git-credentials` or the XDG credentials file. Remove tokens embedded in remote URLs; scope helpers with `credential.<url>.helper` and use `credential.useHttpPath` where path separation matters.
7. **Prevent, detect, then respond to secrets.** Prevention: ignore rules for local files, hooks and platform push protection. Detection: search paths and commit metadata, not values. Response: stop, do not print the value, revoke and rotate, assess scope, preserve non-secret evidence, then remove from the tip and only last consider history rewriting.
8. **Treat ignore and attribute files as hygiene.** `.gitignore` affects only untracked files; it does not untrack a committed secret. `.gitattributes` can omit files from archives, expand placeholders, hide content from diffs or select external filter/merge drivers. Review these files as code because they change what reviewers and releases see.
9. **Bound submodule and archive trust.** `.gitmodules` is versioned and controlled by the repository; its URLs and update modes are input, not policy. Pin submodule commits, review URL changes and protocol restrictions. `git archive` contains the selected tree, not submodule content, and extraction can carry symlinks, modes and paths that need an unprivileged target.
10. **Report and hand off.** State the signer and fingerprint, the verification command and result, the hook boundary and bypass test, the credential storage decision, secret status, and every write the user must perform. Never claim a signature, hook, rotation or rewrite ran.

### Control placement

| Control | Correct layer | What it cannot do |
|---|---|---|
| Commit signature | Object metadata | Prove review, authorization or safe content |
| Signed tag | Annotated tag object | Prevent a force-moved tag; that needs server policy |
| `pre-commit`/`pre-push` hook | Developer machine | Enforce policy; `--no-verify` bypasses it |
| `pre-receive`/`update` hook | Server-side receive path | Replace platform review or protected-ref policy |
| `.gitignore` | Untracked-file hygiene | Remove or protect a tracked file |
| `export-ignore` | Archive content | Redact history or the repository |
| Credential helper | Local credential storage | Authorize the token or limit its server-side scope |
| Secret scanning | Detection | Revoke, rotate or prove the value is gone everywhere |

## Security, correctness and operations

- **Signing is not review.** A valid signature proves possession of a key over a payload. It does not prove the change was reviewed, that the author is trustworthy or that the content is safe.
- **Trust is separate from validity.** OpenPGP trust levels and SSH allowed-signers entries decide whether a valid signature is trusted. `gpg.minTrustLevel` changes the threshold; do not lower it to make verification pass. An expired, revoked or missing key is a different status from a bad signature.
- **Tag identity is target identity.** Verify the tag object and the commit it points at. A signed tag on the wrong commit, or a lightweight tag that cannot be signed, is not a verified release. Moving a tag after signing invalidates the assurance.
- **Rewrites drop signatures.** Rebase, amend, cherry-pick and history filtering create new objects with no signature unless the operation re-signs them. Verify after any rewrite; do not assume the old signature follows the change.
- **Hooks are privileged code.** They run with the invoking user's or server's privileges, receive ref names and object IDs as arguments or on standard input, and can break every push or commit if wrong. Parse input without `eval`, quote every value, fail closed on unexpected input, and never echo a secret or the contents of a credential file.
- **Client hooks are advisory.** `--no-verify` skips `pre-commit`, `commit-msg` and `pre-push`; `core.hooksPath=/dev/null` disables the directory. Use them for fast feedback and keep server-side enforcement for policy.
- **Credential helpers execute commands.** A helper name is resolved and run by the shell. Treat a helper configured by an untrusted repository, a copied config or a wrapper script as code execution. Prefer a reviewed absolute path or the platform manager. `git credential fill` prints a password to standard output; do not run it in a shared terminal or paste its output.
- **Plaintext storage is a finding.** `git-credential-store` writes unencrypted URLs with credentials, protected only by filesystem permissions; `git-credential-cache` holds them in memory for a timeout. Neither is a secret manager. Remove embedded URL credentials and rotate anything exposed.
- **History cleanup is last.** Deleting a file and committing removes it from the tip, not from history, tags, forks, caches, clones, CI logs or release assets. Revocation and rotation come first; history rewriting changes every affected SHA, invalidates signatures and requires a mirror, coordinated force-push and explicit approval.
- **Ignore rules are not a boundary.** A tracked file stays tracked; `git add -f` overrides ignore; a global ignore can hide a file from one developer but not from the repository. Use `git check-ignore -v` to explain a decision.
- **Attributes can change review and release content.** `export-ignore` removes paths from `git archive` (including security or license files if misused); `export-subst` expands commit placeholders; a `filter` or `merge` driver runs an external command configured outside the repository; `-diff` hides content from textual review. Review attribute changes with the same care as code.
- **Archives are not repositories.** `git archive` contains the tree at the selected commit, respects `export-ignore`, does not include submodule content, and can preserve executable bits and symlinks. Extract unprivileged into an empty directory; do not trust ownership, paths or modes from an untrusted archive.
- **Scans have a cost and a blind spot.** Full-history signature or secret scans are expensive; scope them to the release range or changed paths first, and record what was not scanned. A scan that only covers the current branch does not cover tags, other refs, forks or caches.
- **Version-dependent.** SSH signing is Git 2.34+ and depends on `ssh-keygen` support; `git hook run` is not on very old builds; signature status and allowed-signers behavior differ by backend. Verify the installed Git, `gpg` or `ssh-keygen` before prescribing a command.

## Failure modes and recovery

| Failure | Symptom | Safe next step |
|---|---|---|
| Unsigned commits accepted | Verification is optional or never run | Add a verification step; enforce required signatures at the hosting layer if policy requires it |
| "Good signature", wrong signer | Signature validates but the key or email is not the expected identity | Compare fingerprint and principal; treat as untrusted; rotate or re-sign with the approved key |
| Signed tag on wrong commit | Tag verifies but release content is not the reviewed commit | Inspect `git cat-file -p <tag>`; re-tag the correct commit and re-sign after approval |
| Lightweight release tag | `git tag -v` cannot verify a signature | Recreate as an annotated signed tag; do not silently move an existing tag |
| Signature lost after rebase | Old commit was signed, new commit is not | Re-sign the rewritten commits; verify the range, not only the tip |
| Hook not running | File is not executable or `core.hooksPath` points elsewhere | Check mode, path and `git config --get core.hooksPath`; test in a scratch repository |
| Client hook treated as enforcement | `--no-verify` or a different clone bypasses it | Move the policy to a server-side `pre-receive`/`update` hook or hosting rule |
| Hook leaks a secret | Hook prints environment, config or file content | Stop, rotate the exposed value, fix the hook to print names and status only |
| Plaintext credential store | `credential.helper=store` or `~/.git-credentials` exists | Move to a manager, remove the file, rotate every credential it held, check file permissions |
| Token in remote URL | `remote.<name>.url` contains userinfo | Replace with a helper or scoped token, rotate the old token, avoid printing the URL |
| Secret deleted from tip only | File gone from `HEAD` but present in history, tags or forks | Revoke and rotate first; then plan cleanup with a mirror and approval |
| History rewrite without backup | All SHAs changed; old tags and clones diverge | Stop; restore from mirror or backup; do not force-push again until the target is verified |
| `.gitignore` added after commit | Secret remains tracked and still ships | `git rm --cached` plus commit removes it from the tip only; rotate and plan history cleanup |
| `export-ignore` hides a security file | Archive lacks a license, notice or policy file | Review the attribute; include required files or document the omission |
| Submodule URL changed | `.gitmodules` points at an unexpected host | Treat as a supply-chain change; review the commit, verify the remote, pin the commit |
| Archive extracted as root | Files owned by another user or written outside the target | Stop; extract unprivileged into an empty directory; inspect the file list first |
| Verification tool missing | `gpg` or `ssh-keygen` absent; verification cannot run | Report `blocked`; do not describe the signature as verified |

For a live secret: do not repeat the value, do not test it against a service, and do not paste it into a ticket or scanner. Revocation is the first action; repository cleanup is later.

## Verification and completion criteria

- **Signature:** `git verify-commit <sha>` and `git verify-tag <tag>` succeed for the expected signer and fingerprint; `git log --format='%H %G?'` shows the expected status across the signed range. A bad or untrusted signature fails.
- **Tag target:** `git rev-parse <tag>^{commit}` matches the reviewed commit, and `git cat-file -p <tag>` shows an annotated tag object.
- **Hook boundary:** `git config --get core.hooksPath` and the hook file mode are recorded; the hook is tested in a scratch repository; a `--no-verify` or `core.hooksPath=/dev/null` run demonstrates what the client hook does not enforce.
- **Credentials:** the configured helper is the intended manager, not `store`; no remote URL contains userinfo; `GIT_TERMINAL_PROMPT=0` fails closed in automation; a rotated credential is denied after retirement.
- **Secrets:** the working tree, index and relevant history paths are checked with masked output; revocation and rotation are confirmed; forks, caches, tags and release assets are listed as residual copies.
- **Ignore and attributes:** `git check-ignore -v <path>` explains each ignore decision; `git ls-files <path>` confirms whether a file is tracked; `git check-attr -a -- <path>` and an archive file list show what a release actually contains.
- **Submodules and archives:** `.gitmodules` URLs and recorded commits are reviewed; `git submodule status` is recorded; archive contents are listed before extraction.
- **Report:** inspected evidence, prepared configuration or hooks, commands the user ran, checks not run, and residual risk are separated.

Complete when the signer and verifier are named and tested, hooks have an explicit enforcement boundary, credentials are out of plaintext and URLs, any exposed secret is revoked and rotated before cleanup, ignore and attribute behavior is verified against the index and an archive, and no write is claimed as executed.

## Related first-party skills

- `git` — object model, refs, configuration and transport; use when the question is how Git represents identity or configuration.
- `git-workflow` — commit hygiene, reviewable history and hooks as workflow gates; use for process design rather than security enforcement.
- `git-recovery` — lost objects and interrupted operations; use when a security change depends on restoring a ref.
- `git-worktrees` — branch occupancy and shared refs; use when signing or hook setup differs across worktrees.
- `security-secrets` — credential inventory, storage, rotation, revocation and redaction; the owner of secret lifecycle.
- `security-supply-chain` — dependency, build, SBOM and artifact trust; use for release provenance beyond Git objects.
- `security` and `security-auditing` — risk framing and evidence-backed review of existing controls.
- `github-actions-security` — workflow token permissions, fork hazards, action pinning and secret boundaries.
- `github-actions-releases` — environment approvals, OIDC and immutable release mechanics.
- `devops-ci-cd` and `devops-release` — pipeline stages and version/release policy that consume the signed objects.
- `software-engineering` — approval classes for destructive operations; `reliability-incident-response` when a secret is actively abused.

## External recommendations

None. Signing backends, credential managers and hosting verification are version-, platform- and plan-specific, and no external skill can supply the key custody or authorization this work needs. No third-party signing, secret-scanning or credential skill is bundled. The first-party fallback is this skill, its references and the official Git documentation plus the detected hosting provider's documentation. Treat any third-party hook, scanner action or credential helper as an unpinned dependency: read it, pin it and record its owner before it runs with repository or production authority.

## Sources

- Git project, `git-config` manual, current documentation: `gpg.format`, `user.signingkey`, `gpg.ssh.allowedSignersFile`, `gpg.ssh.defaultKeyCommand`, `gpg.minTrustLevel`, `commit.gpgSign`, `tag.gpgSign`, `credential.helper`, `core.hooksPath`. https://git-scm.com/docs/git-config — accessed 2026-12-08.
- Git project, `git-commit` manual, current documentation: `-S`, `commit.gpgSign`, and the statement that author/committer names do not authenticate. https://git-scm.com/docs/git-commit — accessed 2026-12-08.
- Git project, `git-tag` manual, current documentation: `-s`, `-u`, `-v`, annotated tags and `tag.gpgSign`. https://git-scm.com/docs/git-tag — accessed 2026-12-08.
- Git project, `git-verify-commit` and `git-verify-tag` manuals, current documentation: signature validation. https://git-scm.com/docs/git-verify-commit and https://git-scm.com/docs/git-verify-tag — accessed 2026-12-08.
- Git project, `gitformat-signature` manual, current documentation: tag, commit and mergetag signature formats for OpenPGP, SSH and X.509. https://git-scm.com/docs/gitformat-signature — accessed 2026-12-08.
- Git project, `githooks` manual, current documentation: hook directory, `pre-receive`, `update`, `pre-push`, and push-time stdin formats. https://git-scm.com/docs/githooks — accessed 2026-12-08.
- Git project, `gitcredentials` and `git-credential-store` manuals, current documentation: helper protocol, URL contexts, plaintext storage and file locations. https://git-scm.com/docs/gitcredentials and https://git-scm.com/docs/git-credential-store — accessed 2026-12-08.
- Git project, `gitignore` and `gitattributes` manuals, current documentation: untracked-only scope, precedence, `export-ignore`, `export-subst`, drivers. https://git-scm.com/docs/gitignore and https://git-scm.com/docs/gitattributes — accessed 2026-12-08.
- Git project, `gitmodules` and `git-archive` manuals, current documentation: submodule URLs and update modes, archive contents and attributes. https://git-scm.com/docs/gitmodules and https://git-scm.com/docs/git-archive — accessed 2026-12-08.
- Git project, `git-filter-branch` manual, current documentation: rewrite hazards and the recommendation to use a dedicated filtering tool. https://git-scm.com/docs/git-filter-branch — accessed 2026-12-08.
- GitHub, "Highlights from Git 2.34", 2021-11-15: SSH signing, `user.signingKey`, `gpg.format=ssh`, and `git commit -S`/`git merge -S`/`git tag -s`. https://github.blog/open-source/git/highlights-from-git-2-34/ — accessed 2026-12-08.
- GitHub Docs, "About commit signature verification", living: hosting-side verification and signature display; platform policy details are deferred to this documentation. https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification — accessed 2026-12-08.
- GitHub Docs, "About push protection", living: secret scanning and push protection availability; platform behavior is edition-dependent. https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection — accessed 2026-12-08.

Version anchor: Git 2.56.1 (2026-10-26) is the version anchor for this skill. The authoring environment ran `git --version` and reported 2.47.3; no signing, hook, credential or history rewrite was executed. SSH signing requires Git 2.34 or later and an `ssh-keygen` that supports signing.

## Reference map

| File | Load when |
|---|---|
| [Signing and hooks](references/signing-and-hooks.md) | You are choosing a signing backend, verifying commits or tags, or deciding whether a hook is enforcement or feedback. |
| [Credentials and secrets](references/credentials-and-secrets.md) | You are reviewing credential helpers, a token in a URL, or a secret in the working tree, history or release assets. |
| [Ignore, attributes and submodules](references/ignore-attributes-submodules.md) | You are reviewing `.gitignore`, `.gitattributes`, `.gitmodules`, archive contents or release tarball trust. |
| [Failure modes](references/failure-modes.md) | Verification fails, a hook is bypassed, a credential leaks, or a cleanup is about to become destructive. |
| [Sources](references/sources.md) | You need the dated register, version boundaries or source-selection guidance. |
