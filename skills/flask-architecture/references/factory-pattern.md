# Factory pattern and configuration precedence

## When to load this reference

Load when designing or refactoring `create_app()`, deciding where configuration is read, or migrating a module-level app without changing URLs.

## Why a factory

A factory makes the app a value, not an import side effect. That enables:

- one app per test with different config;
- several deployment shapes from one codebase;
- startup validation that fails fast instead of at first request;
- extensions shared across apps because they are constructed unbound.

It costs one indirection: the CLI and WSGI server must be told how to obtain the app (`flask --app module:create_app`, `gunicorn 'module:create_app()'`).

## Reference shape

```python
# project/extensions.py
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate

db = SQLAlchemy()
migrate = Migrate()

# project/__init__.py
from flask import Flask
from .extensions import db, migrate
from .api import api_bp
from .admin import admin_bp

def create_app(config=None):
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object("project.config.Default")
    app.config.from_prefixed_env()        # FLASK_* overrides
    if config:
        app.config.update(config)         # tests last

    db.init_app(app)
    migrate.init_app(app, db)

    app.register_blueprint(api_bp, url_prefix="/api/v1")
    app.register_blueprint(admin_bp, url_prefix="/admin")

    from .cli import register_cli
    register_cli(app)
    return app
```

## Configuration precedence

Flask imposes no order; make yours explicit and document it. A common order, later winning:

| Layer | Typical source | Contains |
|---|---|---|
| Defaults | `DefaultConfig` object | Safe non-secrets, sane limits |
| Environment class | `ProductionConfig` / `DevelopmentConfig` | Environment-specific settings |
| File | `from_pyfile` in the instance folder | Deployment-local overrides |
| Environment variables | `from_prefixed_env()` | Secrets and platform-injected values |
| Test overrides | `app.config.update(...)` | `TESTING`, in-memory DB |

`from_object` reads only uppercase names and does not instantiate a class; instantiate it first if it uses `@property`. `from_prefixed_env` parses values as JSON by default, so booleans must be lowercase `true`/`false`, and `__` creates nested keys.

## Instance folder

`instance_relative_config=True` makes relative config filenames resolve inside `app.instance_path`, which is deployment-specific and normally untracked. Use it for local config and runtime files; use environment variables or a secret store for secrets in production.

## Migrating a module-level app

1. Capture `flask routes` output as the baseline.
2. Create `extensions.py` with unbound objects; replace `SQLAlchemy(app)` with `SQLAlchemy()`.
3. Write `create_app(config=None)` and `init_app` each extension.
4. Move blueprint registration and hooks into the factory.
5. Point the CLI/server at `module:create_app`.
6. Compare route tables, run tests, and import in a clean process to prove no app is created at import.

## Anti-patterns

- `app = create_app()` at module scope in the same module that defines the factory (re-creates the side effect).
- Reading `current_app.config` at import time.
- Config classes that import the app.
- Passing a live app into a blueprint module instead of using `current_app`.
- Using `DEBUG` in config as the way to enable the debugger; use `flask run --debug`.
