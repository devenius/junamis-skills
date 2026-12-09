# Volume, backup and reverse proxy

Checked 2026-12-09. Applies to Uptime Kuma 2.x on Docker or native installs.

## The SQLite volume

Uptime Kuma stores its data under `/app/data` (`/app/data` in the container; the equivalent data directory in a native install). The install wiki is explicit: **POSIX file locks are required**, and file-locking problems are a known cause of SQLite corruption, with NFS called out as a common offender (`https://github.com/louislam/uptime-kuma/wiki/%F0%9F%94%A7-How-to-Install`, linking to `https://www.sqlite.org/howtocorrupt.html#_file_locking_problems` and `https://www.sqlite.org/faq.html#q5`).

Practical rules:

- Use a local named volume or a local directory on a POSIX-compliant filesystem.
- Do not use NFS, SMB/CIFS, or a fuse-backed sync directory for the live database.
- Keep enough free space for heartbeat history; monitor it like any other data volume.
- Match ownership to the runtime user. Rootless images expect `node:node` (1000:1000) to own the data directory.
- Back up by copying a consistent database, not by copying a file that is mid-write.

## Backup and restore

1. Stop the container, or take a filesystem snapshot that is atomic with respect to writes.
2. Copy the whole `/app/data` directory, not only `kuma.db`; configuration and uploads live alongside it.
3. Store the copy encrypted, off the host, with a retention rule.
4. Restore into a scratch instance with the same or a newer image.
5. Verify that monitors, notifications, status pages and history appear, and run an integrity check on a copy.

```sh
# illustration only: adapt paths and stop the service first
docker stop uptime-kuma
cp -a /srv/uptime-kuma/data /srv/backup/uptime-kuma-$(date +%F)
docker start uptime-kuma
sqlite3 /srv/backup/uptime-kuma-$(date +%F)/kuma.db 'PRAGMA integrity_check;'
```

Never restore over a running instance, and never delete the pre-upgrade copy until the new instance has been verified.

## Upgrade path

- Pin a `2.x.x` tag rather than `latest`. The wiki states `latest` is deprecated and points to v1 (`https://github.com/louislam/uptime-kuma/wiki/Docker-Tags`).
- Read the v1→v2 migration guide before crossing that boundary; it documents backup requirements.
- A v2→v3 migration guide exists as beta; do not treat it as a stable path.
- Back up first, then upgrade, then verify the UI, monitors and notifications.

## Reverse proxy requirements

Uptime Kuma is WebSocket-based. The install wiki and reverse-proxy wiki both say the proxy must pass two extra headers: `Upgrade` and `Connection` (`https://github.com/louislam/uptime-kuma/wiki/Reverse-Proxy`).

Checklist:

- Proxy the WebSocket path as well as ordinary HTTP; disable response buffering for the socket.
- Terminate TLS at the proxy and redirect HTTP to HTTPS.
- Do not mount under a subdirectory; Uptime Kuma does not support it. Use a host or subdomain.
- Forward the original `Host` (and `X-Forwarded-Host` for status-page domains).
- Keep timeouts long enough for a persistent socket.

### Trust Proxy

`Settings → Reverse Proxy → HTTP Headers → Trust Proxy` makes the instance trust `X-Forwarded-*` so the real client IP appears in logs. The wiki's condition is that the instance is **fully** behind the proxy and reachable only through it (`https://github.com/louislam/uptime-kuma/wiki/Reverse-Proxy`).

- Enable it only when the proxy strips client-supplied values and writes its own.
- If the service can be reached directly, a client can forge the header; leave it off.
- Treat the proxy's peer address allowlist as part of the configuration, not an optional extra.

## Exposure test

From a second host outside the allowed network, request both the dashboard and the status page and record the exact status codes. Expected: the dashboard is refused or requires authentication; only the intended status page is anonymous. Also confirm `ss -ltnp` (or the equivalent) shows the intended bind address rather than `0.0.0.0`.
