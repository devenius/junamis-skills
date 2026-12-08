# App structure and child selection

## When to load this reference

Load when deciding between a module-level app and a factory, laying out blueprints, or routing a task to `flask-architecture`, `flask-security-data` or `flask-operations`.

## Module-level app versus factory

A module-level `app = Flask(__name__)` is not wrong; it is a scope decision.

| Shape | Good for | Breaks when |
|---|---|---|
| `app = Flask(__name__)` in `app.py` | A prototype, a one-config service, a script that imports an app object | Tests need different config, several deployments share the code, or extensions bind at import time |
| `create_app(config=None)` in `__init__.py` | Tests, multiple environments, extensions shared across app instances, startup validation | The CLI or WSGI server is not told to call the factory |
| `wsgi.py` exposing `app = create_app()` | A server that wants a module-level WSGI callable while the factory stays testable | Configuration is read at import, hiding failures from tests |

The factory is not a style preference: it is what lets one process build two apps with different configuration and what keeps import from having side effects. Extensions should be constructed unbound (`db = SQLAlchemy()`), then bound inside the factory with `db.init_app(app)`.

## Factory order

A predictable order prevents most context and extension bugs:

1. Create the app, with `instance_relative_config=True` when using the instance folder.
2. Load defaults, then a config object or file, then environment overrides, then test overrides.
3. Configure logging and error handlers that do not depend on extensions.
4. Initialise extensions (`db.init_app`, `migrate.init_app(app, db)`, `login_manager.init_app`, `csrf.init_app`).
5. Register blueprints and blueprint CLI groups.
6. Register app-level CLI commands and shell context.
7. Return the app.

Do not register routes on the app after blueprints if the same endpoint name could exist; Flask raises on duplicates rather than silently choosing.

## Blueprint boundaries

- One blueprint per surface or bounded area: `public`, `api`, `admin`, `webhooks`.
- Give each blueprint a distinct name and an explicit `url_prefix`; the endpoint becomes `<bp>.<view>`.
- A blueprint's templates and static folder are searched after the app's. Name templates with the blueprint (`admin/index.html`) to avoid being shadowed.
- Nested blueprints produce dotted endpoint names (`parent.child.view`) and inherit the parent prefix and hooks.
- Blueprint 404/405 error handlers only fire for `abort()`/`raise` inside that blueprint's views, not for unmatched URLs. Register routing-level handlers on the app.
- Registering the same blueprint twice requires `name=` to keep endpoints unique.

## Selecting a child

| Question | Child |
|---|---|
| Is the app assembled wrongly (import-time app, extension bound to one app, context errors, blueprint collisions, hook order, CLI entry point, test fixture)? | `flask-architecture` |
| Is the request's trust or data at stake (session, CSRF, login, roles, validation, ORM session scope, migration, upload, secret)? | `flask-security-data` |
| Is the process or environment at stake (WSGI server, workers, proxy, env config, logs, health, container, deploy migration, rollback)? | `flask-operations` |
| Is it a single route, response shape or error handler in an otherwise sound app? | Stay in `flask` |

## Cross-domain boundaries

- Python packaging, typing and concurrency: `python`, `python-language`, `python-packaging`, `python-concurrency`.
- Peer frameworks: `django*`, `fastapi*` only when comparing or migrating; do not import their idioms into Flask.
- Persistence: `sqlalchemy*` and `database*` own models, queries, transactions and schema; this family owns how Flask scopes them.
- Identity and policy: `authentication*` and `security*`; this family owns the Flask wiring.

## Acceptance for a structure change

Keep the route table identical unless the task changes it. Capture `flask --app <module> routes` before and after, import the module in a clean process, and build two app instances with different config to prove extension isolation.
