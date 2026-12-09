# Uptime Kuma: monitors, notifications and status pages

Checked 2026-12-09 against Uptime Kuma 2.5.13 and the project wiki. Behaviour below is documented, not observed on a running instance.

## Monitors

A monitor is a scheduled check plus a retention policy for its heartbeats. Design each one from the question it answers.

| Question | Monitor type | Notes |
|---|---|---|
| Is the web endpoint serving a healthy page? | HTTP(s) | Assert status and, where possible, a keyword or JSON field; a 200 error page is still a failure |
| Is the port accepting connections? | TCP | Cheapest liveness check; says nothing about application health |
| Does the name resolve? | DNS | Separate from HTTP so DNS failure is distinguishable |
| Is the host reachable? | Ping | Network reachability only; often blocked by firewalls |
| Did the nightly job run? | Push | The job calls a unique URL; alert on a missing heartbeat, not only on failure |
| Does the API return the expected value? | HTTP JSON query | Assert a field that changes on failure |
| Is the container running? | Docker | Requires Docker socket access; treat as host-root and avoid by default |

Set interval, retries and timeout as a set:

- Timeout shorter than the interval, or requests overlap.
- Retries must span the expected transient failure, not a real outage.
- A monitor that fires faster than a human can respond trains people to ignore it.
- Group related monitors behind a parent where the UI supports it, so one dependency failure does not produce twenty pages.

## Notification channels

Uptime Kuma ships many native providers and integrates with Apprise for the rest (`https://github.com/louislam/uptime-kuma/wiki/Notification-Methods`). Rules that matter more than the provider list:

1. One channel per recipient or team, named after the owner, not the transport.
2. Test every channel and record the time and result.
3. Do not route an alert only to the system that is being monitored.
4. Webhook URLs and bot tokens are credentials: keep them out of screenshots, tickets and status pages, and rotate them when someone leaves.
5. Use a maintenance window instead of muting a channel; muting hides unrelated failures too.
6. A notification provider outage is itself a blind spot; keep a second path for critical services.

## Status pages

- A status page is intended for public users (`https://github.com/louislam/uptime-kuma/wiki/Status-Page`).
- Results are cached for five minutes and the page refreshes every five minutes; it is not a live dashboard.
- `default` is a reserved slug: `/status` resolves to `/status/default`.
- Multiple pages exist since v1.13.0 and per-domain pages since v1.14.0.
- A domain-based page needs the proxy to forward `Host` or `X-Forwarded-Host`, plus a DNS record.
- Custom subdirectory/HTML embedding requires `UPTIME_KUMA_DISABLE_FRAME_SAMEORIGIN=true`, which the wiki explicitly ties to clickjacking risk. Do not enable it casually.

Disclosure checklist before publishing:

- Every monitor name, URL, hostname and incident text that will be visible.
- Whether a "down" entry reveals an internal service or topology.
- Whether the page can be enumerated or indexed when it should not be.

## Maintenance windows

Available since v1.19.0 (`https://github.com/louislam/uptime-kuma/wiki/Maintenance`). A window has a title, a Markdown description, affected monitors, selected status pages, and a scheduling strategy:

- Active/inactive manually.
- Single maintenance window.
- Cron expression.
- Recurring by interval, day of week or day of month.

Time zone defaults to server time; set it explicitly when the change calendar is in another zone. During the window the monitors are shown in blue and notifications are suppressed. Confirm the suppression by checking that no notification was sent for an intentionally failing monitor in a test window.

## Admin access

- The first visitor creates the admin account; the setup window must be closed immediately by creating the account and enabling 2FA.
- No per-user RBAC is documented; treat every account as an administrator.
- Reset-password-via-CLI exists for lockout recovery (`https://github.com/louislam/uptime-kuma/wiki/Reset-Password-via-CLI`).
- The dashboard is a configuration surface with credentials for monitors and notifications; it is not a read-only view.
