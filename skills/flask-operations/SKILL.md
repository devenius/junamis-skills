---
name: flask-operations
description: "Use for taking a Flask app to production and keeping it there: choosing a WSGI server (Gunicorn, Waitress) and worker model, sizing workers and timeouts, handling proxy headers safely, separating configuration per environment, structuring logs, defining liveness and readiness checks, building containers, running migrations during deploy, and planning rollback. Part of the Flask family; it does not cover app composition, sessions/CSRF or ORM design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: flask
  category: backend
  kind: capability
---

# Flask operations

## Purpose and activation

Flask ships a WSGI application, not a production server. This skill owns the gap between `flask run` and a reliable deployment: a real WSGI server, a deliberate worker model, trustworthy proxy handling, environment-specific configuration, useful logs, health endpoints, a reproducible container, safe schema changes at deploy time, and a rollback that preserves data.

The outcome is a deployment plan with measured evidence: the exact server command, worker math tied to a dependency limit, the proxy hop count, the config source per environment, the health-check semantics, the migration step and its rollback, and the checks that were actually run.

Activate when:

- choosing or tuning Gunicorn/Waitress workers, threads, timeouts or worker class;
- the app is behind nginx, a load balancer or a container ingress and redirects/scheme are wrong;
- config or secrets differ per environment and risk leaking between them;
- logs are unstructured, missing a request id, or sent to the wrong place;
- adding liveness/readiness checks, a container image or a process manager;
- running migrations as part of a deploy, or planning rollback;
- the app is served by the development server or `flask run` outside development.

Version anchor, verified on 2026-12-08: Flask 3.1.3 (2026-02-18) and Werkzeug 3.1.9 (2026-09-27) require Python `>=3.9`. Gunicorn 27.0.1 (2026-11-12) requires Python `>=3.10`; Waitress 3.0.2 (2024-11-16) supports Python 3.9+. Python 3.15.2 is the latest stable interpreter. Discover the project's installed set before relying on any option.

## When not to use

- **Factory order, blueprint boundaries, extension wiring or context errors**: use `flask-architecture`.
- **Session cookies, CSRF, login, validation, ORM session scope or migration content**: use `flask-security-data`; this skill owns when/how a migration runs in a deploy, not what it changes.
- **A single local test or route change**: stay in `flask`.
- **Generic container, CI/CD or cloud platform work**: use `devops-deployment`, `devops-ci-cd` or `devops-environments`.
- **Live outage**: use `reliability-incident-response`; rollback mechanics in `reliability-rollback`.
- **Python packaging mechanics**: use `python-packaging`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | Flask, Werkzeug, Python, WSGI server, Gunicorn/Waitress, Alembic/Flask-Migrate |
| Entry point | `wsgi.py` or factory expression used by the server; whether it creates the app at import |
| Server | Gunicorn/Waitress/uWSGI/mod_wsgi; command line, config file, worker class, workers, threads, timeout, max requests |
| Proxy | What sits in front; trusted proxy addresses; `ProxyFix` x_for/x_proto/x_host/x_port; `TRUSTED_HOSTS` |
| Config | Environment variables, config files, instance folder, secret source, `DEBUG`/`TESTING` effective values |
| Logging | Handlers, level, destination (stdout/stderr), request id, access log, exception reporting |
| Health | Existing endpoints, what they check, liveness versus readiness semantics, timeouts |
| Data | Migration directory, `flask db` commands, backup and restore procedure, downgrade reality |
| Platform | Container base image, user, process manager, replica count, resource limits, rollout strategy |
| Acceptance | A load or concurrency observation, a health-check response, a migration rehearsal on a copy |

```bash
python -m flask --version
pip list | rg -i "flask|gunicorn|waitress|alembic|sqlalchemy"
rg -n "gunicorn|waitress|ProxyFix|TRUSTED_HOSTS|workers|timeout|health|readiness|liveness|flask db" .
sed -n '1,120p' Dockerfile 2>/dev/null; sed -n '1,120p' gunicorn.conf.py 2>/dev/null
```

Stop and report when the actual server command, proxy topology or database target cannot be established where the advice depends on it.

## Workflow

1. **Establish the deployment shape.** Record where the app runs, what terminates TLS, how many replicas and what the data store is. Read the real start command from a process manager, Procfile, Dockerfile or platform config, not from memory.
2. **Pin the runtime.** Record Flask, Werkzeug, Python, server and migration tool versions from the lockfile or image. Reject a plan that mixes a Python version the server does not support.
3. **Choose the server and worker model.** Use the table below. Compute workers from CPU and from the database/connection limit; choose a timeout above the slowest normal request.
4. **Make the edge trustworthy.** Configure proxy hops and trusted hosts for the known topology; verify scheme, host and client IP with a request, not by inspection.
5. **Separate configuration.** One source per environment, secrets injected, `DEBUG` and `TESTING` proven false in the deployed config, fail fast on a missing required value.
6. **Instrument.** Structured logs to stdout with a request id, access logs at the edge or server, and exception reporting. Never log secrets or full request bodies.
7. **Define health.** Liveness checks only the process; readiness checks critical dependencies with a short timeout. Keep them separate.
8. **Migrate deliberately.** Back up, run the migration once (not per worker), use expand/contract for destructive changes, and only then start the new code.
9. **Verify.** Start the real command, hit health, send a request through the proxy, force a worker recycle, and rehearse rollback on a copy.
10. **Report.** Give the command, versions, worker math, proxy hops, config source, evidence and residual risk.

### Server and worker selection

| Server | Use when | Constraints |
|---|---|---|
| Gunicorn | Linux/Unix, production WSGI, prefork workers | Python >=3.10 at 27.x; sync workers are one request at a time; gthread for I/O |
| Waitress | Windows, pure-Python, simple multi-threaded serving | Threads, not processes; no built-in TLS termination |
| uWSGI / mod_wsgi | Existing platform integration | Separate configuration and lifecycle; verify version |
| `flask run` | Local development only | Never production; debugger and reloader are unsafe |

Worker starting point: `(2 × CPU) + 1` sync workers is a heuristic, not a rule. Cap by database connections and memory: `workers × threads × pool size` must fit the database limit. A sync worker handles one request at a time; `gthread` helps I/O-bound apps; async Flask views still hold one worker per request.

## Correctness, security and operations

**Correctness.** Import the app with the exact server expression (`module:create_app()` versus `module:app`) and confirm it. A preload (`--preload`) shares one app across forked workers, which changes extension and connection-pool behavior; do not enable it by default. Set `max_requests` with jitter to bound leaks. Graceful timeouts must exceed request timeout plus shutdown.

**Security.** `ProxyFix` trusts headers; apply it only with the correct hop counts behind a known proxy, otherwise clients spoof scheme/host. Set `TRUSTED_HOSTS` to the real hostnames. Keep `DEBUG=False`; the debugger is remote code execution. Serve over HTTPS and set `SESSION_COOKIE_SECURE` (see `flask-security-data`). Do not bake secrets into images; inject at runtime. Run the container as a non-root user.

**Reliability.** Liveness must not depend on the database, or a database blip restarts every pod. Readiness may depend on it but needs a short timeout. Migrations must not run concurrently from every replica: use a one-shot job, an init container or a lock. A rolling deploy needs backward-compatible code during the overlap; expand/contract is the usual answer.

**Observability.** Log JSON to stdout, let the platform collect it, include request id, route, status, duration and user/tenant id where safe. Redact authorization headers, cookies and form fields. Emit metrics for request rate, errors and latency (RED) and for worker restarts and DB pool saturation.

**Version-dependent advice.** Gunicorn 27.0.1 rejects a `Transfer-Encoding` that does not end in `chunked` with 400 (27.0.0 breaking change). Waitress 3.0.2 fixed trusted-proxy header filtering. Flask 3.x has no `FLASK_ENV`; debug is a CLI flag. Werkzeug's development server is not a deployment target at any version.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Development server in production | Process command shows `flask run`/`app.run` | Replace with Gunicorn/Waitress; remove debugger |
| Worker oversubscription | DB "too many connections", memory pressure, OOM kills | Recompute workers × threads × pool; lower pool or add replicas |
| Proxy misconfiguration | Redirects to `http://` or internal host; wrong client IP | Correct `ProxyFix` hops and `TRUSTED_HOSTS`; test forged headers |
| Config leak between environments | `DEBUG`/`TESTING` true, wrong DB URL in deployed config | Fail-fast required values; print non-secret effective config at startup |
| Health check restart loop | Liveness depends on DB or a slow external call | Make liveness process-only; move dependency checks to readiness with timeouts |
| Migration blocks or fails mid-deploy | Long locks, partial schema, old and new code disagree | Back up first, expand/contract, run once, test downgrade on a copy |
| Unbounded logs or secret leakage | Logs contain cookies/tokens; disk fills | Redact, cap body logging, rotate or ship off-box |
| No rollback | Old image incompatible with new schema | Keep backward-compatible schema for one release; document data restore |

The detailed catalogue is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

```bash
python -m flask --version
# start the real command, for example:
gunicorn --config gunicorn.conf.py 'project:create_app()'
curl -fsS http://127.0.0.1:8000/healthz
curl -fsS http://127.0.0.1:8000/readyz
flask --app project:create_app db upgrade --sql   # inspect, do not apply
```

Add task-specific evidence:

- a request through the proxy showing correct scheme, host and client IP;
- worker count and DB connection math with the limit it respects;
- a forced worker recycle or `max_requests` observation;
- a config dump (non-secret) proving `DEBUG`/`TESTING` are false;
- a migration rehearsal up/down/up on a copy with row counts;
- the rollback command and its verified result.

Complete when versions are recorded, the real server command is known, worker and proxy decisions are justified, health semantics are separate, the migration and rollback are rehearsed on a copy, and every unrun check (load test, real platform, production data) is labeled residual risk.

## Related first-party skills

- `flask` and the other capabilities `flask-architecture`, `flask-security-data` — load for app structure or request security.
- `python`, `python-packaging`, `python-concurrency` — interpreter, packaging and worker/thread semantics.
- `devops-deployment`, `devops-ci-cd`, `devops-environments`, `devops-infrastructure` — generic deployment practice.
- `observability`, `observability-logging`, `observability-metrics` — logs, metrics and tracing.
- `database-migrations`, `database-transactions`, `sqlalchemy-migrations` — migration safety; this skill owns deploy timing.
- `reliability-rollback`, `reliability-incident-response`, `reliability-disaster-recovery` (planned) — rollback and failure handling.
- `security-secrets`, `security-web-security` — secret handling and web hardening.
- `testing-load`, `testing-integration` when verification needs load or integration tests.

## External recommendations

None. This skill relies on official Flask, Werkzeug, Gunicorn, Waitress and Alembic documentation plus the first-party skills above; no external skill is installed, bundled or required. First-party fallback: this skill and its references.

## Sources

- Flask, *Deploying to Production* (development server is not production; WSGI servers; reverse proxy). https://flask.palletsprojects.com/en/stable/deploying/ — accessed 2026-12-08.
- Flask, *Tell Flask it is Behind a Proxy* (`ProxyFix`). https://flask.palletsprojects.com/en/stable/deploying/proxy_fix/ — accessed 2026-12-08.
- Flask, *Configuration Handling* (`TRUSTED_HOSTS`, debug, environment loading). https://flask.palletsprojects.com/en/stable/config/ — accessed 2026-12-08.
- Flask, *Command Line Interface* (`--app`, `--debug`, custom commands). https://flask.palletsprojects.com/en/stable/cli/ — accessed 2026-12-08.
- Flask, *Changes* (3.1.3, 2026-02-18; 3.2.0 unreleased). https://flask.palletsprojects.com/en/stable/changes/ — accessed 2026-12-08.
- Werkzeug, *Changes* (3.1.9, 2026-09-27). https://werkzeug.palletsprojects.com/en/stable/changes/ — accessed 2026-12-08.
- Gunicorn, *Changelog* (27.0.1, 2026-11-12; 27.0.0 breaking change). https://gunicorn.org/news/ and https://pypi.org/project/gunicorn/ — accessed 2026-12-08.
- Waitress, PyPI (3.0.2, 2024-11-16; trusted-proxy header fix). https://pypi.org/project/waitress/ — accessed 2026-12-08.
- Alembic, PyPI (1.20.1). https://pypi.org/project/alembic/ and https://alembic.sqlalchemy.org/ — accessed 2026-12-08.
- Python.org, *Downloads* (3.15.2, 2026-10-25). https://www.python.org/downloads/ — accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [WSGI serving](references/wsgi-serving.md) | Choosing Gunicorn/Waitress, worker class, worker count, timeout or preload |
| [Configuration and environments](references/configuration-and-environments.md) | Separating env config, secrets, debug/test flags and startup validation |
| [Deployment and health](references/deployment-and-health.md) | Proxies, containers, health checks, migrations at deploy and rollback |
| [Failure modes](references/failure-modes.md) | A production symptom needs a cause and a recovery path |
| [Sources](references/sources.md) | Confirming the version or page behind a claim |
