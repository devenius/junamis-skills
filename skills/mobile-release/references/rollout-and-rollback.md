# Rollout and rollback

## When to load this reference

Load when planning a staged rollout, defining halt criteria, choosing OTA/update policy, or preparing a kill switch.

## 1. The irreversibility rule

Once users install a binary you cannot force them back to an older one. A "rollback" is really one of:

- **Halt the staged rollout** so it stops reaching new users. Users who already updated keep the new version.
- **Disable the feature with a server-side flag** (kill switch) so the bad code path stops running.
- **Mitigate server-side** (change an endpoint, config or response the old clients already handle).
- **Ship a forward fix** as a new version, which again waits on review and rollout.

Plan these before the rollout, not after an incident.

## 2. Staged rollout design

| Decision | What to define |
|---|---|
| Platform mechanics | Play staged rollout applies to updates (not first releases) and does not auto-increase; App Store phased release is a separate mechanism. Verify current behavior. |
| Percentages and steps | e.g. 1% -> 5% -> 20% -> 50% -> 100% with a dwell time at each step. |
| Dwell time | Long enough to see crashes/ANRs from the sample, not just upload success. |
| Halt criteria | Crash rate, ANR rate, launch-failure rate, support tickets, a key funnel drop. State numbers or a relative threshold to the previous release. |
| Authority | Who can halt, who can escalate, how fast. |
| Monitoring window | Hours and days after each step, including one full business cycle. |
| Feature flags | Which risky features are behind a flag that can be turned off independently. |

## 3. Signals to watch

- Crash-free sessions/users, compared to the previous release, not an absolute target alone.
- ANRs and startup failures.
- Support volume and sentiment, app-store reviews for the new version.
- Business funnels: login success, checkout, core action completion.
- Server error rates correlated with the new client version header.

A low crash rate on 1% can still hide a rare but severe data-loss bug; weigh severity, not only rate.

## 4. OTA / update policy

Over-the-air updates can fix JS/assets quickly, but:

- They cannot change native code, permissions, the SDK or the runtime version. An OTA update that assumes native code the installed binary lacks will crash.
- Store rules restrict downloading code that changes app features. Apple's guideline 2.5.2 is the usual reference; check the current text.
- Runtime version / fingerprint must match the binary. Promoting an update across incompatible binaries is a common outage.
- Rollout of an OTA update should be staged and haltable too.

Policy to write down: what may ship OTA, who approves, how it is verified, and how it is rolled back (usually by promoting a previous compatible update or fixing forward).

## 5. Kill switch

- Server-controlled flag checked by the client at the risky path.
- Default must be safe when the flag cannot be fetched (fail closed for destructive actions, fail open for non-critical UI).
- Owner and procedure to flip it, tested before you need it.
- Cached flags can delay the effect; know the cache TTL.

## 6. Reporting

State the rollout percentage as reported by the owner, the signals observed, and whether the halt criteria were met. Never claim a build is live, approved or rolled out to 100% unless the owner provided that evidence.
