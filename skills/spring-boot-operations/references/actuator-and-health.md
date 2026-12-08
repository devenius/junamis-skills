# Actuator and health

## When to load this reference

Load when choosing which Actuator endpoints to expose, securing them, or designing liveness/readiness groups and custom health indicators.

## Endpoint surface

- Add `spring-boot-starter-actuator`. Most endpoints exist but are not all exposed over HTTP.
- Exposure is controlled by `management.endpoints.web.exposure.include` / `exclude`; the default HTTP exposure is intentionally small (health, and info when configured). Confirm the default in the installed version.
- Enablement is separate from exposure: an endpoint can be enabled but not exposed. The `shutdown` endpoint is disabled by default and must be explicitly enabled and secured.
- Move management traffic off the application port with `management.server.port` and bind it to an internal interface where the platform allows it.

| Endpoint | Reveals / does | Guidance |
|---|---|---|
| `health` | Aggregate health, optional details | Safe to expose; control detail level |
| `info` | Build/git/custom info | Expose curated values only |
| `metrics`, `prometheus` | Metric names and scrape | Internal or authenticated |
| `loggers` | Read and change log levels at runtime | Authenticated; changing levels is a write |
| `env`, `configprops` | Environment and configuration, potentially secrets | Never public; sanitize and authorize |
| `beans`, `mappings` | Wiring and routes | Internal only |
| `threaddump`, `heapdump` | Process internals, heap can contain secrets | Internal, authorized, and treated as sensitive |
| `sessions` | Session store contents | Authenticated, often disabled |
| `shutdown` | Stops the application | Disabled by default; keep it that way or gate it hard |

## Health groups

- The aggregate `/actuator/health` reports UP/DOWN from the health contributors.
- `management.endpoint.health.show-details` (`never`, `when-authorized`, `always`) and `show-components` decide how much is revealed. `always` can leak dependency names and error messages to anonymous callers.
- **Liveness** = can this process make progress. Include only internal checks (deadlock, fatal state). Never a database, broker or remote call.
- **Readiness** = can this instance serve traffic. Include dependencies the request path cannot work without. Leave optional dependencies out, or model them as a degraded state rather than DOWN.
- Probe groups are `liveness` and `readiness`. They are enabled automatically on Kubernetes and can be enabled elsewhere with `management.endpoint.health.probes.enabled=true`. Group membership is configurable with `management.endpoint.health.group.<name>.include`/`exclude`.
- Startup probes (if the platform supports them) cover slow initialization; do not stretch liveness to cover startup.

## Custom indicators

- Implement `HealthIndicator` (or `ReactiveHealthIndicator`) and let it be discovered as a bean; name it after the dependency, not the team.
- Keep an indicator fast and bounded: a health check that blocks for the full connection timeout makes the probe useless. Use a short timeout and a cached result where appropriate.
- Report detail through `Health.up().withDetail(...)`, but do not put secrets, connection strings or stack traces in details.
- A custom indicator that always returns UP is worse than none; test the DOWN path.

## Security boundary

- Actuator endpoints are a management surface. In a servlet app, the Spring Security filter chain governs them; define a dedicated chain with `EndpointRequest` matchers, ordered before the application chain, and authorize everything except health (and only the liveness/readiness if the platform needs them anonymously).
- Never rely on obscurity (a non-default path) as the control. A path change is a delay, not authorization.
- In a reactive app the same idea applies to the WebFlux security configuration.

## Verification

- `curl` the probe endpoints and confirm liveness stays UP while readiness flips when a required dependency is stopped.
- Confirm the sensitive endpoints return 401/403 to an untrusted caller.
- Confirm `show-details` output contains no secret or connection string.
