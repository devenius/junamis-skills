# Distribution failure modes

## When to load this reference

Load when an install, upgrade, signature check, channel publish, or uninstall fails, or when a release is being planned and the failure path must be designed first.

## Symptom table

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| "cannot execute binary file" | Wrong architecture or libc | Publish the correct target; declare `os`/`cpu`/`libc`; test on a clean host. |
| macOS refuses to open the app | Unsigned, unnotarized, or quarantined | Sign, notarize, staple, verify on a clean machine; document the expected prompt. |
| Windows SmartScreen blocks install | Unknown publisher or missing timestamp | Sign with a trusted certificate and timestamp; publish the publisher name. |
| Checksum verification fails | Corrupt mirror, partial download, or tampered artifact | Stop, report the mirror and expected hash, retry from canonical source; never skip. |
| Version differs by channel | Channels rebuilt separately | Promote one artifact; compare hashes after release. |
| Update downloads but does not start | Missing runtime, wrong permissions, or partial replace | Verify before replace, preserve previous, test startup and roll back. |
| Update downgrades silently | Channel or pin ignored | Honor pins; require explicit channel selection; test. |
| Config migration loses profiles | In-place rewrite or no backup | Restore backup, write temp and rename, add recovery and a kill test. |
| Old version cannot read new config | No downgrade policy | Restore backup or refuse with instructions; document schema range. |
| Uninstall deleted user data | Broad recursive delete | Stop, preserve evidence, restore from backup, narrow the path list, require purge. |
| Completion stops working after upgrade | Stale generated script or moved path | Regenerate on install or expose a completion command. |
| npm global command not found | `bin` missing, shebang absent, or prefix not on `PATH` | Fix the manifest, test a clean global install, document `PATH`. |
| Homebrew test passes but command fails | Test only checked `--version` | Add a real invocation to the test block. |
| Key or certificate expired | No rotation or timestamp | Re-sign supported artifacts, publish advisory, verify old releases. |

## Triage order

1. Identify the channel and exact artifact hash.
2. Confirm the host OS, architecture, libc, and runtime.
3. Verify the checksum and signature before debugging the program.
4. Reproduce in a clean container or VM.
5. Check install paths, permissions, and `PATH`.
6. Only then inspect the binary or package contents.

Do not "fix" a verification failure by disabling verification.

## Release-stop conditions

Stop the release and report if:

- a stable artifact is unsigned or the signature cannot be verified;
- the artifact hash differs from the one tested;
- a channel serves a different version than the manifest;
- config migration has no backup or recovery path;
- uninstall removes data outside the tool's documented directories;
- the signing key or certificate is compromised or expired;
- the target matrix includes a platform that was never built.

A yanked release needs an advisory, a replacement artifact, and a user action. Deleting the artifact alone leaves users without a recovery path.

## Post-incident record

Record the affected versions, channels, hashes, platforms, user impact, detection time, rollback or replacement, and the verification the user should perform. Preserve logs and artifacts under the project's retention policy; do not publish secrets or personal data.

## Sources

- Sigstore, *Signing Blobs* — verification and bundle handling; accessed 2026-12-08: https://docs.sigstore.dev/cosign/signing/signing_with_blobs/
- Node.js v26.14.0, *Single executable applications* — signing, platform and native-addon limits; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/single-executable-applications.html
- npm CLI v11.21.3, *package.json* — `bin` and platform metadata; accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json
- Homebrew, *Formula Cookbook* — formula tests and audit; accessed 2026-12-08: https://docs.brew.sh/Formula-Cookbook
