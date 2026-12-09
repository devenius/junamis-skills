# False positives and tuning

## Why bans hit the wrong client

| Cause | Evidence | Fix |
|---|---|---|
| Proxy appends `X-Forwarded-For` | Log shows a client-chosen leftmost value | Overwrite at the edge; trust only the proxy peer |
| NAT or CGNAT | Many users share one public IP | Shorter bans, proxy/app-level limits, or exempt the range with a reason |
| CDN egress | Ban hits the CDN, not the attacker | Enforce at the CDN or restore the real client header from a trusted CDN range |
| IPv6 privacy addresses | One user rotates addresses | Consider a prefix-level policy; do not allowlist a whole ISP |
| Monitoring/health check | Repeated failures from a known monitor | Allowlist the monitor or fix its credentials |
| Stale app credentials | A cron or integration retries a bad login | Fix the credential; do not just allowlist |
| Legitimate typos | A few failures then success | Raise `maxretry` slightly or shorten `findtime`; do not disable the jail |
| Over-broad scenario | Bans for normal behavior | Disable or tune that scenario/filter; report upstream if it is a bug |
| Wrong date parsing | Events grouped into the wrong minute | Fix timestamp/timezone handling |
| Test traffic | Scanner or CI probe | Isolate or allowlist test ranges deliberately |

## Triage method

1. **Pick one ban.** Read the decision and the triggering alert/log lines.
2. **Extract the claimed source IP.** Compare it with the proxy log, the application log and the actual connection.
3. **Decide which is wrong:** the address is spoofed/misread, the rule matched normal behavior, or the client really did fail authentication many times.
4. **Fix the root cause first.** Header trust, parser, credential or rule. Allowlisting is the last resort, not the first.
5. **Unban and verify.** Confirm the affected client recovers.
6. **Record the change** and re-check ban volume after it.

## Distinguishing tuning from silencing

Raising `maxretry` or `bantime` affects all clients of that jail. Disabling a noisy rule affects only that behavior. Prefer the narrowest change:

- Fix the log/address pipeline before touching thresholds.
- Disable or patch one noisy scenario/filter rather than raising every threshold.
- Add a temporary allowlist entry with an expiry and an owner rather than a permanent one.
- If many legitimate clients are banned, the rule is probably wrong; do not normalize a broken detector.

## Evidence to collect

- The decision: source IP, scenario/filter, duration, timestamp.
- The alert: matched lines, parsed fields, context.
- The raw log around the event, with secrets redacted.
- The client's real address, from the proxy or application.
- What changed before the bans started: a release, a proxy change, a new jail, a credential rotation.

## Metrics to watch

| Metric | Why |
|---|---|
| Decisions per hour by scenario | A spike means an attack, a broken parser or a new bad rule |
| Unique source IPs | Many IPs suggests a distributed scan; one IP many events suggests brute force |
| Bans of allowlisted or known ranges | A sign the allowlist or the address pipeline is wrong |
| Bouncer errors | Enforcement silently failing |
| Parse failures / unparsed lines | Detection blindness |
| Repeat bans of the same IP | Duration policy may be too short, or an attacker is persistent |
| Bans that are immediately unbanned | False positives |

## Review cadence

Re-read enabled scenarios, jails, thresholds and allowlists on a schedule and after every major upgrade or proxy change. Delete rules nobody can explain. Expire temporary exemptions. Keep the decision log long enough to answer "why was this IP banned last week".

## Reporting

When a false positive is suspected but not proven, say so: which client, which decision, what evidence is missing, and what access would settle it. Never claim a tuning change fixed the problem without observing the new behavior.
