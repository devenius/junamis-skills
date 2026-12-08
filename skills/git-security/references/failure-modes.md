# Failure modes

## When to load this reference

Load when signature verification fails, a hook does not run or blocks the wrong thing, a credential is exposed, a secret cleanup is being planned, or a submodule or archive is not what the reviewer expected.

## Triage order

1. **What property failed?** Authenticity, integrity, authorization or confidentiality. The remediation differs.
2. **Which layer?** Object signature, tag object, client hook, server hook, credential helper, repository content or release artifact.
3. **What is the evidence?** Verification status, signer, fingerprint, tag target, hook exit status, helper configuration, path and commit. Never the secret value.
4. **Is anything live?** A valid token, an active key, a published release. Revoke or disable before cleaning.
5. **What is the smallest safe change?** Fix the verifier or policy before rotating keys; rotate before rewriting history; add a server check before trusting a client hook.
6. **What remains unverified?** Forks, caches, clones, release assets, CI logs and hosting policy are separate scopes.

## Failure table

| Failure | Symptom | Safe next step |
|---|---|---|
| Signature cannot be checked | `%G?` is `E`; verifier reports a missing key | Import or identify the expected public key; do not call it verified |
| Bad signature | `%G?` is `B` | Treat the object as tampered or corrupt; stop release; preserve evidence |
| Good but untrusted | `%G?` is `U` for OpenPGP, or SSH signer absent from the allowed-signers file | Establish trust explicitly; do not lower `gpg.minTrustLevel` to pass |
| Expired or revoked key | `%G?` is `X`, `Y` or `R` | Check whether the signature was made before expiry or revocation; re-sign with a current key if policy requires |
| Wrong signer | Signature is valid but the fingerprint or principal is unexpected | Reject; confirm the key owner; re-sign with the approved key after review |
| Tag is lightweight | `git tag -v` cannot verify; `git cat-file -p` shows no tag object | Recreate as an annotated signed tag with owner approval; do not silently move a published tag |
| Tag points at the wrong commit | Signature verifies but release content is not the reviewed commit | Inspect the tag object and target; re-tag the correct commit and re-sign |
| Signature lost after rewrite | Old commits signed; new commits show `N` | Re-sign the rewritten range; verify every commit that policy covers |
| Signing fails non-interactively | Commit or tag cannot obtain the passphrase or key | Use an agent or approved non-interactive custodian; do not disable signing to unblock CI |
| Hook does not run | File is not executable or the hooks path is elsewhere | Check mode, shebang and `core.hooksPath`; test in a scratch repository |
| Hook blocks everything | Non-zero exit on valid input | Read the hook; reproduce with a known-good case; add a bypass only with an owner and expiry |
| Client hook bypassed | `--no-verify` or a fresh clone skips the check | Move enforcement to a server-side hook or hosting rule; keep the client hook as feedback |
| Hook leaks a credential | Log or error contains a token or file content | Revoke and rotate first; fix the hook to print names and status only |
| Plaintext credential store | `credential.helper=store` or a credentials file exists | Move to a manager, erase the old entry, rotate every credential it held |
| Token in a remote URL | Remote config contains userinfo | Replace the URL, rotate the token, check logs and support bundles for copies |
| Credential prompt hangs | Automation waits for input | Set `credential.interactive=false` and `GIT_TERMINAL_PROMPT=0`; fail explicitly |
| Helper executes unexpected code | A wrapper or repository-supplied helper runs | Stop; inspect config origin and the helper; remove it; review what it could access |
| Rotation incomplete | Old credential still works or a consumer still uses it | Find every consumer, update, then confirm denial; do not clean history first |
| Secret removed from tip only | File gone from `HEAD`, present in history or tags | Revoke and rotate; then plan history, tag and cache cleanup |
| Rewrite without a mirror | Old SHAs gone; tags and clones diverge | Stop; restore from a mirror or backup; do not force-push again |
| Rewrite missed tags or LFS | Commit history clean but tag message or LFS object still has the secret | Inventory tags, notes, replace refs and LFS; handle each separately |
| `.gitignore` added after tracking | Secret still tracked and shipped | `git rm --cached`, commit, rotate; ignore is not removal |
| `export-ignore` hides a required file | Archive lacks a notice, license or policy | Review the attribute; include the file or record the approved omission |
| `-diff` hides a secret | Review shows "binary files differ" | Inspect the blob directly with a safe viewer; remove the attribute if it conceals review |
| Submodule URL changed | `.gitmodules` points at an unexpected host | Treat as a supply-chain change; review the commit, verify the remote, pin the commit |
| Custom submodule update command | Local config defines `!command` | Treat as local code execution; review, remove or isolate |
| Archive path traversal | Extraction writes outside the target or as root | Stop; list contents; extract unprivileged into an empty directory |
| Archive omits submodule content | Build fails or ships incomplete files | Fetch submodules at pinned commits; do not assume the archive is a clone |
| Verification tool absent | `gpg` or `ssh-keygen` is unavailable | Report `blocked`; do not claim a signature was verified |
| Hosting rejects the push | Protected ref or policy differs from local expectation | Stop; read the hosting policy; an administrator decides the exception |

## Stop conditions

Stop and report before any write when:

- A live credential is visible, or you cannot tell whether it is live.
- A private key, token or credential file would be printed, copied or tested.
- The proposed action is a history rewrite, force-push, tag move or deletion of a protected ref.
- A server-side hook change would affect every push, or a client hook would affect every developer.
- The only copy of the repository is the one about to be rewritten.
- The signer, verifier or trust anchor cannot be named.
- A submodule or archive would be executed or extracted as a privileged user.

## Safe cleanup sequence for an exposed secret

1. Stop using the value; do not test it.
2. Revoke at the issuer; record confirmation.
3. Rotate dependents and update consumers; confirm the old value is denied.
4. Assess scope and misuse with access logs and audit records.
5. Preserve non-secret evidence: paths, SHAs, tag names, scanner rule IDs.
6. Remove from the tip if appropriate; commit and review.
7. Mirror the repository, rehearse the rewrite in a separate clone, obtain approval.
8. Rewrite history and tags only as an approved project; re-sign what policy requires.
9. Coordinate the force-push and collaborator re-sync.
10. Handle forks, caches, LFS, CI logs and release assets separately.
11. Verify the secret is absent from the rewritten objects and the published artifacts.
12. Record residual copies that could not be removed.

## Reporting blocked work

```text
Status: blocked
Property: <authenticity | integrity | authorization | confidentiality>
Layer: <commit | tag | hook | credential | content | archive>
Evidence: <verification status, signer, fingerprint, tag target, path, SHA>
Live risk: <none known | active credential | published release | unknown>
What was not done: <rotation, rewrite, force-push, hook install>
Decision needed: <owner and exact question>
Not verified: <checks that could not run>
```

Do not describe a signature as verified when the verifier was missing, a hook as enforced when it is client-only, or a secret as removed when only the tip changed. Do not present a prepared command as executed.

## Sources

- Git project, `git-verify-commit`, `git-verify-tag`, `git-log`, `githooks`, `gitcredentials`, `git-credential-store`, `gitignore`, `gitattributes`, `gitmodules`, `git-archive` manuals, current documentation. https://git-scm.com/docs — accessed 2026-12-08.
- Git project, `git-filter-branch` manual, current documentation: rewrite hazards and the recommendation to use a dedicated filtering tool. https://git-scm.com/docs/git-filter-branch — accessed 2026-12-08.
- GitHub Docs, "About commit signature verification" and "About push protection", living: hosting verification and scanning boundaries. https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification and https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection — accessed 2026-12-08.
