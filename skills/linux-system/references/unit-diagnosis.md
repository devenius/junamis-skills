# Unit diagnosis

## When to load this reference

Load this when a service fails to start, exits immediately, restarts, starts in the wrong order, does not stop, or a timer does not fire. It assumes systemd is PID 1; if it is not, record that and use the process/log procedure instead.

## 1. Read-only evidence sequence

```text
systemctl status <unit> --no-pager
systemctl cat <unit>
systemctl show <unit> -p Id,LoadState,ActiveState,SubState,Result,ExecMainStatus,ExecMainCode,NRestarts
systemctl show <unit> -p Type,User,Group,WorkingDirectory,ExecStart,Restart,RestartSec
systemctl show <unit> -p MemoryMax,MemoryCurrent,TasksMax,LimitNOFILE
journalctl -u <unit> -b --no-pager
systemd-analyze verify <unit>
systemctl list-dependencies <unit>
```

Save the output before restarting or editing. `systemctl cat` shows the vendor unit and every drop-in in merge order; the last value for a scalar wins.

## 2. Classify from `Result` and exit status

| Signal | Meaning | First check |
|---|---|---|
| `Result=exit-code` | Main process returned non-zero | `ExecMainStatus`; decode with `systemd-analyze exit-status` |
| `Result=signal` | Main process died from a signal | Which signal; `dmesg` for OOM or segfault; `KillMode` for stop-related kills |
| `Result=core-dump` | Process dumped core | Core pattern, `coredumpctl`, application logs |
| `Result=timeout` | Start, stop or watchdog timeout | `TimeoutStartSec`/`TimeoutStopSec`, `Type`, readiness |
| `Result=watchdog` | `WatchdogSec=` ping missed | Application health, event loop blocking, `WATCHDOG_USEC` |
| `Result=oom-kill` | Killed by cgroup or host OOM | `memory.events`, `memory.max`/`memory.high`, host pressure |
| `Result=resources` | Resource limit prevented start | `TasksMax`, `LimitNOFILE`, `MemoryMax`, user process limits |
| `Result=start-limit-hit` | Restart rate limit reached | Cause of the repeated failure; effective start-limit settings |
| `Result=success` but inactive | Clean exit | `Type=oneshot` without `RemainAfterExit`, or a service designed to exit |

Common spawn failures are `203/EXEC` (binary missing or not executable) and `217/USER` (user lookup or setup failure). Confirm the name with `systemd-analyze exit-status` rather than memorising the table.

## 3. Service types

| `Type=` | Started when | Use for | Watch out |
|---|---|---|---|
| `simple` | After fork, before `execve` | Legacy/simple processes | Start reports success even if the binary or user is missing |
| `exec` | After successful `execve` | Most long-running services | Does not wait for application readiness |
| `forking` | Parent exits | Traditional daemons | Needs `PIDFile=`; discouraged for new services |
| `oneshot` | Main process exits | Setup jobs | Use `RemainAfterExit=` if it must stay "active" |
| `notify` | `READY=1` from the service | Services with readiness support | Needs `NotifyAccess=` and application support |
| `notify-reload` | `READY=1`; reload completes via notification | Services with reload support | Newer systemd; verify the installed version |
| `dbus` | Bus name acquired | D-Bus services | Requires `BusName=` |
| `idle` | After other jobs dispatch | Console-output services | Not an ordering tool; subject to a short timeout |

Prefer `exec`, `notify` or `notify-reload` for new long-running services. `Type=simple` plus a shell wrapper without `exec` hides both startup failure and `SIGTERM` delivery.

## 4. Dependencies and ordering

| Directive | Pulls the unit in? | Orders startup? | Stops this unit if the other stops? |
|---|---|---|---|
| `Wants=` | Yes, weak | No | No |
| `Requires=` | Yes | No | Yes, when the other is explicitly stopped/restarted |
| `Requisite=` | No; must already be active | No | — |
| `BindsTo=` | Yes | No | Yes, including unexpected stop |
| `After=` / `Before=` | No | Yes | No |
| `PartOf=` | No | No | Propagates stop/restart from the listed unit |

Rules that prevent most ordering bugs:

- A requirement without `After=` starts both units concurrently.
- `After=` alone does not pull the dependency in; pair it with `Wants=` or `Requires=`.
- Activation is not readiness. A database unit can be "active" before it accepts connections; use the application's readiness signal or a health check.
- `Requires=` does not guarantee the dependency stays active; use `BindsTo=` plus `After=` when that is the real contract.
- Prefer socket or bus activation over hand-written ordering where the application supports it.

## 5. Drop-ins and safe edits

- Inspect with `systemctl cat <unit>`; note `FragmentPath` and `DropInPaths`.
- Create a drop-in with `systemctl edit <unit>` (typically `/etc/systemd/system/<unit>.d/override.conf`); avoid editing files under `/usr/lib/systemd/system`.
- Use `systemctl edit --full <unit>` only when replacing the whole unit is intended and the package owner accepts the maintenance burden.
- After any unit change: `systemd-analyze verify <unit>`, then `systemctl daemon-reload`. Reloading the manager does not restart a running service.
- Keep the previous drop-in or a copy, and write the exact revert command.

A minimal drop-in changes only what is needed:

```ini
[Service]
User=app
Group=app
EnvironmentFile=/etc/app/app.env
MemoryHigh=512M
NoNewPrivileges=yes
```

Values, paths and limits above are illustrative; derive them from the application and host evidence, not from this example.

## 6. Restart and stop behaviour

- `Restart=` chooses which exits trigger a restart; `RestartSec=` sets the delay. `Restart=always` on a failing unit creates a loop that hides the cause.
- Rate limiting prevents a tight loop but also delays recovery; inspect the effective start-limit settings and the first failure.
- `KillMode=` decides whether only the main process or the whole cgroup is signalled. A wrapper that forks without `exec` may leave children alive or swallow `SIGTERM`.
- `TimeoutStopSec=` bounds graceful shutdown; after it, the service is killed. Test stop, not only start.
- `ExecStop=` runs only if the service started successfully; use `ExecStopPost=` for cleanup after a failed start.
- A stop command that only sends a signal asynchronously can race the subsequent kill. Prefer a synchronous stop or `Type=notify-reload`.

## 7. Timers

```text
systemctl list-timers --all
systemctl status <name>.timer
systemctl cat <name>.timer
systemd-analyze calendar '<expression>'
journalctl -u <name>.service -b
```

Checks:

- A timer needs a matching service (same name by default, or `Unit=`).
- `OnCalendar=` is wall-clock; `OnBootSec=`/`OnUnitActiveSec=` are monotonic. Test the expression with `systemd-analyze calendar`.
- `Persistent=true` only applies to `OnCalendar=` timers and catches up missed runs.
- An already-active service is not restarted when the timer elapses; the run is skipped.
- `RemainAfterExit=yes` on a repeatedly triggered service keeps it active forever and prevents later runs.
- `AccuracySec=` defaults to 1 minute; use a smaller value only when the exact time matters.
- `RandomizedDelaySec=` spreads load; it is not the same as `AccuracySec=` coalescing.
- Overlap is prevented by the service already being active; design the service to be idempotent or use a lock if the work can exceed the interval.

## 8. Verification

- [ ] `systemd-analyze verify` reports no errors for the changed unit.
- [ ] `systemctl cat` shows the intended values after drop-ins.
- [ ] `systemctl show` confirms `User`, `Group`, limits and restart policy as intended.
- [ ] Start, stop and restart were exercised; the process tree and exit status match expectation.
- [ ] The service responds on its real interface, not only "active".
- [ ] A failure path (bad config, dependency down) was tested or marked unverified.
- [ ] Reboot persistence is tested or marked unverified.
- [ ] The previous unit/drop-in and revert command are recorded.

## Sources

Opened 2026-12-08; pages served systemd 262. Directive availability and defaults vary by installed version.

- `systemd.service(5)`: https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html
- `systemd.unit(5)`: https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html
- `systemd.exec(5)`: https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html
- `systemd.timer(5)`: https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html
- `systemd-analyze(1)`: https://www.freedesktop.org/software/systemd/man/latest/systemd-analyze.html
- systemd project documentation index, entry *Diagnosing Boot Problems* (2026): https://systemd.io/
