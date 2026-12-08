# Testing seams

## When to load this reference

Load when building pytest fixtures for a Flask factory, isolating config or database state, or testing contexts, CLI commands and blueprint routing.

## Fixture shape

```python
import pytest
from project import create_app
from project.extensions import db

@pytest.fixture()
def app():
    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite://",
        "SECRET_KEY": "test-only-not-a-deployment-secret",
    })
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()

@pytest.fixture()
def client(app):
    return app.test_client()

@pytest.fixture()
def runner(app):
    return app.test_cli_runner()
```

- Build a fresh app per test (or per module with explicit cleanup). Never import a production app object.
- `TESTING=True` propagates exceptions instead of invoking error handlers; test error handlers separately with it off if needed.
- A test-only `SECRET_KEY` is acceptable only because it is never deployed; production loads a real secret.
- For a real database, run each test in a transaction and roll back, or use a disposable database per session.

## Test client

```python
def test_health(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json == {"status": "ok"}

def test_unknown_route_is_json(client):
    response = client.get("/api/v1/missing")
    assert response.status_code == 404
    assert response.is_json
```

Pass `json=` for JSON bodies, `data=` for forms, `headers=` for auth. Use `follow_redirects=True` and inspect `response.history` for redirect tests. Assert on `status_code`, `content_type`/`is_json` and `response.json`, not raw substrings.

## Session and cookies

```python
def test_session(client):
    with client:
        client.post("/login", data={"user": "a"})
        assert session["user"] == "a"

def test_preset_session(client):
    with client.session_transaction() as sess:
        sess["user_id"] = 1
    assert client.get("/me").json["id"] == 1
```

`with client:` keeps the request context alive after the response so `session` can be inspected; it is popped at block exit.

## Contexts in tests

```python
def test_service_uses_config(app):
    with app.app_context():
        assert load_setting() == "test-value"

def test_request_only_function(app):
    with app.test_request_context("/items", method="POST", json={"name": "x"}):
        assert parse_item()["name"] == "x"
```

`test_request_context` does not run `before_request`; call `app.preprocess_request()` when the test depends on it.

## CLI

```python
def test_seed_command(runner):
    result = runner.invoke(args=["seed", "--dry-run"])
    assert result.exit_code == 0
    assert "would insert" in result.output
```

Test destructive commands only with a dry-run flag or against a disposable database.

## Blueprint routing tests

```python
def test_endpoints(app):
    assert url_for("api_v1.health") == "/api/v1/health"
    assert url_for("admin.index") == "/admin/"
```

This catches endpoint collisions and prefix changes that a status-only test would miss.

## What not to test

Do not re-test Flask or the extension itself. Test your factory order, your config loading, your context boundaries and your route map. Keep one failing case for each bug fixed.
