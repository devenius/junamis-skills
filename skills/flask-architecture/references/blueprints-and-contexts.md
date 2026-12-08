# Blueprints and contexts

## When to load this reference

Load when splitting an app into blueprints, debugging endpoint collisions or `url_for`, or diagnosing application/request context lifetime.

## Blueprint mechanics

- `Blueprint("name", __name__, url_prefix="/prefix")` records deferred operations; nothing happens until `app.register_blueprint(bp)`.
- The blueprint name prefixes endpoints (`name.view`), not URLs. The prefix is added to URLs.
- Registering the same blueprint twice needs `name=` to disambiguate endpoints.
- Nested blueprints: `parent.register_blueprint(child)` yields endpoints `parent.child.view` and concatenated prefixes.
- Template folders are searched after the app's; multiple blueprints with the same relative template path resolve by registration order. Namespace templates by blueprint.
- Blueprint static folders require a `url_prefix`; otherwise the app's `/static` wins.
- Blueprint 404/405 handlers do not catch routing-level misses; register those on the app.

## Choosing boundaries

| Boundary | Example | Signals |
|---|---|---|
| Surface | `web`, `api`, `admin`, `webhooks` | Different auth, response type or audience |
| Domain | `billing`, `catalog` | Own models, services and CLI group |
| Version | `api_v1`, `api_v2` | Different contract and deprecation policy |
| Integration | `stripe_webhook` | Own signature check and error mapping |

Prefer a small number of stable boundaries. A blueprint per file creates endpoint churn and nesting for no isolation benefit.

## Endpoint collisions

```python
# both blueprints are named "admin" -> admin.index collides
a = Blueprint("admin", __name__, url_prefix="/admin")
b = Blueprint("admin", __name__, url_prefix="/superadmin")
```

Flask raises on duplicate endpoint registration; a silent shadow appears when one blueprint is registered with `name=` or when nested names coincide. Detect by dumping the map:

```python
for rule in app.url_map.iter_rules():
    print(rule.endpoint, rule.rule, sorted(rule.methods))
```

Assert `url_for("admin.index") == "/admin/"` and the same for every moved view.

## Context lifetimes

| Context | Enter | Exit | Contains |
|---|---|---|---|
| Application | `app.app_context()` or a request/CLI command | `with` block or request end | `current_app`, `g` |
| Request | Automatically per request; `app.test_request_context()` | Request end | `request`, `session`, plus an app context |

- Request context pushes an app context if the app is not already on top; popping the request pops the app context it pushed.
- Teardown order: `teardown_request` (per blueprint/app) then `teardown_appcontext`, even after an exception.
- `g` is per app context: use it for per-request resources (DB session, current user) and close them in teardown.
- Proxies are context-local. Resolve `_get_current_object()` before sending to a signal or thread.
- Background tasks must receive plain data, not `request`/`current_app`/`g`.

## Hooks

```python
@app.before_request
def load_user():
    g.user = get_user()          # None means continue

@bp.before_app_request
def global_timer():
    g.t0 = time.monotonic()       # runs for every request, not only bp

@app.after_request
def add_headers(response):
    response.headers["X-Request-Id"] = g.get("request_id", "-")
    return response

@app.teardown_appcontext
def close_session(exc):
    db.session.remove()
```

- `before_request` returning a response skips the view and the remaining before hooks.
- `after_request` runs in reverse registration order; it must return a response.
- `after_this_request` registers a callback for the current request only.

## Testing contexts

```python
def test_context_isolation(app):
    with app.app_context():
        assert current_app is app
        g.value = 1
    with app.app_context():
        assert not hasattr(g, "value")   # g does not persist
```

Use the test client for full dispatch, and `test_request_context` plus `app.preprocess_request()` when you need `before_request` behavior without a socket.
