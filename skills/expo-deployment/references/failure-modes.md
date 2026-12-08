# Expo deployment failure modes

## When to load this reference

Load when a build fails for credential or configuration reasons, a submission is rejected, an update does not apply, or a rollout needs to be halted.

## Symptom-to-cause table

| Symptom | Likely cause | First check | Recovery |
|---|---|---|---|
| Local build works, EAS Build fails | Credential or environment difference on the worker | Build log, profile `env`, credential type | Fix the profile/credential; do not change native code blindly |
| iOS credential error | Distribution certificate or provisioning profile mismatch | EAS credentials for the bundle identifier | Let the owner repair or regenerate; never expose the secret |
| Android upload rejected | Wrong keystore or package identity | Upload key and `android.package` | Restore the correct keystore; do not create a new app identity casually |
| Store rejects duplicate build | Build number/version code reused or lowered | `versionCode`/`buildNumber`, `autoIncrement` | Increment monotonically and rebuild |
| Preview build points at production | Profile-to-host/channel mapping error | Public config, profile `env`, embedded channel | Fix mapping, rebuild and re-verify |
| Update does not reach users | Wrong channel or runtime version | Target binary channel and runtime | Publish to the correct branch/channel and compatible runtime |
| Update downloads but crashes | Native incompatibility | Native delta since the binary, runtime value | New binary; roll back the update if possible |
| Store review rejects privacy/permissions | Declarations do not match binary behavior | Permission list, data collection, store forms | Correct config and declarations; escalate legal questions |
| Rollout crashes rising | Defective release or insufficient testing | Crash-free cohort, new signatures | Halt, mitigate server-side, forward-fix |
| Rollback unavailable | Store binary or incompatible update | Available updates and runtime | Forward fix or server mitigation; communicate honestly |
| Secret in a log or file | Credential pasted or committed | Build log, `eas.json`, git history | Stop, remove, rotate, migrate to secrets, audit |

## Triage order

1. Identify whether the failure is build, credential, version, environment, store policy or update compatibility.
2. Read the first actionable error in the build/submission log, not the final summary.
3. Confirm the target profile, channel and identifiers before changing anything.
4. Verify versions are monotonic and the runtime matches the binary.
5. For store rejections, quote the guideline and fix the binary/config; do not argue policy in code.
6. If a credential may be exposed, treat it as an incident before continuing release work.
7. If evidence comes only from the owner, report it as owner-provided, not observed.

## Anti-patterns

- Creating a new app identity to bypass a lost keystore.
- Disabling version checks or reusing a build number.
- Publishing an OTA update to hide a native regression.
- Promoting an update that was only tested in a development client.
- Storing secrets in `eas.json` "temporarily".
- Claiming a store approval from a successful upload.
- Starting a rollout without a named person who can halt it.

## Sources

- Expo, *Configure Expo Build with eas.json* (modified 2026-11-02): profiles and environment. Accessed 2026-12-08.
- Expo, *Runtime versions and updates* (modified 2026-11-02): mismatch behavior. Accessed 2026-12-08.
- Expo, *Rollouts* (modified 2026-11-02): halt/revert mechanics. Accessed 2026-12-08.
- Expo, *Submit to app stores* (modified 2026-11-04): submission failures and store handoff. Accessed 2026-12-08.
- Google Play Console Help, *Release app updates with staged rollouts* (living document): halt and resume. Accessed 2026-12-08.
- Apple, *App Review Guidelines* (living document): review and metadata obligations. Accessed 2026-12-08.
