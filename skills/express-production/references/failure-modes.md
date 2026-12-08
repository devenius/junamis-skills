# Production failure modes

Load this when a deploy, shutdown, replica or logging problem is reported.

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| Requests dropped on deploy | No `SIGTERM` handler or immediate exit | Signal code | Drain with a deadline |
| Process hangs on stop | Keep-alive sockets | `server.close` behavior | `closeIdleConnections`, socket tracking, deadline |
| Errors during shutdown | Dependencies closed early | Close order | Close after drain |
| 502s after start | Readiness true too early | Probe logic | Gate on startup checks |
| Restart loop | Liveness checks the database | Probe implementation | Move dependency checks to readiness |
| Login lost per replica | In-memory session store | Session config | Shared store |
| Rate limits ineffective | Per-process counters | Limiter store | Shared store |
| Tokens in logs | No redaction | Logger config | Redact authorization/cookie |
| Log flood | Per-request payload logging | Log volume | Reduce level/sample |
| Stuck requests | No timeouts | Server options | Set request/socket timeouts |
| Slowloris exposure | Headers timeout too high | Node server settings | Lower header timeout |
| Wrong client IP | Untrusted proxy config | `trust proxy` | Fix via `express-security` |
| OOM kills | Heap limit below container limit usage | Memory metrics | Size limit, find leak |
| One core busy, replicas idle | Single process on many cores | Process model | Replicas or cluster |
| Flaky tests | Shared DB, open handles | Test setup | Isolate data, close servers |
| Misleading benchmark | No warmup/percentiles | Method | Redo or mark unverified |

## Triage sequence

1. Confirm the process model, replicas and platform grace period.
2. Read the shutdown and startup code paths.
3. Check readiness behavior during the incident window.
4. Check logs for redaction and correlation (not content assumptions).
5. For multi-replica issues, verify shared state.
6. For performance, verify the measurement method before trusting a number.

## Reporting

State what was observed (logs, probe transitions, timings) and what was inferred. If the platform's signal forwarding or grace period is unknown, say so and treat the deadline as a parameter. Never claim a drain, load result or rollback succeeded unless it was run.
