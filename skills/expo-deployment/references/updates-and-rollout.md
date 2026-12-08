# Updates, rollout and rollback

## When to load this reference

Load when planning an OTA release, choosing a runtime-version policy, preparing a staged rollout, or deciding what rollback is actually possible.

## Compatibility model

A build has two layers: native code in the binary and a swappable update layer. The `runtimeVersion` is the contract between them. An update may change JavaScript, styles, images, copy and layout. It may not add a native module, change permissions, upgrade the SDK or change native dependencies.

| Change | Ship as |
|---|---|
| Copy, styling, layout, JavaScript bug fix | OTA update to a compatible binary |
| New native library, permission, SDK upgrade, native config | New build with a new runtime version |
| Server-side behavior | Server deploy, independent of the app binary |

## Runtime-version options

- Manual value: full control, full responsibility to increment on native change.
- Per-platform value: allows Android and iOS to diverge when their native surfaces differ.
- `appVersion` policy: derives from the user-facing version; documented as the recommended default in deployment guidance. Bumping the app version changes the runtime, so remember to do it.
- `fingerprint` policy: derives from native-relevant inputs; current guidance describes it as experimental and not yet widely recommended.

Verify what `eas update:configure` actually wrote; do not assume the policy.

## Release flow with channels

1. Build a staging binary and a production binary from the same commit when possible, so their runtime matches.
2. Publish to staging: `eas update --channel staging`.
3. Test the update on the actual staging binary: cold start, navigation, auth, deep links and the changed flow.
4. Promote the tested bundle with `eas update:republish --destination-channel production`, or publish from the same commit if the project does not republish.
5. Roll out gradually and watch crash-free sessions and support signals.
6. Halt, revert or forward-fix against pre-agreed thresholds.

## Per-update rollout mechanics

- `eas update --rollout-percentage=10` publishes to a percentage of users.
- `eas update:edit` changes the percentage.
- `eas update:revert-update-rollout` restores the control update.
- `eas update:roll-back-to-embedded` returns users to the embedded update.
- `eas update --force-end-active-rollout` ends an active rollout before publishing a replacement (EAS CLI 24.9.0+).
- Only one rollout may be active for a branch, platform and runtime version.
- Replacing a rollout keeps its update group; reverting deletes it.

## Rollback reality

| Lever | What it does | Limit |
|---|---|---|
| OTA rollback to previous update | Points compatible clients at an older update | Only if that update is compatible with the installed runtime |
| Roll back to embedded | Returns clients to the binary's embedded update | The embedded update may itself contain the bug |
| Halt store rollout | Stops new users receiving the staged version | Users who already updated stay on it |
| Store binary rollback | Generally not available for users | Plan a forward fix and review latency |
| Server flag or API mitigation | Disables the faulty path without a binary | Only works if the behavior is server-controlled |

Never promise a rollback that the runtime or store cannot perform.

## Halt criteria template

- Crash-free sessions below the project's agreed floor for the rollout cohort.
- A new crash signature attributable to the update.
- ANR, startup failure or auth failure above baseline.
- Support contacts reporting a blocking defect.
- Payment, privacy or data-integrity impact: halt immediately and escalate.

Name the person authorized to halt before the rollout starts. A criterion without an owner is not a control.

## Store-rule reminder

OTA updates must follow App Store and Google Play rules. Apple's guideline 2.5.2 restricts downloading code that changes app features; EAS Update guidance repeats the obligation to follow platform rules. When in doubt, ship a store build or escalate to the platform owner.

## Sources

- Expo, *Runtime versions and updates* (modified 2026-11-02): policies, mismatch consequences and gradual rollout. Accessed 2026-12-08.
- Expo, *Deploy updates* (modified 2026-11-02): channel flow, republish and production promotion. Accessed 2026-12-08.
- Expo, *Rollouts* (modified 2026-11-02): per-update and branch mechanics, revert and force-end. Accessed 2026-12-08.
- Expo, *Expo Update* (modified 2026-12-04): supported scenarios and platform-rule obligation. Accessed 2026-12-08.
- Google Play Console Help, *Release app updates with staged rollouts* (living document): halt, resume and percentage behavior. Accessed 2026-12-08.
- Apple, *App Review Guidelines*, guideline 2.5.2 (living document). Accessed 2026-12-08.
