---
name: flask
description: "Use for broad or mixed Flask work: discovering the installed Flask, Werkzeug, Python, extension and WSGI-server versions; deciding between a module-level app and an application factory; composing blueprints; handling configuration and application/request contexts; shaping JSON responses and error handlers; and selecting among the Flask capabilities. Entry point to the Flask family; it does not replace Python language, API design, database, authentication or deployment skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: flask
  category: backend
  kind: framework
---

# Flask

## Purpose and activation

Flask is a small WSGI framework whose behavior is assembled from Flask, Werkzeug (routing, request/response, test client, development server), Jinja (templates), Click (CLI), ItsDangerous (signed cookies) and Blinker (signals). Most production defects come from the seams: an app object created at import time, extension state bound to one app, configuration read too late, a context used outside its lifetime, or an HTML error page returned to a JSON client.

The outcome is a runnable, testable Flask application with recorded versions, an explicit composition, correct context use and evidence from the paths that usually break: unknown route, wrong method, invalid input, denied access and a request issued through the test client.

Activate when:

- the request names Flask but the concern is not yet narrow ("make our Flask app production-ready", "our Flask tests fail");
- app construction, blueprints, configuration, contexts, extensions, error handling and testing interact;
- a change may cross into architecture, security/data or operations and must be routed;
- an upgrade changes Flask, Werkzeug or Python assumptions;
- the same symptom could come from application code, extension wiring, worker model or proxy configuration.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a single route or a single cookie flag.

Version anchor, verified on 2026-12-08: Flask 3.1.3 was released 2026-02-18, and Werkzeug 3.1.9 was released 2026-09-27. Both declare Python `>=3.9` on PyPI. Python 3.15.3 is the latest stable interpreter (2026-12-08); Python 3.10 reached end of life on 2026-10-01. Flask 3.2.0 is unreleased on `main` and its changelog says it will drop Python 3.9 and 3.10. These are orientation points, not the project's versions; always discover the installed set.

## When not to use

- **Application layering, factories, blueprint boundaries, extension isolation or test seams only**: use `flask-architecture`.
- **WSGI server, workers, proxy handling, logging, health checks, containers, migrations at deploy or rollback only**: use `flask-operations`.
- **Sessions, CSRF, validation, ORM transaction scope, authentication/authorization boundaries, uploads or secrets only**: use `flask-security-data`.
- **Python language, packaging, typing or virtual environments**: use `python`, `python-language` or `python-packaging`; apply this family's method and record the gap.
- **Generic HTTP API contract or resource design**: use `backend-http-api` or `api-design`; Flask implements a contract it does not define.
- **ORM query shape, schema design or migrations in depth**: use `sqlalchemy`, `database`, `database-migrations` or `database-transactions`.
- **A peer framework project**: a Django or FastAPI task belongs to `django*` or `fastapi*`; do not translate it into Flask idioms.
- **A live incident**: stabilize and roll back with `reliability-incident-response` first.

## Project discovery

Record evidence; a tutorial-shaped memory of "a typical Flask app" is not evidence. Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Interpreter and packages | `python -V`; installed Flask, Werkzeug, Jinja, Click, ItsDangerous, Blinker and extension versions from the environment or lockfile |
| Application object | `app = Flask(__name__)` at import time or `create_app()`; module path used by `flask`/the WSGI server; `--app` or `FLASK_APP` |
| Composition | Blueprints, prefixes, nesting, registration order, `before_request`/`after_request`/teardown hooks and error handlers |
| Configuration | Defaults, config classes or files, `from_prefixed_env`, instance folder, `.env`/`.flaskenv`, and where `SECRET_KEY` comes from |
| Contexts | Where `current_app`, `g`, `request` and `session` are used; anything that touches them outside a request or CLI command |
| Routing | `flask routes` output, converters, strict slashes, methods, `url_for` endpoints and trailing-slash behavior |
| Extensions | Each `init_app` call, extension object location and whether it is bound to a global app |
| Serving | Development server versus a WSGI server, proxy headers, static-file responsibility and worker model |
| Quality gates | The exact formatter, type-check, test and smoke commands CI runs, and whether they use the factory |
| Acceptance | One observable check per change: a failing test, a request/response pair, a route-table diff or an import-safety check |

Read-only discovery commands (run in the project environment; if no interpreter is available, report "not run"):

```bash
python -V
python -m flask --version
flask --app <module> routes
python - <<'PY'
from importlib.metadata import version
for name in ("flask", "werkzeug", "jinja2", "click", "itsdangerous", "blinker"):
    try:
        print(name, version(name))
    except Exception:
        print(name, "not installed")
PY
rg -n "Flask\(|create_app|Blueprint\(|init_app|from_prefixed_env|app.config|app_context|test_client" .
```

If the interpreter, the app entrypoint or the installed Flask major cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: which caller must complete which task, and how success is observed.
2. **Inventory the runtime.** Complete the discovery table and record Flask, Werkzeug, Python and extension versions. Confirm the Flask major before using any CLI or config idiom.
3. **Trace one request.** Follow a representative request from URL matching through `before_request`, the view, `after_request`, error handling and teardown. Mark where contexts are active.
4. **Classify the change.** Decide whether it is structure (`flask-architecture`), trust and data (`flask-security-data`) or serving/verification (`flask-operations`). Name the siblings deliberately not loaded.
5. **Choose the composition.** Prefer the smallest change that preserves existing URLs and entrypoints. Use the tables below for app shape and child selection.
6. **Implement one vertical slice.** One route or one blueprint, an explicit response shape, one error mapping and a test that exercises success plus one failure.
7. **Check the boundaries.** No import-time app creation; no extension bound to one app; no context object escaping the request; no debugger in a deployed environment.
8. **Verify and report.** Run the project's tests and a test-client request; report versions, route table, checks run and anything not exercised.

### Child selection

All three children are ready and independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `flask-architecture` | Factory order, blueprint boundaries, contexts, extension lifecycle, hooks, CLI entry points or test seams dominate | The problem is a cookie, a query or a server process | `flask`, `flask-operations` |
| `flask-security-data` | Sessions/CSRF, login/session protection, validation, SQLAlchemy session scope, migrations, uploads or secrets dominate | Only the framework skeleton or deployment is in question | `authentication-*`, `sqlalchemy`, `database-*` |
| `flask-operations` | WSGI server, workers, proxy headers, config per environment, logging, health checks, containers or deploy-time migrations dominate | A single unit test or route change is the whole task | `devops-deployment`, `flask-architecture` |

Cross-domain peers: use `python*` for language mechanics, `django*` and `fastapi*` only when comparing or migrating frameworks, and `database*`/`sqlalchemy*` for persistence. The family owns Flask adaptations, not a copy of those domains.

### Application composition

| Choice | Use when | Costs and constraints |
|---|---|---|
| Module-level `app = Flask(__name__)` | One deployment shape, tiny prototype, scripts that need an app object | Import-time side effects run in tests, CLI and every worker; extensions bind to one app |
| `create_app(config=None) -> Flask` factory | Tests need different settings, multiple deployments share code, or startup must validate configuration | The `flask` command and WSGI server must be told the factory; `flask --app module:create_app` |
| Single `app.py` | Genuinely small service | Becomes a merge conflict and circular-import source as routes grow |
| Blueprints per surface, registered in the factory | More than one bounded area (public, API, admin) or team | Prefixes and endpoint names must be explicit to avoid collisions |
| Nested blueprints | A parent area has independent sub-areas | Endpoint names become dotted; 404/405 handlers on blueprints have limits |

## Correctness, security and operations

**Correctness.** A `Blueprint` name does not change the URL, only the endpoint prefix; registering two blueprints under the same name raises `ValueError`, and two view functions claiming the same endpoint raise `AssertionError`; Flask does not silently pick one. A silent shadow appears only when you deliberately register with `name=` or when nested endpoint names coincide. A trailing slash on a rule makes it a branch: `/projects/` redirects `/projects` to it, while `/about` returns 404 for `/about/`. Flask adds `HEAD` when `GET` exists and an automatic `OPTIONS` response; `PROVIDE_AUTOMATIC_OPTIONS` (3.1+) can change the default. Returning a dict or list produces JSON; returning a string produces `text/html`; a `(body, status, headers)` tuple overrides defaults.

**Contexts.** A request pushes a request context, which pushes an application context; both are popped at the end, running `teardown_request` then `teardown_appcontext` even after an unhandled exception. `g` lives with the application context and is not a place to keep data between requests. Use `with app.app_context()` in scripts and CLI work, and `with app.test_request_context(...)` in tests that call context-dependent functions. Context locals are per worker (thread, process or task); never hand `request` or `current_app` to another thread.

**Security.** Set `SECRET_KEY` from the environment, never in the repository; a per-worker random key breaks sessions and CSRF. Keep `DEBUG` off outside development: the Werkzeug debugger allows arbitrary code execution. `TRUSTED_HOSTS` (3.1+) validates the `Host` header, and `ProxyFix` must only trust a known number of proxies. Jinja autoescaping protects templates, but not unquoted attributes, `Markup` on user data, or `javascript:` URLs. `MAX_CONTENT_LENGTH`, `MAX_FORM_MEMORY_SIZE` and `MAX_FORM_PARTS` bound request resources but do not replace server or gateway limits.

**Operations.** The development server is not for production; serve the WSGI app with Gunicorn or Waitress (see `flask-operations`). Every worker imports the app, so module-level state multiplies by worker count. Async views require `flask[async]` (asgiref) and still occupy one worker per request; they are not a concurrency upgrade. `flask run --debug` enables the debugger and reloader; there is no `FLASK_ENV` development/production switch since Flask 2.3.

**Version-dependent advice.** Flask 2.3 removed `FLASK_ENV`, `ENV`, `app.env`, `before_first_request`, `json_encoder`/`json_decoder` and the old JSON config keys; Flask 3.0 removed previously deprecated APIs and requires Werkzeug 3.0. Flask 3.1 requires Werkzeug 3.1 and added `TRUSTED_HOSTS`, `SECRET_KEY_FALLBACKS`, `SESSION_COOKIE_PARTITIONED`, `MAX_FORM_MEMORY_SIZE` and `MAX_FORM_PARTS`. Werkzeug 3.1 raised the default non-file form field limit to 500 kB. Confirm each behavior against the installed versions before quoting it.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Import-time app creation | `flask routes` or a test import creates an app and binds extensions before config | Move construction into `create_app`, extensions to `init_app`, and register blueprints after config |
| Circular imports | Startup fails or routes are partially registered | Move shared objects to an extensions module; import inside the factory |
| Context leakage | `RuntimeError: Working outside of application context` or request context | Push the right context in scripts/tests, or pass plain data across the boundary |
| Blueprint endpoint collision | `flask routes` shows one endpoint shadowing another; `url_for` returns the wrong URL | Give blueprints distinct names and prefixes |
| Hook ordering surprise | `before_request` returns a response and skips the view; `after_request` sees a replaced body | Document and test the order; keep hooks small |
| Debug leakage | `DEBUG=True` or the interactive debugger reachable in a deployed environment | Force debug off outside development; return generic errors and log details |
| Proxy header trust | Forged `X-Forwarded-*` changes scheme/host or redirects | Configure `ProxyFix` hop counts only behind a known proxy; set `TRUSTED_HOSTS` |
| Secret mishandling | `SECRET_KEY` in git or regenerated per worker | Load from a secret store; use `SECRET_KEY_FALLBACKS` for rotation |

The diagnostic catalogue with detection commands and recovery evidence is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
python -m flask --version
flask --app <module> routes
pytest -q
```

Add task-specific evidence, adjusted to the project:

- a test-client request for success, a 404, a 405 and a 400;
- an import in a clean process that does not create an app or bind extensions;
- a route-parity check before and after a refactor (`flask routes` diff);
- two app instances with different config proving extension isolation;
- a request with a forged `Host`/`X-Forwarded-*` header when proxy or host handling changed.

Complete when:

- interpreter, Flask, Werkzeug and extension versions are recorded with evidence;
- the app object, factory/blueprint composition, config sources and context ownership are mapped;
- one request path was traced end to end, including a failure and a denial;
- the owning child and deliberately unloaded siblings are named;
- response and error shapes are explicit and tested;
- checks that ran are reported with their result, and unrun checks are labeled;
- multi-worker, proxy and production-server behavior that was not exercised is listed as residual risk.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children, all ready: `flask-architecture`, `flask-security-data`, `flask-operations` — select with the table above.
- `python`, `python-language`, `python-packaging`, `python-concurrency` — language, packaging, typing and async/thread mechanics.
- Peers, not dependencies: `django`, `django-architecture`, `django-api`, `django-security`, `django-deployment`, `fastapi`, `fastapi-api`, `fastapi-security`, `fastapi-testing-deployment` — compare or migrate deliberately.
- `backend`, `backend-architecture`, `backend-http-api`, `backend-validation`, `backend-data-access`, `backend-configuration`, `backend-testing` — framework-neutral service context.
- `sqlalchemy`, `sqlalchemy-models`, `sqlalchemy-migrations`, `database`, `database-migrations`, `database-transactions` — persistence consumed by `flask-security-data`.
- `authentication`, `authentication-sessions`, `authentication-authorization`, `security`, `security-secrets`, `security-web-security` — identity, policy and abuse cases.
- `testing`, `testing-integration`, `devops-deployment`, `observability`, `observability-logging`, `reliability-incident-response`, `reliability-rollback` — verification, deployment and failure handling.
- `api-design`, `frontend` and `html-css` when the contract or templates, rather than Flask mechanics, are the task.

## External recommendations

None. This skill relies on official Flask, Werkzeug, Jinja, Click, ItsDangerous and Blinker documentation plus the first-party skills above; no external skill is installed, bundled, required or implied. First-party fallback: this family, its references and the selected child.

## Sources

- Flask, *Changes* (3.1.3, 2026-02-18; 3.1.0, 2024-11-13; 3.0.0, 2023-09-30; 2.3.0, 2023-04-25; 2.2.0, 2022-08-01). https://flask.palletsprojects.com/en/stable/changes/ — accessed 2026-12-08.
- Flask, *Installation* (supports Python 3.9 and newer). https://flask.palletsprojects.com/en/stable/installation/ — accessed 2026-12-08.
- Flask, *Quickstart* (routing, converters, trailing slashes, responses, sessions, context locals). https://flask.palletsprojects.com/en/stable/quickstart/ — accessed 2026-12-08.
- Flask, *Application Factories*. https://flask.palletsprojects.com/en/stable/patterns/appfactories/ — accessed 2026-12-08.
- Flask, *Modular Applications with Blueprints*. https://flask.palletsprojects.com/en/stable/blueprints/ — accessed 2026-12-08.
- Flask, *The Application Context* and *The Request Context*. https://flask.palletsprojects.com/en/stable/appcontext/ and https://flask.palletsprojects.com/en/stable/reqcontext/ — accessed 2026-12-08.
- Flask, *Configuration Handling* (`TRUSTED_HOSTS`, `SECRET_KEY_FALLBACKS`, `SESSION_COOKIE_*`, `MAX_FORM_*`, `from_prefixed_env`). https://flask.palletsprojects.com/en/stable/config/ — accessed 2026-12-08.
- Flask, *Handling Application Errors* and *Security Considerations*. https://flask.palletsprojects.com/en/stable/errorhandling/ and https://flask.palletsprojects.com/en/stable/web-security/ — accessed 2026-12-08.
- Flask, *Testing Flask Applications* and *Using async and await*. https://flask.palletsprojects.com/en/stable/testing/ and https://flask.palletsprojects.com/en/stable/async-await/ — accessed 2026-12-08.
- Flask, *Command Line Interface* and *Deploying to Production*. https://flask.palletsprojects.com/en/stable/cli/ and https://flask.palletsprojects.com/en/stable/deploying/ — accessed 2026-12-08.
- Werkzeug, *Changes* (3.1.9, 2026-09-27; 3.1.0, 2024-10-31; 3.0.0, 2023-09-30). https://werkzeug.palletsprojects.com/en/stable/changes/ — accessed 2026-12-08.
- PyPI JSON API, checked 2026-12-08: Flask 3.1.3 (`requires_python >=3.9`), Werkzeug 3.1.9 (`requires_python >=3.9`).
- Python.org, *Download Python* and *Python 3.15.3 release* (3.15.3, 2026-12-08; 3.10 end of life 2026-10-01). https://www.python.org/downloads/ and https://www.python.org/downloads/release/python-3153/ — accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [App structure](references/app-structure.md) | Choosing factory versus module-level app, laying out blueprints, or deciding which child owns a change |
| [Routing and errors](references/routing-and-errors.md) | Designing URL rules, converters, trailing slashes, response shapes or JSON error handlers |
| [Configuration and contexts](references/configuration-and-contexts.md) | Loading config, placing secrets, or diagnosing application/request context lifetime |
| [Failure modes](references/failure-modes.md) | A Flask symptom needs a cause, a detection command and a safe recovery path |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim, or recording review evidence |
