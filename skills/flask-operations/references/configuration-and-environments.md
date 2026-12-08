# Configuration and environments

## When to load this reference

Load when separating development, test, staging and production settings, deciding where secrets live, or proving a deployed app is not running with debug or test flags.

## One explicit source per environment

| Environment | Config source | Debug/testing | Data |
|---|---|---|---|
| Local development | `.env`/`.flaskenv` plus defaults | `--debug` explicitly | Local DB |
| Test | Fixture overrides | `TESTING=True` | In-memory/disposable DB |
| Staging | Platform env vars + secret store | Off | Staging DB |
| Production | Platform env vars + secret store | Off | Production DB |

Do not branch on a single `FLASK_ENV`: it was removed in Flask 2.3. Use explicit config names or environment variables.

## Loading order in the factory

```python
def create_app(config=None):
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object("project.config.Default")   # safe defaults
    app.config.from_prefixed_env()                      # FLASK_* from the platform
    if config:
        app.config.update(config)                      # tests last
    app.config.from_pyfile("local.cfg", silent=True)    # instance folder, optional
    require_config(app, "SECRET_KEY", "SQLALCHEMY_DATABASE_URI")
    return app
```

`from_prefixed_env` parses JSON: booleans are lowercase `true`/`false`, and `__` creates nested keys. Only uppercase names load from Python files/objects.

## Secrets

- Inject at runtime from the platform's secret store; never commit them or bake them into an image.
- Require them at startup and fail fast; a default secret is a production liability.
- Keep secrets out of logs, tracebacks, `/config` endpoints and health output.
- Plan rotation: `SECRET_KEY_FALLBACKS` (Flask 3.1+) unsigns old session cookies, extensions may not support it.

## Flags that must be false in production

```python
assert not app.debug
assert not app.testing
assert app.config["PROPAGATE_EXCEPTIONS"] in (None, False)
```

`DEBUG=True` exposes the interactive debugger; `TESTING=True` propagates exceptions and changes extension behavior. Print a non-secret effective-config summary at startup (keys and sources, not values) so a wrong environment is visible.

## Environment variables and CLI options

Flask's CLI reads `FLASK_APP`/`--app`, `FLASK_DEBUG`/`--debug` and `FLASK_RUN_*` options. In production the server command, not the CLI, is authoritative; make sure the platform passes the same `--app` expression.

## Logging configuration

```python
import logging, sys
handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(logging.Formatter(
    '{"level":"%(levelname)s","logger":"%(name)s","msg":%(message)r}'
))
app.logger.handlers[:] = [handler]
app.logger.setLevel(logging.INFO)
```

Prefer structured JSON to stdout and let the platform collect it. Include a request id in log context; redact cookies, authorization headers and form bodies.

## Containers

- Pin the base image digest and Python version supported by all dependencies.
- Install from the lockfile with hashes where possible.
- Run as a non-root user; do not include compilers in the runtime image.
- No secrets in layers or `ENV`; inject at run time.
- One process per container; let the orchestrator manage replicas.
- Set a stop signal and graceful period matching the server's graceful timeout.
