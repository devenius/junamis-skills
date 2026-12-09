# Constrained host

Use this reference when the VPS is small, resources are shared, or you must budget, test, verify a deploy and prove a restore on one host.

## 1. Resource budget

Start from measurements, not guesses:

| Resource | Measure | Budget rule |
|---|---|---|
| CPU | Peak and average per service over a busy day | Leave 20-30% headroom for the proxy, database and bursts. |
| Memory | Working set (RSS), not only allocation | Leave headroom to avoid swap and OOM; databases want most of it. |
| Disk | Current size, growth per day, log and backup share | Alert at 75-80%; never run backups on the same disk as the only copy. |
| Connections | Open file descriptors, DB connections | Raise limits deliberately; check the kernel `ulimit`. |
| Network | Egress and latency | Watch provider egress cost and rate. |

Record the numbers and the date. A limit without a measurement is a guess.

## 2. Limits

- Set per-service CPU and memory limits from observed demand; confirm the effective value with `docker inspect` because some Compose keys are ignored outside Swarm.
- Do not set a limit far below the working set; the OOM killer will decide for you.
- Keep the database and proxy out of the tightest limit; they need room to recover.
- Decide the swap policy explicitly. Swapping a database under pressure causes latency spikes; a little swap can prevent an OOM kill.
- Cap log size with the log driver, and cap data, uploads and backups with retention.

## 3. Disk is the common failure

- Separate data, logs and backups conceptually even on one disk; know each share.
- Rotate logs and alert before full.
- Prune old images and build cache on a schedule.
- Keep backups off-host; a snapshot on the same disk dies with it.
- Test what happens when the disk is full: database writes fail, containers crash.

## 4. Testing sequence

Run in a disposable environment with permission:

1. `docker compose config` - merged, secrets, ports, volumes, limits.
2. Clean boot from empty volumes - migrations and dependency order.
3. Health wait, then a representative read and write.
4. Forced restart of each service - recovery without manual steps.
5. Break a dependency (stop the database) - confirm readiness fails and the app degrades, not restart-loops.
6. Graceful stop and start - confirm data survives and shutdown drains.
7. Reboot the host - confirm services return in order.
8. Bounded load check - confirm headroom and no OOM.
9. Negative network check - an unpublished port is unreachable from outside.
10. Restore drill - restore a backup into a disposable stack and use the data.

Record each result as passed, failed or unverified with the reason.

## 5. Deployment verification

Read-only evidence after the operator deploys:

- Services running and healthy: `docker compose ps`.
- Effective version, commit or image digest matches the intended release.
- TLS valid for each hostname; expiry not near.
- Only the intended ports are published and reachable.
- Read-only smoke requests to each critical path return the expected status and content.
- Logs show no startup errors or secret leakage.
- Queue lag and worker health are normal.
- Backup age is within the RPO and the last restore date is known.
- Alerts can reach the responder - a test alert was delivered, or the gap is recorded.

A 200 from a health endpoint is not proof the product works. State what was not checked.

## 6. Backup and restore

- What: database dumps, upload volumes, configuration and secrets, proxy certificates, and the Compose files.
- Where: off-host object storage or a separate machine; encrypted; versioned.
- Credentials: the backup repository passphrase lives separately from the backup.
- Retention: enough versions to survive a slow corruption, not just the last night.
- RPO/RTO: stated in minutes or hours and tested, not assumed.
- Restore: into a disposable environment on a schedule; record date, duration and integrity check.
- A backup that has never been restored is unverified.

## 7. Monitoring on a small host

Keep it proportional:

- A lightweight metrics agent and a log store with bounded retention.
- Alerts for disk, memory, CPU saturation, service down, certificate expiry, backup age, queue lag and 5xx rate.
- A delivery test: the alert actually reaches a human.
- Dashboards are for diagnosis; alerts are for action.

Do not install an observability stack that consumes the resources of the product it observes.

## 8. Common mistakes

- Sizing by the provider's default instead of measurement.
- No disk alert until the host fills.
- Backups on the same disk.
- Resource limits that are ignored or unrealistically low.
- A restart policy used as readiness.
- A load test on the production host during business hours.
- A restore assumed from a green backup job.
- A deploy called healthy from one health check.
