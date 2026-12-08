# Logging

## When to load this reference

Load this when logs vanish after reboot, a service's output is missing, messages are rate-limited, disk use grows without bound, retention must be defined, or file logs need rotation. It covers local journald and logrotate; shipping, indexing, sampling and alerting belong to `observability` and `observability-logging`.

## 1. Establish the logging path

| Question | Command or file |
|---|---|
| Is journald running? | `systemctl status systemd-journald` |
| Where is the journal stored? | `journalctl --disk-usage`; check `/var/log/journal` and `/run/log/journal` |
| What is the effective config? | `systemd-analyze cat-config systemd/journald.conf` |
| Is output going to the journal? | `systemctl show <unit> -p StandardOutput,StandardError` |
| Is a syslog daemon or shipper also present? | `systemctl list-units | grep -E 'rsyslog|syslog-ng|fluent|vector|filebeat|promtail'` |
| Which file logs exist? | `ls -l /var/log`, application log paths |
| Is rotation configured? | `/etc/logrotate.conf`, `/etc/logrotate.d/*` |
| When did rotation last run? | `/var/lib/logrotate.status`, `systemctl status logrotate.timer` where present |

Do not assume journald is the only sink. A host may run journald plus rsyslog, a shipper, or application files with their own rotation.

## 2. `journalctl` filters worth knowing

| Filter | Use |
|---|---|
| `-b` / `-b -1` | Current / previous boot |
| `-u <unit>` | One unit; combine with `-b` |
| `-p err` | Priority `err` and above (`emerg`, `alert`, `crit`, `err`) |
| `--since` / `--until` | Time window; verify the clock is synchronized |
| `--grep` | Message text search; can be expensive on large journals |
| `-k` | Kernel messages |
| `-f` | Follow; use for live diagnosis, not for evidence capture |
| `-o json` / `-o short-precise` | Structured or precise output |
| `--disk-usage` | Current journal size |
| `--vacuum-size` / `--vacuum-time` / `--vacuum-files` | Reduce retained data; destructive, operator action |
| `--verify` | Check journal file sealing where FSS is configured |

Capture a bounded window with `--since` and `-b` rather than dumping the entire journal into a report. Journals can contain secrets, tokens, personal data and internal topology; redact before sharing.

## 3. Persistence and retention

| Setting | Effect | Operational note |
|---|---|---|
| `Storage=volatile` | `/run/log/journal`, lost on reboot | Only for ephemeral or privacy-sensitive hosts |
| `Storage=persistent` | `/var/log/journal`, survives reboot | Needs persistent `/var` and space |
| `Storage=auto` | Persistent if `/var/log/journal` exists, otherwise volatile | Common historical default; verify the installed version |
| `Storage=none` | Drops stored records; forwarding may still work | Removes local evidence; use only with a deliberate remote sink |
| `SystemMaxUse=` | Maximum journal disk use | Leave room for the rest of `/var` |
| `SystemKeepFree=` | Free space journald must leave | The smaller of max-use and keep-free applies |
| `SystemMaxFileSize=` | Rotation granularity for journal files | Smaller files bound single-file loss, more files |
| `SystemMaxFiles=` | Maximum archived journal files | Older files are removed first |
| `MaxRetentionSec=` | Time-based deletion | `0` disables time-based deletion; size limits still apply |
| `RateLimitIntervalSec=` / `RateLimitBurst=` | Per-service message rate limit | A noisy service can lose the messages you need |

The systemd 262 `journald.conf(5)` page states that the default journal namespace defaults to `persistent` (compile-time determined), while older releases and distributions commonly used `auto`. Treat the default as version-dependent and read `systemd-analyze cat-config`.

Enabling persistence:

1. Decide the volume and retention budget with the storage owner.
2. Set `Storage=persistent` in a drop-in under `/etc/systemd/journald.conf.d/`.
3. Create `/var/log/journal` if the version requires it, with correct ownership and mode.
4. Restart `systemd-journald` in an approved window, then `journalctl --flush` to move volatile data.
5. Confirm `journalctl --disk-usage` and that a record survives a reboot test.

`journalctl --vacuum-*` deletes data. It is an operator action with a retention decision, not a routine fix for a full disk; the storage cause belongs to `linux-storage`.

## 4. Rate limiting and missing messages

Symptoms: a burst of messages is absent, or the journal contains a "suppressed" notice.

- Rate limiting is per service; a single noisy unit should not hide another unit's messages, but it can hide its own.
- Check the effective `RateLimitIntervalSec=`/`RateLimitBurst=` and any per-unit `LogRateLimitIntervalSec=`/`LogRateLimitBurst=` override.
- Fix the source (log level, retry loop, per-request logging) before raising the limit.
- Increasing the limit raises disk and CPU cost; pair it with retention and volume review.
- `Storage=none` or `MaxLevelStore=` can also drop records; check both before blaming the application.

## 5. Forwarding

| Destination | Mechanism | Failure mode to check |
|---|---|---|
| Syslog daemon | `ForwardToSyslog=` or the daemon reads the journal | Socket absent; daemon not running; double storage |
| Remote journal | `systemd-journal-remote`, journal upload or a shipper | Network, TLS, credentials, backpressure |
| Log agent | Vendor/OTel/Fluent/Vector agent | Agent crash, buffer full, dropped batches, clock skew |
| Console / kmsg | `ForwardToConsole=`, `ForwardToKMsg=` | Slow console can block journald; avoid as a production sink |

Forwarding is synchronous in journald for the configured targets; a blocked console or socket can back up logging and, in the worst case, services that log synchronously. Prefer a local buffer plus an asynchronous shipper for production.

## 6. `logrotate`

`logrotate` rotates, compresses, removes and optionally mails file logs. It is normally run by a timer or cron. Configuration lives in `/etc/logrotate.conf` and `/etc/logrotate.d/`; the state file is `/var/lib/logrotate.status` by default.

| Directive | Effect | Caution |
|---|---|---|
| `rotate N` | Keep N rotated files | `0` removes instead of rotating; `-1` keeps without removal |
| `daily`/`weekly`/`monthly`/`hourly` | Time-based rotation | Requires the job to run at that frequency |
| `size`/`maxsize`/`minsize` | Size-based rotation | `size` conflicts with time criteria; last option wins |
| `compress` / `delaycompress` | Compress old files | `delaycompress` helps writers that have not reopened |
| `copytruncate` | Copy then truncate in place | Small loss window; use only when the writer cannot reopen |
| `create mode owner group` | Recreate the file after rotation | Wrong owner breaks the writer |
| `su user group` | Rotate as a less-privileged user | Needed for user-controlled directories |
| `sharedscripts` | Run scripts once per pattern | Affects reload behaviour |
| `missingok` / `notifempty` | Tolerate absent/empty files | Can hide a broken log path |
| `dateext` | Date-based archive names | Check retention and sort order |

Validate before forcing:

```text
logrotate -d /etc/logrotate.conf
```

`-d` is debug mode: it makes no changes and does not update the state file. `-f` forces rotation and is a state change; use it only with approval and after the dry run. A `postrotate` script that reloads a daemon must be correct for that daemon; a failed script can leave the writer on the old file.

Do not rotate journal files with logrotate. Use journald's own size/time limits and vacuum commands.

## 7. Time, retention and evidence

- `journalctl --since` and cross-host correlation depend on synchronized clocks; check `timedatectl` and the time source.
- Retention must cover the incident-investigation window, not only the disk budget. State both.
- Keep a bounded, redacted evidence extract before vacuuming or rotating.
- If logs are shipped, confirm the local retention still covers the gap between collection and remote availability.
- Record the retention owner and review date; "keep forever" is not a policy.

## 8. Verification

- [ ] `systemd-analyze cat-config systemd/journald.conf` shows the intended effective values.
- [ ] `journalctl --disk-usage` is within the agreed budget.
- [ ] A known test message from the service appears with the expected unit, priority and timestamp.
- [ ] Persistence survives a reboot test, or is marked unverified.
- [ ] Rate limits and `MaxLevelStore=` do not drop the messages needed for the next incident.
- [ ] Forwarding failure behaviour (buffer, retry, drop) is known.
- [ ] `logrotate -d` passes for every changed file; retention and ownership are correct.
- [ ] No secret or personal data is copied into the report or a shared channel.

## Sources

Opened 2026-12-08. systemd manual pages served version 262; logrotate manual version 3.22.0.

- `journald.conf(5)` — storage, size limits, rate limiting, forwarding: https://www.freedesktop.org/software/systemd/man/latest/journald.conf.html
- `systemd.exec(5)` — `LogRateLimitIntervalSec`/`LogRateLimitBurst`, standard output routing: https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html
- `systemd-analyze(1)` — `cat-config`: https://www.freedesktop.org/software/systemd/man/latest/systemd-analyze.html
- `logrotate(8)` — configuration, state file, debug/force, `copytruncate`: https://man7.org/linux/man-pages/man8/logrotate.8.html
- systemd project documentation index, entry *Journal Export Formats* (2026): https://systemd.io/
