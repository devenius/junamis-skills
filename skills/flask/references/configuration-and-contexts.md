# Configuration and contexts

## When to load this reference

Load when loading configuration, placing secrets, or diagnosing `current_app`, `g`, `request` or `session` lifetime errors.

## Configuration precedence

Flask does not impose a precedence; the project does. A common, explicit order (later wins) is:

1. Hard-coded defaults in the factory.
2. `app.config.from_object("project.config.Default")`.
3. Environment-specific object or file (`ProductionConfig`, `app.config.from_envvar(...)`).
4. Environment variables (`app.config.from_prefixed_env()` reads `FLASK_*` and parses values as JSON).
5. Test overrides (`app.config.update(TESTING=True, ...)`).

Load configuration before `init_app` calls: extensions read config when they are bound. Only uppercase keys are loaded from Python files and objects.

```python
app.config.from_object("project.config.Default")
app.config.from_prefixed_env()          # FLASK_SECRET_KEY, FLASK_SQLALCHEMY__URI...
```

`from_prefixed_env` splits nested keys on `__`, and with default JSON parsing only lowercase `true`/`false` are booleans. Keep a default config in version control and a private, untracked instance file or environment for secrets.

## Secrets and debug

- `SECRET_KEY` signs the session cookie and is used by CSRF and other extensions. Generate it with `secrets.token_hex()`, store it outside the repository, and keep it stable across workers.
- `SECRET_KEY_FALLBACKS` (3.1+) allows rotation without invalidating active sessions; extensions may not support it.
- `DEBUG` is best controlled with `flask run --debug`, not by config, because it may be read too late. Never enable it in a deployed environment; the debugger executes code.
- `TESTING=True` propagates exceptions instead of running error handlers. Do not set it in production.

## The two contexts

| Context | Provided | Proxies | Lifetime |
|---|---|---|---|
| Application context | `app.app_context()` | `current_app`, `g` | Pushed with a request or CLI command; can be pushed manually |
| Request context | Pushed per request | `request`, `session`, `flash` | Pushed for a request; also pushes an app context if needed |

- A request pushes a request context, which pushes an app context if the current app is not already on top. Both are popped at the end.
- `teardown_request` runs first, then `teardown_appcontext`, even after an unhandled exception.
- `g` is a per-context namespace, not a cache between requests. Store per-request resources there and close them in a teardown handler.
- `current_app` and `request` are `LocalProxy` objects. Pass `_get_current_object()` when a real object is required (signals, background threads).

```python
with app.app_context():
    db.create_all()          # needs current_app

with app.test_request_context("/items", method="POST", json={"name": "x"}):
    assert request.path == "/items"   # test-only, no before_request dispatch
```

## Context errors

`RuntimeError: Working outside of application context` means code touched `current_app`, `g`, an extension's session, or config outside a request/CLI context. Fix by pushing a context at the right boundary (script, test, background job) or by moving the code into a view/command. Do not bind a global app just to silence it.

`RuntimeError: Working outside of request context` means `request`, `session` or `flash` was used outside a request. In tests use the test client (full dispatch) or `test_request_context` (no dispatch, no `before_request`).

## Testing configuration

```python
@pytest.fixture()
def app():
    app = create_app({"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite://"})
    with app.app_context():
        db.create_all()
    yield app

@pytest.fixture()
def client(app):
    return app.test_client()
```

Build a fresh app per test (or per session with transactional cleanup) so config and extension state cannot leak between tests. Assert that two apps with different config do not share extension bindings.

## Version notes

- Flask 2.3 removed `FLASK_ENV`, `ENV` and `app.env`; use `--debug` and explicit config.
- Flask 3.1 added `TRUSTED_HOSTS`, `SECRET_KEY_FALLBACKS`, `SESSION_COOKIE_PARTITIONED`, `MAX_FORM_MEMORY_SIZE` and `MAX_FORM_PARTS`.
- `SESSION_COOKIE_DOMAIN` no longer falls back to `SERVER_NAME` (since 2.3), which is the safer default.
