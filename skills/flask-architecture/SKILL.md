---
name: flask-architecture
description: "Use when structuring a Flask application so configuration, routing, contexts and extensions compose without import cycles: designing create_app() factories and their ordering, splitting blueprints and their boundaries, initialising extensions per app, using application and request contexts correctly, registering hooks and error handlers, adding CLI entry points, and building test seams. Part of the Flask family; it does not cover deployment, sessions/CSRF or ORM query design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: flask
  category: backend
  kind: capability
---

# Flask architecture

## Purpose and activation

This skill owns the composition of a Flask application: how the app object is built, how blueprints and extensions attach to it, how contexts bound each unit of work, and how tests construct isolated instances. The typical defect is not a missing feature but a structural shortcut: an app created at import time, an extension bound to one app, a context object stored somewhere long-lived, or two blueprints fighting over one endpoint name.

The outcome is an importable, testable Flask app whose factory order, blueprint map, extension ownership and context lifetimes are explicit and evidenced by a route map and a test run.

Activate when:

- a module-level `app` must become a factory without changing URLs;
- tests fail with "working outside of application context" only for some tests;
- two blueprints collide on endpoint names or `url_for` resolves to the wrong view;
- an extension is initialised twice, at import, or bound to the wrong app;
- `before_request`/`after_request`/teardown ordering causes a surprise;
- CLI discovery, `flask --app`, or an app-per-test-session design is the task.

Version anchor, verified on 2026-12-08: Flask 3.1.3 (released 2026-02-18) and Werkzeug 3.1.9 (2026-09-27) both require Python `>=3.9`; Flask 3.2.0 is unreleased and will drop 3.9/3.10. Contexts use `contextvars` since Flask 2.2, and the legacy context stack objects are gone. Always discover the installed versions.

## When not to use

- **Serving, workers, proxy headers, logging, health checks or containers**: use `flask-operations`.
- **Sessions, CSRF, login, authorization, validation, ORM session scope or migrations**: use `flask-security-data` (with `authentication-*`, `sqlalchemy`, `database-*`).
- **A single route, response or error page in an otherwise sound app**: stay in `flask`.
- **SQLAlchemy model or query design**: use `sqlalchemy`, `sqlalchemy-models` or `database`.
- **Generic backend layering independent of Flask**: use `backend-architecture`.
- **Python packaging, typing or async mechanics**: use `python`, `python-language` or `python-concurrency`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | Flask, Werkzeug, Python and every extension from the environment or lockfile (`python -m flask --version`, `pip list`) |
| Entry point | `wsgi.py`/`app.py`, `create_app`, `flask --app` value, `FLASK_APP`, server command |
| Factory order | The exact sequence: config, logging, extensions, blueprints, hooks, CLI, error handlers |
| Extension objects | Where each is constructed, where `init_app` is called, whether any binds at import |
| Blueprints | Module, name, prefix, nesting, registration order and endpoint names |
| Config | Classes/files, environment variables, instance folder, test overrides |
| Contexts | Uses of `current_app`, `g`, `request`, `session`; manual `app_context()`/`test_request_context()` |
| Hooks | `before_request`, `after_request`, `teardown_request`, `teardown_appcontext`, `before_app_request` on blueprints |
| Tests | `conftest.py` fixtures, app scope, config isolation, DB cleanup |
| Acceptance | A route-map diff, a failing-then-passing test, or two app instances proving isolation |

```bash
python -m flask --version
flask --app <module> routes
rg -n "create_app|init_app|Blueprint\(|app_context|test_request_context|before_request|teardown" .
sed -n '1,200p' tests/conftest.py
```

Stop and report if the factory or extension ownership cannot be established where the recommendation depends on it.

## Workflow

1. **Discover.** Read the entry point, factory, extension setup, blueprints, config files and `conftest.py`; record Flask and extension versions.
2. **Map composition.** Draw the factory order and note every module-level app, global extension instance or import-time side effect.
3. **Reproduce the failure.** Run the failing test or start with the target config; capture the exact context error, `app.url_map` entries or import traceback.
4. **Change one boundary.** Move initialisation into the factory, fix blueprint names/prefixes, or scope context use to the request. Never add global state to silence a context error.
5. **Verify routing and contexts.** Assert `url_for` for each affected endpoint, exercise a request through the test client, and run a CLI command that needs an app context.
6. **Check extension isolation.** Build two apps with different configs and confirm they do not share extension state or database bindings.
7. **Report.** State the factory/blueprint changes, the endpoint map evidence, the test command and result, and any extension whose behavior was not verified.

### Decision points

- **One app or many?** Many when tests need distinct config, when several deployments share code, or when a script needs a configured app; otherwise keep it simple.
- **Blueprint or plain module?** A blueprint when the area has its own prefix, templates, hooks or CLI group; a plain module when it is only helper functions.
- **App-level or blueprint-level hook?** Blueprint hooks only run for that blueprint's routes; `before_app_request` runs for all requests.
- **Factory-time or request-time config?** Read config in the factory for wiring, in the view for values that could change per deployment; avoid import-time reads.
- **Context in a script?** Push `app.app_context()` explicitly; never import a global app to get one.

## Correctness, security and operations

**Correctness.** The factory must be deterministic and side-effect free at import. Register blueprints after configuration and extension init. Endpoint names are global across the app: `bp.view` from `Blueprint("bp", ...)`; two blueprints named `admin` collide even under different prefixes. A blueprint's `before_app_request` runs for every request, not only its own routes. `before_request` returning a non-`None` value short-circuits the view. `after_request` functions run in reverse registration order and only for requests that produced a response; `teardown_request` runs even on exceptions. `g` is per application context; do not use it as a cross-request cache.

**Contexts.** A request pushes a request context, which pushes an app context if needed. `current_app` and `request` are proxies; resolve `_get_current_object()` before passing them to a signal or another thread. In tests, the test client gives full dispatch; `test_request_context` does not run `before_request` unless `app.preprocess_request()` is called. Use `with app.app_context()` for scripts, CLI commands and extension work that needs config or a DB session.

**Security.** Keep `SECRET_KEY` out of code and stable across workers; a random per-process key breaks sessions and CSRF. `DEBUG` must be off outside development. Do not disable CSRF or context checks to make tests pass. Do not change session config, secret keys or database binds in a shared environment without a rollback plan.

**Operations.** An extension object holds app-specific state internally after `init_app`; a second `init_app` on the same app duplicates handlers or pools. Each worker imports and builds its own app, so pools and caches multiply by worker count. Background work must not capture request-scoped objects; use a task queue and pass plain data.

**Version-dependent advice.** Flask 2.3 removed `before_first_request`, `FLASK_ENV` and the deprecated context-stack objects; Flask 3.0 removed the remaining deprecated APIs and requires Werkzeug 3.0; Flask 3.1 requires Werkzeug 3.1. Confirm against the installed version before using any API.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Module-level app | Import creates an app and binds extensions before config | Move construction into `create_app`; `init_app` for extensions; register after config |
| Context leakage | `current_app`/`g`/`request` stored on a long-lived object or used in a thread | Pass plain data across boundaries; push a context only at the entry point |
| Blueprint endpoint collision | `flask routes`/`app.url_map` shows one endpoint shadowing another | Distinct blueprint names and prefixes; assert `url_for` per endpoint |
| Hook-order surprise | `before_request` returns a response; `after_request` assumes the wrong body | Keep hooks small; document and test order |
| Extension double-init | Duplicate pools/handlers, or state shared between two apps | Call `init_app` once per app in the factory; test two configs |
| Test config leak | A test sees production settings or a previous test's DB | Per-test app fixture; `TESTING=True`; transactional cleanup |
| Import cycle | Startup error or partially registered routes | Extensions module; import inside the factory |

## Verification and completion criteria

```bash
python -m flask --version
flask --app <module> routes
pytest -q tests/test_<area>.py
python -c "from <module> import create_app; a=create_app(); b=create_app({'TESTING': True}); print(len(list(a.url_map.iter_rules())), len(list(b.url_map.iter_rules())))"
```

Add task-specific evidence:

- a route-map diff before/after with unchanged URLs;
- `url_for` assertions for every renamed or moved endpoint;
- a test that pushes `app_context` explicitly for DB work;
- two app instances with different config showing isolated extension state;
- a CLI command invoked through `app.test_cli_runner()`.

Complete when versions are recorded, factory order and endpoint map are shown, the original failure is reproduced and then passes, extension isolation is demonstrated, and unrun checks (real workers, production config) are listed as residual risk.

## Related first-party skills

- `flask` — framework entry point and version discovery; load it when the task is broader than composition.
- `flask-security-data` and `flask-operations` — the other capabilities; hand off when trust/data or serving dominates.
- `python`, `python-language`, `python-packaging`, `python-concurrency` — language, packaging and threading/async mechanics.
- `sqlalchemy`, `sqlalchemy-models`, `database`, `database-migrations` — persistence initialised by the factory.
- `backend`, `backend-architecture`, `backend-http-api`, `backend-testing` — framework-neutral service and test design.
- `authentication`, `authentication-sessions`, `authentication-authorization` — login/session flows wired through extensions.
- `testing`, `testing-integration` — broader test strategy.
- `devops-deployment`, `observability-logging` when the question becomes deployment or logging.

## External recommendations

None. Application composition is framework-defined; no optional external skill is required. First-party fallback: this skill, `flask` and its references.

## Sources

- Flask, *Application Factories* (extensions unbound, `init_app`, `flask --app`). https://flask.palletsprojects.com/en/stable/patterns/appfactories/ — accessed 2026-12-08.
- Flask, *Modular Applications with Blueprints* (prefixes, nesting, templates/static, error-handler limits). https://flask.palletsprojects.com/en/stable/blueprints/ — accessed 2026-12-08.
- Flask, *The Application Context* and *The Request Context* (lifetime, teardown, proxies). https://flask.palletsprojects.com/en/stable/appcontext/ and https://flask.palletsprojects.com/en/stable/reqcontext/ — accessed 2026-12-08.
- Flask, *Testing Flask Applications* (fixtures, client, CLI runner, contexts). https://flask.palletsprojects.com/en/stable/testing/ — accessed 2026-12-08.
- Flask, *Configuration Handling* (precedence, debug, instance folder). https://flask.palletsprojects.com/en/stable/config/ — accessed 2026-12-08.
- Flask, *Changes* (3.1.3, 2026-02-18; 3.1.0; 3.0.0; 2.3.0; 2.2.0; 3.2.0 unreleased). https://flask.palletsprojects.com/en/stable/changes/ — accessed 2026-12-08.
- Werkzeug, *Changes* (3.1.9, 2026-09-27). https://werkzeug.palletsprojects.com/en/stable/changes/ — accessed 2026-12-08.
- PyPI JSON API, checked 2026-12-08: Flask 3.1.3, Werkzeug 3.1.9 (`requires_python >=3.9`).

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Factory pattern](references/factory-pattern.md) | Designing `create_app`, its ordering and configuration precedence |
| [Blueprints and contexts](references/blueprints-and-contexts.md) | Splitting surfaces, naming endpoints, or diagnosing context lifetime |
| [Extensions](references/extensions.md) | Wiring `init_app`, avoiding double-init, or proving isolation between apps |
| [Testing](references/testing.md) | Building fixtures, a test client, CLI runner and context-aware tests |
| [Sources](references/sources.md) | Confirming the version or page behind a claim |
