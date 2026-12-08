# Lifecycle, health checks, shutdown and logs

## When to load this reference

Load when a container is unhealthy, restarting, slow to stop, losing data on shutdown, or filling the disk with logs. Health, restart and shutdown are one lifecycle: a probe decides whether the process can serve, the restart policy decides what happens after exit, and the signal path decides whether exit is clean.

## Health checks

`HEALTHCHECK` has two forms: `HEALTHCHECK [OPTIONS] CMD <command>` and `HEALTHCHECK NONE`. The check runs inside the container; its exit status is the health result.

| Option | Default | Meaning |
|---|---|---|
| `--interval` | `30s` | Time between checks after the first one completes |
| `--timeout` | `30s` | Maximum run time for one check; the check process is killed with SIGKILL |
| `--start-period` | `0s` | Initialisation grace; failures do not count against retries |
| `--start-interval` | `5s` | Check interval during the start period; requires Engine 25.0 or later |
| `--retries` | `3` | Consecutive failures before the container becomes `unhealthy` |

Exit codes: `0` healthy, `1` unhealthy, `2` reserved. The status starts at `starting`, becomes `healthy` on a pass, and `unhealthy` after the configured consecutive failures. Output is stored in the health status (the first 4096 bytes) and a `health_status` event is emitted on change.

Design rules:

- Check the ability to serve, not merely that the process exists. A TCP connect or an HTTP request to a real dependency is stronger than `pgrep`.
- Keep the command cheap and side-effect free. A probe that writes, locks or runs a heavy query competes with the workload.
- Set `--start-period` to the real initialisation time. Otherwise a slow start becomes a crash loop or a false unhealthy state.
- A health check is not readiness. Docker does not remove an unhealthy container from a load balancer; only an orchestrator or proxy does that.
- Docker does not restart an unhealthy container by itself. The restart policy reacts to exit, not to health status.
- Probe a local endpoint inside the container where possible; an external dependency outage should not always be reported as a dead process.

## Restart policy

| Policy | Restarts on non-zero exit | Restarts on daemon restart | Manual stop | Use |
|---|---|---|---|---|
| `no` (default) | No | No | Stays stopped | One-shot jobs, debugging |
| `on-failure[:max-retries]` | Yes, up to the bound | No | Stays stopped | A service that should not restart after a clean stop |
| `always` | Yes | Yes | Restarts only after a daemon restart or a manual start | Long-running services |
| `unless-stopped` | Yes | Yes, unless it was stopped | Stays stopped | The usual service default |

Behaviour that causes surprises:

- A restart policy takes effect only after a successful start, defined as running for at least 10 seconds and being monitored. A container that fails immediately does not enter an endless fast loop.
- If you stop a container manually, the policy is ignored until the daemon restarts or you start the container again.
- `on-failure` does not restart the container when the daemon restarts.
- A crash loop is a symptom. Inspect the exit code and the previous container's logs; raising the retry count hides it.
- Do not combine a restart policy with a host process manager that also starts the same container. The documented guidance is to choose one.
- A foreground attached CLI exits when the container stops even if the policy restarts the container in the background.

## Signals and graceful stop

- PID 1 has special signal semantics. A process that has not installed a handler for a signal with a default action ignores it, so a naive PID 1 may never handle SIGTERM.
- The image can set `STOPSIGNAL`; the default is SIGTERM. `--stop-signal` overrides it per container. `docker stop` sends the configured signal, waits for the grace period, then sends SIGKILL.
- The grace period comes from the deployment path: `--stop-timeout` at create, Compose `stop_grace_period`, or the stop command's own timeout. Know which one is authoritative; a value in the image is not a substitute.
- Shell-form entrypoints can swallow signals. Use exec form, or an init that forwards signals and reaps children (`--init`, which uses the packaged init).
- A graceful shutdown sequence is: stop accepting new work, fail readiness, drain in-flight requests, flush or commit state, close pools, then exit 0.
- Measure the real stop time from the signal to exit. A stop that always takes the full timeout and ends in SIGKILL is not graceful, even if the exit code looks clean.
- Test with a representative transaction. A shutdown that loses an in-flight write is a data-loss bug, not a tuning issue.

## Logging drivers

| Driver | Where logs go | Rotation | Watch for |
|---|---|---|---|
| `json-file` | Local JSON files | Only with `max-size`/`max-file` | Default; can fill the disk |
| `local` | Local custom format | Rotates by default | Recommended for general use; confirm the installed Engine |
| `journald` | Host journal | Journal policy | Requires journald and its retention configuration |
| `syslog` | Host or remote syslog | Syslog policy | Host daemon must exist; delivery semantics vary |
| `gelf`, `fluentd` | External collector | Collector policy | Back pressure and loss when the collector is unavailable |
| `awslogs`, `gcplogs`, `splunk` | Cloud logging service | Provider policy | Credentials, region and cost |
| `none` | Discarded | Not applicable | No `docker logs`; only for a deliberate reason |

`etwlogs` is Windows-only. Logging driver plugins add another dependency and must be reviewed as supply chain.

## Rotation and delivery

- `max-size` and `max-file` bound the local files. Set both; a size without a file count still has a finite but potentially large budget.
- In `daemon.json`, `log-opts` values must be strings, including numeric values such as `max-file`.
- Changing the daemon default affects only containers created afterwards. Existing containers keep their original driver and options until recreated.
- Delivery is blocking by default: a slow or unavailable driver can block the application's writes to stdout/stderr. `mode=non-blocking` uses a per-container buffer; when the buffer is full, new messages are dropped. `max-buffer-size` defaults to 1 MB.
- Choose blocking versus dropping with the incident in mind: a blocked app is an outage, a dropped log is a blind spot. Record which one you chose.
- Reading rotated logs can require decompression and temporarily increase disk and CPU use. Size the Docker root filesystem for the rotation budget plus the collector's backlog.
- Never log credentials, tokens or personal data. A log driver moves the value; it does not redact it.

## Verification

- Read back the effective health command, interval, timeout, start period and retries; do not trust the Dockerfile alone.
- Confirm the health status transitions and inspect the stored probe output for a failing case.
- Confirm the restart policy and the restart count; exercise a controlled failure in a disposable environment.
- Time a real stop. Confirm the configured signal was delivered, the application logged its drain and flush, and the process exited before SIGKILL.
- Confirm the log driver, rotation options and collector path on a recreated container.
- Generate enough disposable output to confirm rotation, or inspect the existing file sizes and the configured budget.
- Confirm `docker events` shows the expected `health_status`, `die`, `kill` and `stop` sequence for the test.

## Sources

- Docker, *Dockerfile reference* — `HEALTHCHECK` options, defaults, exit codes, stored output, `STOPSIGNAL`. <https://docs.docker.com/reference/dockerfile/> — accessed 2026-12-08.
- Docker, *Start containers automatically* — restart policy table, 10-second start rule, manual stop and process-manager conflict. <https://docs.docker.com/engine/containers/start-containers-automatically/> — accessed 2026-12-08.
- Docker, *docker container run* — `--init`, `--stop-signal`, `--stop-timeout`, PID 1 signal note, restart policy and log options. <https://docs.docker.com/reference/cli/docker/container/run/> — accessed 2026-12-08.
- Docker, *Configure logging drivers* — default driver, `local` recommendation, rotation, non-blocking delivery, buffering and driver limitations. <https://docs.docker.com/engine/logging/configure/> — accessed 2026-12-08.
- Docker, *docker system events* — `health_status`, `die`, `kill`, `stop`, `oom` and retention. <https://docs.docker.com/reference/cli/docker/system/events/> — accessed 2026-12-08.
