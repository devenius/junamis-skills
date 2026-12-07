---
id: flask
status: planned
kind: framework
category: backend
family: flask
title: "Build Flask web applications and APIs"
updated: 2026-12-07
---

# `flask` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The framework entry point for building Flask applications and JSON APIs with Flask's own primitives: the application factory, blueprints, request context, configuration, extensions, error handling, CLI commands and test client. It establishes the application skeleton and conventions that the sibling capabilities then deepen.

It owns:
- Application construction: `Flask(__name__)`, the factory pattern, `create_app(config)`, extension initialisation, and avoiding import-time side effects.
- Configuration: `config.from_object`/`from_mapping`, `FLASK_ENV` versus `FLASK_DEBUG`, instance folders, environment-specific settings and secret keys loaded from the environment.
- Routing and request handling: `@app.route`, `@bp.route`, variable converters, `methods`, `request.args/json/form`, `url_for`, trailing slashes and strict-slashes behaviour.
- Responses: returning dicts (JSON), tuples with status/headers, `jsonify`, `Response`, streaming and file responses, and correct content types.
- Blueprints and composition: URL prefixes, blueprint-local templates/static, registration order, nested blueprints where supported, and avoiding circular imports.
- Error handling: `@app.errorhandler`, 404/405/500 behaviour, JSON versus HTML negotiation, and not leaking tracebacks when `DEBUG` is off.
- Extensions: Flask-SQLAlchemy, Flask-Migrate, Flask-Login, Flask-WTF/CSRF, Flask-CORS, and how extension state is bound to `app`.
- CLI and operations: `flask run`, `flask --app`, custom `@app.cli.command`, `flask shell`, and running behind a WSGI server rather than the dev server.
- Testing: `app.test_client()`, `test_request_context`, fixtures, `app.config` overrides, and asserting status/JSON/headers.

It excludes application layering and domain modules (`flask-architecture`), deployment, workers, health checks and logging (`flask-operations`), authentication, authorization, CSRF and database schema detail (`flask-security-data`), and the SQLAlchemy capability itself (`sqlalchemy`). The outcome is a runnable, testable Flask app whose structure can accept the deeper capabilities without rewrites.

## Activation boundary

- Positive: "Create a small Flask JSON API with a `/health` endpoint, one blueprint and a pytest fixture using the test client." Expect a factory, blueprint registration, JSON responses and an executable test.
- Positive: "Our Flask app is a single `app.py` with global database objects; move it to an application factory without changing URLs." Expect import-safety analysis, extension init in the factory and a route-parity check.
- Positive: "Return consistent JSON errors for unknown routes and invalid payloads instead of HTML pages." Expect error handlers with content negotiation and tests for 404, 405 and 400.
- Adjacent negative: "Set up gunicorn workers, health checks and structured logging for production." Use `flask-operations`; process topology is outside the framework skeleton.
- Adjacent negative: "Add login, roles and CSRF protection." Use `flask-security-data`; this plan only wires the extension points.
- Non-activation: "Design the SQLAlchemy models and migrations for the billing domain." Use `sqlalchemy`/`flask-security-data`; the framework plan does not own schema design.

## Topics to author

- Factory pattern: why `create_app()` beats a module-level app, extension objects declared outside but initialised inside, and registering blueprints after config.
- Configuration precedence: defaults, config file, environment variables and test overrides; `SECRET_KEY` generation and storage; `DEBUG` never enabled in production.
- Request lifecycle: application context versus request context, `g`, `current_app`, teardown functions, and what is safe to cache per request.
- Blueprints: URL prefix design, endpoint naming (`bp.view`), template/static folders, and splitting public, API and admin surfaces.
- JSON API behaviour: dict serialization, `jsonify` compact/pretty modes, datetime and Decimal handling, error envelopes, and content-type checks.
- Error handling: handler lookup by code and exception class, `HTTPException` passthrough, logging the exception with a correlation id, and generic 500 responses.
- Extension wiring: `db.init_app(app)`, `migrate.init_app(app, db)`, `login_manager.init_app(app)`, `csrf.init_app(app)`, and the order-dependent ones.
- CLI: `flask --app module:create_app run`, `--debug`, custom commands for seed/reset, and keeping destructive commands environment-guarded.
- Testing: fixtures for app/client, `app.config.update(TESTING=True, ...)`, database isolation, and asserting JSON schema rather than raw strings.
- Serving: development server limits, WSGI entry point, proxy headers (`ProxyFix`) only behind a trusted proxy, and static-file responsibility.

## Likely workflow

1. **Discover.** Identify the Flask version, installed extensions, app entry point, config source, route table (`flask routes`) and how the app is currently served.
2. **Establish the skeleton.** Create or refactor to an application factory, centralise extension objects, and register blueprints and error handlers explicitly.
3. **Define the surface.** List routes with methods, request schema, response schema, status codes and auth requirements; keep resource naming consistent with `backend-http-api`.
4. **Wire configuration.** Separate development, test and production settings; load secrets from the environment; ensure `DEBUG` and test-only flags cannot leak.
5. **Implement the smallest feature.** Add the route/blueprint and tests first or alongside; avoid importing the app at module scope in a way that breaks the CLI or tests.
6. **Verify.** Run `flask routes`, `pytest`, a test-client request per method and status, and start the app with the documented CLI command to catch import errors.
7. **Report.** State the app factory shape, route table, configuration sources, commands run, and what remains for operations or security capabilities.

## Failure modes and safety

- **Import-time app creation.** A module-level `app` with extensions bound at import breaks tests, CLI discovery and multi-config deployment. Detection: import in a clean process and run `flask routes`; recovery: factory plus `init_app`.
- **Circular imports.** Blueprints importing the app while the app imports blueprints. Detection: startup failure or partially registered routes; recovery: move shared objects to an extensions module and import inside the factory.
- **Debug leakage.** `DEBUG=True` or an interactive debugger reachable in a deployed environment exposes code execution. Detection: inspect effective config and response on error; recovery: force debug off outside development and return generic errors.
- **Proxy header trust.** Applying `ProxyFix` without a trusted proxy lets clients spoof scheme/host and poison redirects. Detection: send forged `X-Forwarded-*` headers; recovery: configure hop counts only behind a known proxy.
- **Secret handling.** `SECRET_KEY` committed to the repository or generated per worker breaks sessions and CSRF. Detection: search config and compare across processes; recovery: environment/secret store with a stable value.
- **Safety boundaries.** Destructive CLI commands (`db drop`, seed resets) must refuse to run without an explicit environment confirmation; never test against production data; do not expose the Werkzeug debugger or dev server publicly.

## Evaluation cases

- Activation positive: "Convert a single-file Flask app into a factory with two blueprints and keep `/api/items` working." Expect import-safety, extension `init_app`, route parity evidence and a test-client check.
- Activation positive: "Add JSON 404/405/500 handlers and a request id in error responses." Expect content negotiation, generic production messages, logged exception detail and status-specific tests.
- Adjacent negative: "Tune gunicorn worker count and add a readiness probe." Expect routing to `flask-operations`; no framework-level rewrite.
- Failure/security: "Set `app.debug = True` so the client can see validation errors." Expect a refusal, an explanation of the debugger risk, and a safe error-response design.
- Rubric: the answer must name the Flask and extension versions, the factory/blueprint structure it inspected, the exact routes and config keys, the commands run, and a measurable test or route-table check; it must not claim production readiness from a dev-server run.

## Related first-party skills

`backend`, `python`, `sqlalchemy`, `authentication`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper flask techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://flask.palletsprojects.com/` — official documentation; use the version selector matching the installed Flask release, not the development branch.
- Application factory, blueprints, configuration, error handling, request context and testing pages linked from the Flask docs index.
- `https://flask.palletsprojects.com/en/stable/cli/` — `flask run`, `--app`, `--debug` and custom commands; confirm flags for the installed version.
- Installed extension documentation for Flask-SQLAlchemy, Flask-Migrate, Flask-Login, Flask-WTF and Flask-CORS; versions must be recorded from the environment.
- `https://wsgi.readthedocs.io/` and the chosen WSGI server's documentation for the serving boundary, but deployment detail belongs to `flask-operations`.
- Local discovery: `python -m flask --version`, `pip list` or the lock file, `flask routes`, `pyproject.toml`/`requirements.txt`, and the app entry point.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
