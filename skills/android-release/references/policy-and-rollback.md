# Policy and rollback

## Declarations must match the build

Google Play asks about your app; inaccurate answers risk removal. The artifact
is the evidence.

| Declaration | Where the truth lives | Check |
|---|---|---|
| Data safety | What code and SDKs collect/share/store | Manifest permissions, SDK inventory, logs, analytics, backup rules |
| Permissions | Merged manifest + runtime requests | `aapt2 dump permissions` or `bundletool dump manifest` |
| Foreground-service types | `<service android:foregroundServiceType>` | Justify each type and the user-visible benefit |
| Target API level | `targetSdk` | Play requirement as of the date |
| Ads | Whether the app shows ads | SDK behavior and UI |
| Content rating | Actual content | Questionnaire, not aspiration |
| Families / financial / health | Real audience and data | Only if applicable |
| Account deletion | Whether accounts exist | Must provide a path if users can create accounts |

Fixes are behavioral or declarative, never cosmetic. If a permission is not
needed, remove it from code and manifest. If data is collected, disclose it.

## Target API level

As of 2026-12-08: new apps and updates must target API 36+ (extension available
to 2026-11-01); API 37 is required from 2027-08-31; existing apps need API 35+
to stay available to new users. These are policy dates that change; check the
live page before planning.

Raising `targetSdk` is a behavior migration (see `android-platform`), not just a
number. Plan the migration and test on the new level.

## Halting a rollout

Halting stops distribution to users who have not yet received the update. It
does not downgrade installs.

Decision inputs:

- crash-free users and ANRs by version;
- a specific fatal stack trace;
- a broken core flow (login, payments, sync);
- a privacy or security incident;
- backend incompatibility.

Halt first if the impact is unclear and growing; investigate second. Announce the
halt and the owner.

## Fix-forward

1. Reproduce on a release-like build.
2. Fix, add a regression test, increment `versionCode`.
3. Re-run the release verification.
4. Release to internal, then production with a smaller initial percentage.

Keep schema migrations backward-compatible so a code revert can still read data
written by the new version.

## Emergency rollback (server-side)

If the problem is configuration or backend behavior, you may be able to roll back
server-side without a store release. Prefer server-controlled flags for risky
features so this option exists. Do not use a kill switch to hide a defect that
still corrupts data.

## Incident report

Record: version and artifact hash, track and percentage, timeline, user impact,
detection source, mitigation, root cause, follow-up. Share what is verified and
what is still unknown.

## Never

- Never change declarations to get past review while leaving behavior unchanged.
- Never commit or paste production keys.
- Never claim a rollout, review or rollback succeeded without console evidence.
