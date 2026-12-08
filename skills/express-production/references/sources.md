# Sources and version notes

Load this when a production claim depends on the Express or Node.js version, or when recording what was verified.

## Version anchors (checked 2026-12-08)

| Component | Anchor | Note |
|---|---|---|
| Express 5 | 5.3.0 (2026-10-09) | `latest`; Node 18+. |
| Express 4 | 4.22.3 (2026-09-14) | `latest-4`. |
| Node.js 26 | 26.14.0 (2026-11-30) | Active LTS; support to 2029-04-30. |
| Node.js 24 | 24.23.0 | Maintenance LTS. |
| Node.js 22 | 22.23.5 | Maintenance LTS. |

The authoring environment is Node 26.14.0. The project's runtime is whatever the lockfile, `engines` and container image say.

## Sources consulted (opened 2026-12-08)

| Source | Used for |
|---|---|
| Express, *Performance best practices* | `NODE_ENV`, clusters, reverse proxy, logging, worker threads, sync functions. |
| Express, *Health checks and graceful shutdown* | `SIGTERM`, `server.close`, liveness vs readiness. |
| Express, *Security best practices* | Only the operational parts (sessions, environment, dependencies). |
| Express 5, *Error handling* | Default handler, `headersSent`. |
| Express release v5.3.0 | Release date. |
| Node.js Release Working Group | LTS lines and support windows. |
| Node.js releases overview | Version status. |

## Version-sensitive advice

| Advice | Check |
|---|---|
| `server.closeIdleConnections` / `closeAllConnections` | Availability depends on the Node.js major |
| Default `headersTimeout`/`requestTimeout`/`keepAliveTimeout` | Node.js major |
| `app.listen` error callback | Express 5 passes errors; Express 4 throws |
| Async error handling in tests | Express major |
| Worker-thread and cluster APIs | Node.js major |

Do not state a timeout default from memory; cite the installed Node.js documentation or mark it unknown.

## What does not count as evidence

- A benchmark from different hardware or with different payloads.
- A shutdown that was read but never exercised.
- A "ready" claim without probe transitions observed.
- A log review that did not search for a token value.
- A test suite that left handles open.

## Recording a review

```text
Skill: express-production
Versions: <express, node, test runner, http client>
Process model: <single | cluster | pm2 | replicas: N>
Lifecycle: <startup order> / <shutdown order, deadline>
Health: <live path, ready path, dependency checks>
Logging: <logger, redaction fields, correlation>
State: <shared stores or stateless>
Evidence: <shutdown test, health test, HTTP suite, load method>
Not verified: <platform behavior, capacity>
```
