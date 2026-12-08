# Extensions and isolation

## When to load this reference

Load when wiring Flask extensions, diagnosing double initialisation or shared state, or proving that two app instances are independent.

## The init_app contract

Extensions that support factories follow the same shape:

```python
# extensions.py
db = SQLAlchemy()
login_manager = LoginManager()
csrf = CSRFProtect()

# __init__.py
def create_app(config=None):
    app = Flask(__name__)
    app.config.from_object("project.config.Default")
    db.init_app(app)
    login_manager.init_app(app)
    csrf.init_app(app)
    return app
```

The extension object stores per-app state keyed by the app. Constructing it with an app (`SQLAlchemy(app)`) binds it to that app and defeats the factory. Read the extension's own documentation for its `init_app` signature and ordering requirements; do not assume from another extension.

## Ordering

Some extensions read config or other extensions at init time. A safe default order:

1. Config loaded.
2. Core data extension (`db`).
3. Extensions that depend on it (`migrate.init_app(app, db)`).
4. Auth/session extensions (`login_manager`, `csrf`).
5. Blueprints (which may add extension-specific CLI groups).
6. App CLI and shell context.

If an extension must run inside a context, push `app.app_context()` explicitly around that call and document why.

## Detecting isolation problems

```python
a = create_app({"SQLALCHEMY_DATABASE_URI": "sqlite://"})
b = create_app({"SQLALCHEMY_DATABASE_URI": "sqlite://", "TESTING": True})
assert a.extensions["sqlalchemy"] is not b.extensions["sqlalchemy"]
```

Also check:

- `init_app` is called exactly once per app (grep the factory; a second call may duplicate handlers or pools);
- extension state is not stored on module-level mutable globals;
- background workers do not reuse an extension object from another app;
- connection pools are sized per worker, not per process assumption.

## Common extension set

| Need | Extension | Notes to verify |
|---|---|---|
| ORM | Flask-SQLAlchemy 3.1.1 | Session scoped to app context; `db.session.remove()` in teardown |
| Migrations | Flask-Migrate 4.1.0 | Wraps Alembic; `flask db` commands |
| Login | Flask-Login 0.6.3 | `login_manager.init_app`, `user_loader`, session protection |
| Forms/CSRF | Flask-WTF 1.3.0 | `CSRFProtect`, per-blueprint exemptions |
| CORS | Flask-CORS | Scope origins explicitly; do not blanket `*` with credentials |

Versions above were checked 2026-12-08; always read the installed version.

## Extension ownership

The factory owns construction and binding. Blueprints consume extensions through `current_app.extensions[...]` or imports from `extensions.py`; they must not call `init_app`. Tests build a new app per case, so an extension must tolerate many apps in one process.

## Security notes

- An extension is not a policy. CSRF protection does not replace authorization; CORS does not replace authentication; a login manager does not define roles.
- Session and cookie configuration lives with the extension's config keys; see `flask-security-data`.
- Do not disable an extension's checks to make tests pass; isolate test config instead.
