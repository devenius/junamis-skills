# Release failure modes

## Build and bundle

| Symptom | Cause | Recovery |
|---|---|---|
| `tauri build` fails on Linux linking | Missing WebKitGTK/GTK/librsvg/OpenSSL dev packages | Install the Tauri 2 prerequisites for the distribution. |
| WebView2 missing on the build or target machine | Windows without the runtime | Install the Evergreen runtime; configure the installer's WebView2 mode. |
| Bundle is missing a resource or sidecar | Not declared in `bundle.resources` / `externalBin` | Declare it and verify the runtime path resolves in the installed app. |
| Wrong icon or app name | `bundle.icon` / `productName` / `mainBinaryName` mismatch | Fix the config and rebuild; clear stale bundle output. |
| Version is `0.0.0` | No `version` in config or Cargo package | Set one source of truth and rebuild. |
| Linux app fails on older distro | Built on a newer glibc | Build on the oldest supported baseline (for example Ubuntu 22.04). |
| Wrong architecture | Target triple mismatch | Pass `--target` and name the artifact; build a universal macOS binary if needed. |

## Signing

| Symptom | Cause | Recovery |
|---|---|---|
| `codesign` fails | Invalid/expired identity, or certificate not in the keychain | Check `security find-identity -v -p codesigning`; reinstall the certificate. |
| Gatekeeper says "damaged" | Unsigned or unnotarized download | Sign with Developer ID, notarize and staple; verify with `spctl`. |
| Notarization rejected | Missing hardened runtime, bad entitlement, or invalid bundle | Read the notary log; fix the bundle; resubmit. |
| SmartScreen warns | New certificate or unsigned | Sign consistently; reputation grows. Azure trusted signing is an alternative. |
| Windows sign fails on Linux/macOS | Default signer is Windows-only | Configure a custom `signCommand`. |
| Secret printed in logs | Debug output of the environment | Rotate the secret and redact the command. |

## Updater

| Symptom | Cause | Recovery |
|---|---|---|
| "signature verification failed" | Wrong private key, corrupted `.sig`, or manifest mismatch | Re-sign with the key matching `pubkey`; regenerate the manifest from the artifact. |
| No update offered | Version not greater, endpoint returns 204, or manifest invalid | Check the version comparison, the endpoint response and the whole manifest. |
| Update JSON rejected | One platform entry is incomplete | Validate every platform entry; Tauri checks all before the version. |
| App won't relaunch after update | Missing dependency, wrong architecture, or Windows installer limitation | Test the installed artifact; handle the Windows before-exit hook; keep the old version. |
| Downgrade ignored | Default comparator only accepts greater versions | Configure `version_comparator` deliberately. |
| Update works in dev, not in release | Different endpoint, key or capability | Reproduce with the real signed build and production endpoint. |

## Process

| Symptom | Cause | Recovery |
|---|---|---|
| Release published with broken artifacts | No install test | Withdraw the release, repoint the manifest, publish a fixed build. |
| Cannot roll back | Previous artifacts or key lost | Keep old artifacts and an offline key backup from the start. |
| CI green but users fail | Tested only on the dev machine | Add clean-VM install and upgrade tests per platform. |
| Unverified claim in release notes | No artifact or signature checked | Report exactly what was built, signed and tested; mark the rest unverified. |

Never publish by guessing. If a signing key, platform runner or clean VM is unavailable, report the blocker and the unverified part of the release.
