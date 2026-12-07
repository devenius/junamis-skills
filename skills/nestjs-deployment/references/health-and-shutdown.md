# Health checks and graceful shutdown

## When to load this reference

Load when designing liveness/readiness/startup probes, adding dependency checks, or making a NestJS process drain safely on SIGTERM. Load it before setting Kubernetes probe values or a termination grace period.

## 1. Probe semantics

| Probe | Question | What to check | What not to check | Orchestrator action |
|---|---|---|---|---|
| Liveness | Is the process unable to make progress? | Event-loop responsiveness, a deadlock indicator | Database, broker, cache, external API | Restart the container |
| Readiness | Can this instance serve traffic now? | Required dependencies within a timeout, startup state | Optional or slow third-party services | Remove from endpoints |
| Startup | Has initialization finished? | Migrations, model/index readiness, warm caches | Long-running optional work | Wait before liveness/readiness |

A liveness probe that checks the database restarts healthy processes during a database outage. A readiness probe that always returns 200 sends traffic to an instance that cannot serve. Both are outages caused by probe design.

## 2. Terminus setup

```ts
// health.module.ts — Terminus 12 shape; verify the installed major.
@Module({
  imports: [TerminusModule.forRoot({ gracefulShutdownTimeoutMs: 5_000 })],
})
export class HealthModule {}
```

```ts
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
  ) {}

  @Get('live')
  @HealthCheck()
  live() {
    return this.health.check([]); // process only, no dependencies
  }

  @Get('ready')
  @HealthCheck()
  ready() {
    return this.health.check([
      () => this.db.pingCheck('database').withTimeout('1s').cacheFor('5s'),
    ]);
  }
}
```

- `check([])` is a valid liveness check. It proves the HTTP stack and event loop can answer.
- `.withTimeout('1s')` bounds the attempt and aborts its signal. Pass that signal into custom work so it cancels rather than lingering.
- `.cacheFor('5s')` coalesces expensive checks across probe polls. Do not cache a critical readiness check longer than the orchestrator's tolerance for stale state.
- `.degradedAfter('200ms')` can report a slow-but-up dependency as degraded. Decide whether the orchestrator treats degraded as ready.
- Use the indicator for the installed ORM (`TypeOrmHealthIndicator`, `MongooseHealthIndicator`, `SequelizeHealthIndicator`, `MikroOrmHealthIndicator`, `PrismaHealthIndicator`) and the matching connection when multiple data sources exist.

Terminus returns HTTP 503 when a check is down, and 503 with a `shutting_down` status during the graceful-shutdown window. The response contains status and timing, not credentials. Keep it that way.

## 3. Probe configuration

| Setting | Starting point | Constraint |
|---|---|---|
| Period | 5–10 s | Longer than a normal dependency blip |
| Timeout | Below the period, above normal p99 | A probe timeout shorter than healthy latency flaps |
| Failure threshold | 2–3 | Avoid restarting on one slow response |
| Success threshold | 1–2 | Recover promptly but not on one lucky probe |
| Initial delay / startup probe | Cover migrations and warm-up | Liveness must not kill a booting process |
| Readiness cache | At most one probe interval | Stale readiness can keep a dead instance in rotation |

Probe endpoints must not require authentication from the orchestrator, but they must not be exposed with sensitive detail on a public listener. If probes and public traffic share a port, restrict the path at the edge.

## 4. Shutdown sequence

```ts
const app = await NestFactory.create(AppModule);
app.enableShutdownHooks(); // required for lifecycle hooks on SIGTERM
await app.listen(process.env.PORT ?? 3000);
```

1. **Signal arrives.** `SIGTERM` from the orchestrator; `SIGINT` in local/foreground use.
2. **Readiness fails.** Terminus can hold a `shutting_down` status for `gracefulShutdownTimeoutMs` so the load balancer stops routing.
3. **Stop accepting new work.** Close the HTTP listener and stop consumers/schedulers from claiming new items.
4. **Drain in-flight work.** Let requests, streams and current jobs finish or checkpoint within the deadline.
5. **Close resources.** Database pools, broker connections, caches, telemetry exporters.
6. **Exit.** Log the outcome. Use a forced exit only after the deadline, and treat it as a failure signal.

Nest calls `onModuleDestroy()`, `beforeApplicationShutdown(signal)` and `onApplicationShutdown(signal)` in that order when shutdown hooks are enabled. Promises are awaited. `app.close()` runs the sequence and closes the server but does not by itself terminate a process with live timers or handles.

## 5. Deadlines and platform behavior

```
app drain deadline < terminationGracePeriodSeconds - preStop duration - platform overhead
```

- Kubernetes sends `SIGTERM` after `preStop` completes; the grace period covers both. Leave headroom for endpoint propagation and proxy draining.
- A `preStop` sleep can cover asynchronous endpoint removal, but it does not drain the application. The app must still handle the signal.
- `gracefulShutdownTimeoutMs` is documented as applying to `SIGTERM`; other signals switch the status but may exit immediately. Verify the installed Terminus version.
- Node as PID 1 has different signal semantics from a normal child process. Run an init process (`docker run --init`, Kubernetes default) or ensure the application installs explicit handlers.
- HTTP keep-alive can delay exit: `server.close()` stops new connections, but idle sockets may remain. Close idle connections or set keep-alive below the proxy idle timeout.

## 6. Client close paths

| Client | Close action | Notes |
|---|---|---|
| Prisma | `$disconnect()` in `onModuleDestroy` | Prisma 7 uses Nest hooks; the old `beforeExit` integration is gone |
| TypeORM | `DataSource.destroy()` | `@nestjs/typeorm` normally owns it; verify app shutdown |
| Mongoose | `connection.close()` | `@nestjs/mongoose` owns the connection; confirm hooks |
| Drizzle | client `end()`/`close()`, or `autoCloseConnection` | Module default closes on `app.close()` |
| Sequelize | `sequelize.close()` | Managed by `@nestjs/sequelize` |
| BullMQ/worker | `worker.close()`, queue close | Drain and leadership belong to `nestjs-workers` |
| Telemetry | flush and shut down the exporter | A lost final batch is usually acceptable; state it |

Do not call `process.exit(0)` immediately after `app.close()` if a worker or exporter still needs to flush. Do not wait forever either: the orchestrator will send `SIGKILL` at the grace limit.

## 7. Verification

| Test | Expected |
|---|---|
| Dependency down | Readiness 503, liveness 200, no restart loop |
| Dependency restored | Readiness recovers without a redeploy |
| SIGTERM during a request | Readiness fails, request completes, process exits within deadline |
| SIGTERM during a stream | Stream ends cleanly or the documented truncation occurs |
| Slow dependency | Probe timeout returns 503 rather than hanging the probe |
| Migration pending | Instance stays out of rotation until the schema is ready |
| Forced deadline | Process logs a drain timeout and exits; no silent hang |

Test on the built artifact with the real proxy and orchestrator settings where possible. A local `Ctrl+C` proves almost nothing about `SIGTERM` and endpoint removal.

## Sources

- NestJS, *Health checks* (accessed 2026-12-07): https://docs.nestjs.com/recipes/terminus
- NestJS, *Lifecycle events* (accessed 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- NestJS, *Prisma* — connection lifecycle and shutdown (accessed 2026-12-07): https://docs.nestjs.com/data/prisma
- NestJS, *Deployment* (accessed 2026-12-07): https://docs.nestjs.com/deployment
- Kubernetes, *Pod lifecycle* — container termination (accessed 2026-12-07): https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- Kubernetes, *Configure liveness, readiness and startup probes* (accessed 2026-12-07): https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
- Node.js, *Process signal events* (accessed 2026-12-07): https://nodejs.org/api/process.html#signal-events
- Node.js, *HTTP server close* (accessed 2026-12-07): https://nodejs.org/api/http.html#serverclosecallback
- Docker, *docker run init* (accessed 2026-12-07): https://docs.docker.com/reference/cli/docker/container/run/#init
