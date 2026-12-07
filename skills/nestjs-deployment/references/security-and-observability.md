# Security and observability at the edge

## When to load this reference

Load when configuring trusted proxies, secure cookies, request limits, log redaction, metrics, traces or error reporting for a NestJS service. Load it before exposing the service through a real load balancer or collecting production telemetry.

## 1. Trusted proxies and forwarded headers

A proxy terminates TLS and forwards a request. The application must know which hop it trusts; otherwise a client can set `X-Forwarded-For` and impersonate an address.

| Adapter | Configuration | Effect |
|---|---|---|
| Express | `app.set('trust proxy', 1)` or a subnet/list | Trusts the specified hops when resolving `req.ip`, `req.protocol`, `req.hostname` |
| Fastify | `trustProxy` server option | Fastify 5.12.1+ ignores numeric hop counts; use an address/CIDR list or a trust function |
| Node adapter | Verify its proxy option in the installed version | Do not assume Express middleware configuration applies |

Rules:

- Express accepts a hop count; Fastify and the Node adapter require an address/CIDR list or a trust function. Never `true` on a path reachable without a trusted proxy.
- Confirm the proxy sets `X-Forwarded-Proto`, `X-Forwarded-Host` and `X-Forwarded-For`, and strips inbound values from untrusted clients.
- Secure cookies, absolute redirects and rate-limit keys depend on the resolved scheme and client IP. Test through the real edge.
- If a CDN sits in front of the load balancer, count it as a hop.

## 2. TLS, headers and cookies

- Terminate TLS at the edge, redirect HTTP to HTTPS, and set HSTS there or in the app with a deliberate max-age. HSTS on a domain that still needs HTTP is hard to undo.
- Use `HttpOnly`, `Secure` and an appropriate `SameSite` value for session cookies. `SameSite=None` requires `Secure`.
- Set a conservative Content-Security-Policy, `X-Content-Type-Options: nosniff`, `Referrer-Policy` and frame-ancestors policy via Helmet or the edge. Header policy belongs to `nestjs-security`; this skill verifies it survives the proxy.
- Do not expose stack traces, SQL, dependency versions or environment names in error responses. Use the project's error envelope.
- Bound request body, header and upload sizes at both proxy and adapter. A 10 MB JSON limit and a 1 GB upload path are different decisions.

## 3. Secrets

| Channel | Risk | Control |
|---|---|---|
| Build args / image layers | Recoverable from history | BuildKit secret mount; never `ARG` a secret |
| `.env` copied into image | Ships with every pull | `.dockerignore`; runtime injection |
| Logs | Tokens, cookies, bodies, connection strings | Redaction and discipline |
| Health payload | Versions, hosts, dependency errors | Minimal status and timing |
| Error responses | Internal detail | Stable code and safe message |
| CI variables | Visible to forks or logs | Scope, mask, least privilege |
| Repository | Permanent history | Secret scanning; rotate on exposure |

Inject secrets at runtime from the platform's secret store. Rotate after any suspected exposure; deleting a log line or an image tag is not revocation.

## 4. Structured logging

Nest 12's built-in `ConsoleLogger` can emit JSON and redact structured fields:

```ts
const app = await NestFactory.create(AppModule, {
  logger: new ConsoleLogger({
    json: true,
    logLevels: ['log', 'warn', 'error', 'fatal'],
    redact: ['password', 'authorization', 'cookie', 'token'],
  }),
});
```

- Log to stdout/stderr and let the platform collect. Do not write and rotate log files inside the container.
- Use a stable schema: timestamp, level, service, environment, version, message, context, trace/request ID, safe identifiers.
- Log outcomes and durations, not full request or response bodies. Redaction is a backstop, not permission to log secrets.
- Do not interpolate secrets into string messages; the built-in redactor applies to structured params, not arbitrary strings.
- Use `warn`/`error` for actionable events, `log` for lifecycle, `debug`/`verbose` off or sampled in production.
- Pino or Winston is justified for multiple transports, custom serializers or very high volume, not by default. Implement `LoggerService` or use a maintained integration.

A request-scoped correlation ID is not automatically trustworthy. Accept an inbound trace context only from a trusted proxy, and generate an ID when absent. Never use a client-supplied user or tenant ID as authorization input.

## 5. Metrics

| Signal | Why | Example |
|---|---|---|
| Request rate, errors, duration | User-visible health | RED metrics by route and status |
| Saturation | Capacity and queueing | Event-loop lag, CPU throttling, pool wait |
| Dependency latency and errors | Locate the failing hop | Database, cache, broker, HTTP client |
| Pool active/idle/waiting | Connection exhaustion | Per-database pool gauges |
| Queue depth and age | Backlog | Consumer lag, oldest job |
| Process memory and GC | Leaks and limits | RSS, heap used, GC pause |
| Build/version | Correlate a release | Info gauge with commit |

Keep labels bounded. Do not put user IDs, raw URLs, error messages or request bodies in metric labels. Protect the metrics endpoint or expose it only on an internal port; metrics can reveal topology and traffic.

## 6. Traces and error reporting

- Instrument with OpenTelemetry (HTTP, database, queue, outbound clients) or the platform's agent. Propagate W3C `traceparent` through the proxy and service calls.
- Sample deliberately: a head sample for volume control, tail sampling for errors if the backend supports it. Do not sample away the errors you need.
- Attach route, status, dependency and safe identifiers to spans. Never attach authorization headers, cookies, query parameters containing tokens or request bodies.
- Report errors with release/version, route, correlation ID and sanitized context. Group by fingerprint, not by raw message with embedded IDs.
- Flush exporters on shutdown, but do not let a telemetry outage block requests. Define whether telemetry is best-effort.

## 7. Startup, shutdown and version events

Emit one structured event for application start (adapter, port, version, environment), readiness transitions, migration outcome, shutdown start and shutdown complete. These events answer "what changed?" during an incident.

Expose the running version through a non-sensitive header or build endpoint, or as log/metric metadata. Do not expose a full dependency manifest or commit diff publicly.

## 8. Verification checklist

- Forwarded headers through the real proxy resolve the expected client IP and scheme.
- Trust proxy is not `true` on an untrusted path.
- Cookies are `Secure`, `HttpOnly` and have the intended `SameSite`.
- Body/header/upload limits are enforced at proxy and adapter.
- Logs are JSON, include version and trace ID, and redact authorization, cookies, passwords and tokens.
- Metrics have bounded labels; the endpoint is protected or internal.
- Traces propagate and exclude secrets and bodies.
- Errors reaching clients contain no stack, SQL or dependency detail.
- Startup/shutdown events and version metadata are searchable.
- No secret appears in image history, repository, logs or health output.

## Sources

- NestJS, *Logger* — JSON, structured params, redaction (accessed 2026-12-07): https://docs.nestjs.com/techniques/logger
- NestJS, *Deployment* — logging and observability (accessed 2026-12-07): https://docs.nestjs.com/deployment
- Express, *Behind proxies* (accessed 2026-12-07): https://expressjs.com/en/guide/behind-proxies.html
- Fastify, *Server* — `trustProxy` (accessed 2026-12-07): https://fastify.dev/docs/latest/Reference/Server/
- OWASP, *HTTP Security Response Headers Cheat Sheet* (accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html
- OWASP, *Logging Cheat Sheet* (accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
- OpenTelemetry, *Node.js getting started* (accessed 2026-12-07): https://opentelemetry.io/docs/languages/js/getting-started/nodejs/
- W3C, *Trace Context* (Recommendation; accessed 2026-12-07): https://www.w3.org/TR/trace-context/
- Google SRE, *Monitoring Distributed Systems* (accessed 2026-12-07): https://sre.google/sre-book/monitoring-distributed-systems/
- Prometheus, *Instrumentation* — cardinality (accessed 2026-12-07): https://prometheus.io/docs/practices/instrumentation/
