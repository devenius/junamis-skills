# Operations, health checks and rollback

## When to load this reference

Load when wiring probes, diagnosing an unreachable or restarting deployment, planning a release, or deciding whether a rollback is safe.

## Binding and startup

- The Node server listens on port `3000` by default; `NITRO_PORT` or `PORT` overrides it.
- `NITRO_HOST` or `HOST` sets the bind interface. In a container, bind to the interface the platform routes to; a server bound only to loopback is unreachable from outside even though the process is healthy.
- `NITRO_UNIX_SOCKET` listens on a socket and ignores the port and host.
- Start with `NODE_ENV=production node .output/server/index.mjs`.
- Give the process enough startup time for plugins, storage mounts and framework init. A crash loop is often a too-short startup budget, not a slow request.

## Health and readiness

No standard built-in health endpoint is documented for this line; it is an open feature request in Nitro. Add your own lightweight routes:

```ts
// server/routes/health.get.ts  -> liveness
export default defineEventHandler(() => ({ status: 'ok' }))

// server/routes/ready.get.ts   -> readiness
export default defineEventHandler(async () => {
  // check critical dependencies with a short timeout
  return { status: 'ready' }
})
```

- **Liveness** answers "is the process alive and not deadlocked". Keep it cheap and dependency-free; a liveness probe that pings the database restarts the app during a database outage.
- **Readiness** answers "can this instance serve traffic". Check critical dependencies, but with a strict timeout and no heavy queries; a failing readiness should remove the instance from rotation, not kill it.
- **Startup**, where the platform supports it, covers slow initialization without loosening liveness.
- Return a non-2xx status for failure; a probe that only checks for a TCP connection will pass on a broken app.
- Do not expose internal details (versions of dependencies, connection strings) on a public probe. Restrict the route at the edge if necessary.
- Filter probe requests out of log noise and metrics.

## Observability

- Log request id, method, route, status and duration; include the deployed version.
- Expose a version or build id in a header or an internal route so a probe can prove which artifact is serving.
- Report errors to a real sink, not only stdout.
- Track cold starts, concurrency, memory and event-loop lag for serverless/edge targets.
- Watch database connections per instance and total.

## Graceful shutdown

The Node preset handles `SIGINT`/`SIGTERM` with a 30 s default timeout. Tune it for long requests:

| Variable | Effect |
|---|---|
| `NITRO_SHUTDOWN_DISABLED` | `'true'` skips graceful shutdown |
| `NITRO_SHUTDOWN_SIGNALS` | Space-separated signals, default `SIGINT SIGTERM` |
| `NITRO_SHUTDOWN_TIMEOUT` | Milliseconds before forced shutdown, default `30000` |
| `NITRO_SHUTDOWN_FORCE` | Call `process.exit()` at the end when `'true'` |

Ensure in-flight requests and `event.waitUntil` work either finish or are safely abandoned. A forced kill mid-write is a data-integrity risk.

## Release plan

1. Record the current artifact id, environment, and database migration state.
2. Build once; deploy the same immutable artifact to every environment.
3. Run forward-compatible migrations (old and new code can both read the schema).
4. Roll out gradually where supported: canary or a small instance first.
5. Probe the new instance directly, then through the load balancer.
6. Watch error rate, latency, saturation and logs for a defined window.
7. Keep the previous artifact warm until the window passes.

## Rollback

Rollback has three parts; a plan missing one is not a rollback:

- **Artifact:** the previous build is retained and startable, and traffic can be switched back.
- **Configuration:** environment variables and secrets are versioned; rolling back code with new config is a different state.
- **Data:** migrations are backward compatible, or the rollback plan includes a database restore with an approved window. A destructive migration forecloses rollback.

Also purge or version the CDN cache so old HTML does not point at removed chunks. Confirm the rollback by serving a request and checking the version header, not by assuming the switch worked.

If rollback is impossible, say so before deploying and prefer rolling forward with a compatible fix.

## Incident handling

- Stabilize first: stop the rollout, roll back or disable the feature, then investigate.
- Preserve evidence: artifact id, logs, timings, request ids, error samples.
- Do not debug on production with secrets or real user data.
- After recovery, record the cause, the detection gap and the missing test.
- Generic incident command and postmortem structure belongs to `reliability-incident-response`.

## Release checklist

- [ ] Artifact id and previous artifact recorded.
- [ ] Liveness and readiness probes exist and are pointed at the right paths.
- [ ] Host and port binding verified on the target.
- [ ] Graceful shutdown tuned for the longest request.
- [ ] Logs and metrics identify the version.
- [ ] Migrations are backward compatible.
- [ ] Rollback tested or explicitly marked untested.
- [ ] CDN invalidation is part of the plan.
- [ ] Post-release window and abort criteria defined.
