# Play Console and rollout

## Tracks

| Track | Audience | Use |
|---|---|---|
| Internal testing | Up to 100 named testers | First smoke of a signed bundle, fast review |
| Closed testing | Named testers or email lists / Google Groups | Wider QA, staged cohorts, pre-production |
| Open testing | Public opt-in | Public beta, scale feedback |
| Production | Everyone | Real rollout with staged percentage |

AAB uploads apply to every track. Each upload needs a unique, higher
`versionCode`. Tracks do not let you reuse a code.

## Release flow

1. Build and inspect the AAB (see `signing-and-artifacts.md`).
2. Create a release on the internal track with release notes.
3. Review completes (or is managed-publishing held).
4. Install from Play on a real device and verify update-from-previous-version.
5. Promote the same artifact to closed/open as needed.
6. Promote to production with a staged rollout.
7. Monitor, then increase or halt.

## Staged rollout

- Start small (for example 5–20%) for a meaningful soak.
- Define a halt threshold in advance: crash-free rate, ANR rate, support tickets,
  a specific error in logs.
- Play may auto-resume or let you halt; know the current behavior in the console.
- Increasing percentage is not a new release; halting stops new installs but does
  not uninstall the new version from users who already have it.
- Full rollout is a decision with an owner, not an automatic timeout.

## Versioning and notes

- `versionCode` is unique per upload across tracks.
- `versionName` is what users and release notes refer to.
- Release notes are per-language and have length limits; write them for users.
- Keep a release record: version, commit, artifact hash, track, percentage, date,
  owner.

## Managed publishing

If enabled, a reviewed release waits until you publish it manually. This gives a
single go-live switch across tracks, but adds a step that can be forgotten. State
whether it is on.

## Review

- Review time varies; do not promise a launch date based on an assumed review.
- Rejections cite a policy; read the exact reason.
- First release of a brand-new app or account has more scrutiny (testing
  requirements for personal accounts, app content, declarations).
- Sensitive permissions, foreground-service types and financial/health content
  attract deeper review.

## Post-release monitoring

- Crash/ANR dashboards filtered to the new `versionCode`.
- Backend error rate and latency by app version.
- Support and store reviews for the first days.
- Device/API-level skew: a fix may be needed on one OEM or API level.

## Rollback reality

Google Play does not push a downgrade to users who already installed the new
version. A "rollback" usually means:

1. **Halt** the rollout (stops new installs).
2. **Fix forward** with a new, higher `versionCode`.
3. In limited cases, prepare a rollback release with an incrementing code that
   reverts behavior (it is still an update, not a downgrade).

Plan fix-forward as the default. Keep database migrations backward-compatible
for at least one release so a revert is possible.

## Checklist

- [ ] Correct track and artifact.
- [ ] Rollout percentage and halt threshold agreed.
- [ ] Managed publishing state known.
- [ ] Declarations complete.
- [ ] Monitoring and owner assigned.
- [ ] Mapping file available for crashes.
