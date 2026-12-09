# Uptime Kuma failure modes

Checked 2026-12-09. Use this as a diagnostic order: establish whether the problem is the database, the proxy, the monitor, the notification or the exposure.

## 1. The instance will not start or the data looks corrupt

Symptoms: restart loop, SQLite errors in the container log, monitors or history missing, writes failing.

1. Stop the container; do not keep restarting against a corrupt database.
2. Copy `/app/data` aside before touching anything.
3. Check the filesystem and free space (`df -h`, `df -i`, `mount`).
4. Confirm the directory is local and supports POSIX locks; NFS is a documented corruption source.
5. Run `PRAGMA integrity_check;` on a copy with `sqlite3`.
6. Restore the last known-good backup into a scratch instance and verify before replacing the live one.

Do not "fix" corruption by deleting the database unless the history is explicitly expendable.

## 2. The UI hangs, reconnects or shows a connection error

Symptoms: page loads, then "connection lost"; live updates never arrive; works on `localhost:3001` but not through the proxy.

1. Open the browser network tab and inspect the WebSocket request.
2. Confirm the proxy forwards `Upgrade` and `Connection`.
3. Confirm buffering is disabled for the socket and timeouts are long enough.
4. Confirm you are not mounted under a subdirectory.
5. Check TLS termination: a mixed-content WebSocket (`ws://` from an `https://` page) is blocked by the browser.
6. If `Trust Proxy` is enabled, confirm the proxy is the only path in.

## 3. Client IPs are wrong or spoofable

- Wrong IP in logs: proxy did not forward, or `Trust Proxy` is off.
- Any IP accepted: `Trust Proxy` is on while the service is directly reachable, or the proxy appends instead of overwrites.
- Fix the header policy at the proxy, then re-check the logs; do not trust an IP-based rule until then.

## 4. Monitors are green when they should be red

- The check cannot fail (only asserts a 200, or a keyword present in every page).
- Timeout/retry masks a persistent failure.
- Push monitor has no expected period, so silence looks healthy.
- Monitor runs from the same host as the target, so a host failure takes both down.
- Credentials expired and the error page returns 200.
- Test by pointing the monitor at a known-down target and a known-up one.

## 5. Notifications do not arrive

1. Send the built-in test for that channel.
2. Check provider credentials, webhook URL, rate limits and expiry.
3. Check whether a maintenance window suppressed it.
4. Check whether the monitor actually entered the state you expect.
5. Check the receiving side (spam folder, channel permissions, bot removed).
6. Keep an independent second path for critical services.

## 6. The admin UI or status page is over-exposed

- Dashboard reachable anonymously: bind privately, add TLS and auth, re-test from a second host.
- Status page shows more than intended: edit the monitor selection; the page is anonymous by design.
- Setup screen reachable after first run: create the admin account and enable 2FA now.
- Docker socket mounted: remove it or restrict it through a socket proxy; read-only is still the full Docker API.
- Heartbeat or webhook tokens leaked through a page or a screenshot: rotate them.

## 7. Disk growth and retention

Heartbeat history grows with the number and frequency of monitors. Check the volume size, retention settings and free space; expand deliberately with a backup in place. Do not prune live data without a verified backup.

## Reporting

Record what was checked, the exact commands and outputs, and what could not be checked (for example a proxy you do not control). Never report a restore, a notification delivery or an exposure test as passed when it was only configured.
