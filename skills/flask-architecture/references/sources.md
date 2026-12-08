# Sources and version notes

## When to load this reference

Load when a composition claim depends on a Flask version or date, or when recording which documentation was reviewed.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Flask, *Changes* | 3.1.3, 2026-02-18 | Current release | Opened 2026-12-08 |
| Flask, *Changes* | 3.1.0, 2024-11-13 | Werkzeug >=3.1; new config keys | Opened 2026-12-08 |
| Flask, *Changes* | 3.0.0, 2023-09-30 | Deprecated API removed; Werkzeug >=3.0 | Opened 2026-12-08 |
| Flask, *Changes* | 2.3.0, 2023-04-25 | `before_first_request` and `FLASK_ENV` removed | Opened 2026-12-08 |
| Flask, *Changes* | 2.2.0, 2022-08-01 | Contextvars-based contexts; `--app` CLI | Opened 2026-12-08 |
| Flask, *Application Factories* | 3.1.x docs | Unbound extensions, `init_app`, factory shape | Opened 2026-12-08 |
| Flask, *Blueprints* | 3.1.x docs | Prefixes, nesting, resources, error-handler limits | Opened 2026-12-08 |
| Flask, *Application Context* / *Request Context* | 3.1.x docs | Lifetimes, teardown, proxies | Opened 2026-12-08 |
| Flask, *Testing* | 3.1.x docs | Fixtures, client, session, CLI runner, contexts | Opened 2026-12-08 |
| Flask, *Configuration Handling* | 3.1.x docs | Precedence, instance folder, `from_prefixed_env` | Opened 2026-12-08 |
| Werkzeug, *Changes* | 3.1.9, 2026-09-27 | Current release | Opened 2026-12-08 |
| PyPI JSON API | checked 2026-12-08 | Flask 3.1.3, Werkzeug 3.1.9, both `requires_python >=3.9` | Opened 2026-12-08 |

## Version-dependent behavior

- **Context stack removed.** Since 2.2, contexts use `contextvars`; `_app_ctx_stack`/`_request_ctx_stack` are gone in 3.x. Extension examples that use them are outdated.
- **`before_first_request` removed** in 2.3. Run setup when creating the app.
- **`FLASK_ENV`/`ENV` removed** in 2.3. Use `--debug` and explicit config.
- **Werkzeug floor.** Flask 3.0 requires Werkzeug 3.0; Flask 3.1 requires 3.1. The test client, routing and dev server are Werkzeug's.
- **Python floor.** Both projects declare `>=3.9` at 3.1.3/3.1.9; Flask 3.2.0 (unreleased) will drop 3.9/3.10.

## Claim-to-source map

| Claim | Source |
|---|---|
| Extensions should be unbound and use `init_app` | Flask, *Application Factories* |
| Blueprint name prefixes endpoints, not URLs | Flask, *Blueprints* |
| Blueprint 404/405 handlers miss unmatched URLs | Flask, *Blueprints* |
| Request context pushes an app context | Flask, *Request Context* |
| `teardown_request` runs before `teardown_appcontext` after exceptions | Flask, *Request Context* |
| `g` does not persist between requests | Flask, *Application Context* |
| `test_request_context` does not dispatch `before_request` | Flask, *Testing* |
| Flask 3.1 requires Werkzeug 3.1 | Flask, *Changes* (3.1.0) |
| Flask and Werkzeug require Python >=3.9 | PyPI JSON API |

## Recording new evidence

Record page title, version selector, section, URL and access date. Prefer official Flask/Werkzeug/extension documentation. Do not cite a search summary or blog post as primary evidence, and do not invent an API or default.
