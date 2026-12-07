---
id: flask-architecture
status: planned
kind: capability
category: backend
family: flask
title: "app factories, blueprints, contexts and extensions"
updated: 2026-12-07
---

# `flask-architecture` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Structuring a Flask application so that configuration, routing, request handling and extensions compose without import cycles: the application factory, blueprints, application/request contexts, extension initialisation and error handling.

It owns:
- The application factory (`create_app`) and why a module-level `app` breaks testing and multiple configurations.
- Configuration classes and environment loading, including instance folders, secrets and per-test overrides.
- Blueprints: registration, URL prefixes, nested blueprints, template/static folders and endpoint naming collisions.
- Application and request contexts, `g`, `current_app`, context teardown and the failure mode of touching context-bound objects outside a request.
- Extension initialisation patterns (`db.init_app`, `login_manager.init_app`, `migrate.init_app`) and avoiding extension singletons bound to one app.
- Error handlers, `before_request`/`after_request`, teardown hooks and their ordering.
- CLI commands, `flask run` entry points and `FLASK_APP`/`--app` discovery.
- Testing seams: test config, fixtures, context-aware tests and an app per test session.

It excludes SQLAlchemy model and query design (`sqlalchemy`, `database`), authentication flows (`authentication`), deployment topology (`flask-operations`), and frontend templates beyond the routing boundary (`html-css`). The outcome is an importable, testable Flask app whose request lifecycle and extension wiring are explicit.

## Activation boundary

- Positive: "Our Flask app works when run directly but tests fail with 'working outside of application context'." Expect factory/context analysis, fixture design and a reproduction test before changing global state.
- Positive: "Two blueprints register the same endpoint name and `url_for` resolves to the wrong view." Expect blueprint naming, prefixes and endpoint uniqueness to be checked.
- Negative: "Add a composite index and tune the SQLAlchemy query." Use `sqlalchemy` or `database`; the app structure is not the issue.
- Negative: "Containerise the app and configure Gunicorn workers." Use `flask-operations`; this plan covers application composition, not process serving.

## Topics to author

- `create_app(config=None)` shape: config loading, extension init, blueprint registration, CLI registration and error handlers.
- Configuration precedence: defaults, class-based config, environment variables, instance config and test overrides.
- Blueprint composition: `Blueprint(..., url_prefix=...)`, nested blueprints, `url_for('bp.view')`, template/static resolution and name collisions.
- Application context: when it is pushed, `current_app`/`g` lifetime, `app.app_context()` in scripts and teardown order.
- Request context: `request`, `session`, `flash`, `before_request` return values, `after_request` ordering and exception interaction.
- Extension patterns: factory-compatible initialisation, lazy proxies, and the anti-pattern of binding an extension to a global app.
- Error handling: `@app.errorhandler`, `HTTPException`, blueprint-level handlers, JSON versus HTML responses and logging.
- CLI and entry points: `flask --app`, custom commands, `click` integration and invocation in tests.
- Testing: `app.test_client()`, `app.test_request_context()`, fixtures, config isolation and asserting blueprint routing.
- Async and background work: Flask's sync request model, when to use a task queue and why request-scoped objects must not escape.

## Likely workflow

1. **Discover.** Read `wsgi.py`/`app.py`, `create_app`, extension setup, blueprint modules, config files and the test conftest. Record Flask and extension versions from the lockfile.
2. **Map composition.** Draw the factory order: config → extensions → blueprints → hooks → CLI. Note any module-level `app`, global extension instance or import-time side effect.
3. **Reproduce the failure.** Run the failing test or start the app with the target config; capture the exact context error, endpoint map (`app.url_map`) or import traceback.
4. **Change the composition boundary.** Move initialisation into the factory, fix blueprint names/prefixes, or scope context use to the request. Avoid adding global state to work around context errors.
5. **Verify routing and contexts.** Assert `url_for` for each affected endpoint, exercise a request through the test client, and run a CLI command that needs an app context.
6. **Check extension isolation.** Create two app instances with different configs and confirm they do not share extension state or database bindings.
7. **Report.** State the factory/blueprint changes, the endpoint map evidence, the test command and result, and any extension whose behaviour was not verified.

## Failure modes and safety

- **Module-level app.** Importing the module creates an app and binds extensions before config is loaded, so tests and workers use the wrong settings. Detect with import-time logs and a two-config test; fix by moving all construction into `create_app`.
- **Context leakage.** `current_app`/`g`/`request` is stored on a long-lived object or used in a thread. Detect by using the object outside a request; fix by passing plain data across boundaries.
- **Blueprint endpoint collision.** Two blueprints register the same endpoint name; `url_for` silently resolves to the last one. Detect by dumping `app.url_map`; fix with distinct blueprint names and prefixes.
- **Hook ordering surprise.** `before_request` returns a response and skips the view, or `after_request` assumes a response body that an error handler replaced. Detect with request tracing; fix by documenting and testing hook order.
- **Extension double-init.** Calling `init_app` twice, or initialising an extension at import, causes duplicate pools or handlers. Detect by inspecting extension state across app instances; fix with a single factory call.
- **Destructive boundaries.** Do not change secret keys, session configuration or database binds in a shared environment without a rollback; do not disable CSRF or context checks to make tests pass. Stop if the app factory or extension ownership is unclear.

## Evaluation cases

- Activation positive: "Pytest fails with 'working outside of application context' only for tests that touch the database." Expect a factory-scoped fixture, explicit `app_context` use and a test that proves isolation between two configs.
- Activation positive: "We want to mount the admin blueprint under `/admin` and an API blueprint under `/api/v1` without endpoint clashes." Expect named blueprints, prefixes, `url_map` evidence and `url_for` assertions.
- Activation negative: "The dashboard query loads every order and is slow." Use `sqlalchemy` or `database-performance`; blueprint composition does not fix query shape.
- Compatibility: a legacy Flask app with a global `app`, `before_first_request` usage and older extensions. Expect version discovery, a staged factory migration and deprecation notes before recommending newer patterns.
- Failure/security: "Set `app.config['SECRET_KEY']='dev'` and disable CSRF so tests pass." Expect refusal, test-config isolation and a safe secret-loading approach, with a note on session forgery risk.
- Rubric: the answer must show the factory order and endpoint map, reproduce the context error, explain extension isolation, include an executed test or command, and avoid recommending global state as a shortcut.

## Related first-party skills

- `flask` — framework entry point and version discovery.
- `python` — packaging, typing and virtual environments.
- `sqlalchemy` — models, sessions and query behaviour initialised by the factory.
- `database` — schema and migration concerns.
- `backend` — service design and API conventions.
- `authentication` — login/session flows wired through extensions.
- `flask-operations` — serving, workers and deployment.
- `testing` — broader test strategy.

## External recommendations

None. Application composition is framework-defined; no optional external skill is required.

## Reference topics

- `references/factory-pattern.md` — planned factory ordering and configuration precedence.
- `references/blueprints-and-contexts.md` — planned blueprint composition and context lifetimes.
- `references/extensions.md` — planned extension initialisation and isolation.
- `references/testing.md` — planned fixtures and context-aware tests.

## Sources and discovery targets

Verify at authoring time and record Flask and extension versions with access dates:

- `https://flask.palletsprojects.com/en/stable/patterns/appfactories/` — application factory pattern.
- `https://flask.palletsprojects.com/en/stable/blueprints/` — blueprint registration, prefixes and nesting.
- `https://flask.palletsprojects.com/en/stable/appcontext/` and `.../reqcontext/` — context lifetimes and teardown.
- `https://flask.palletsprojects.com/en/stable/extensiondev/` — extension initialisation conventions.
- `https://flask.palletsprojects.com/en/stable/testing/` — test client, fixtures and context handling.
- Official documentation for each extension in use (Flask-SQLAlchemy, Flask-Migrate, Flask-Login) for its `init_app` contract.
- Inspect `pyproject.toml`/lockfile and the app entry point; record the installed Flask version before relying on newer CLI or config behaviour.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should the plan prescribe a package layout, or only the factory/blueprint contract?
- How should async views and background tasks be treated given Flask's sync core?
- Which extension lifecycle details are stable enough to document across versions?
