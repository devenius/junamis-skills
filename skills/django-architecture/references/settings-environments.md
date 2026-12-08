# Settings environments

Settings are code that runs at import time. A settings layout is good when every environment's behavior is explicit, required values fail fast, and domain code does not ask which environment it is in.

## Establish the current layout

```bash
python -c "import os; print(os.environ.get('DJANGO_SETTINGS_MODULE'))"
python manage.py diffsettings --output unified
rg -n "DJANGO_SETTINGS_MODULE|--settings|settings\." manage.py config/ asgi.py wsgi.py 2>/dev/null
```

`diffsettings` prints the settings that differ from Django's defaults. It is the fastest way to see what a project actually configured.

## Layout choices

| Layout | Use when | Requirements |
|---|---|---|
| Single module + environment variables | One codebase, twelve-factor config, containers | Required values validated at startup; defaults documented |
| `base.py` + `dev.py` / `test.py` / `prod.py` | Real behavioral differences (debug toolbar, eager tasks, storage, email) | Every entrypoint names its module; no silent inheritance |
| Shared `base.py` + per-service modules | Several services in one repository | Shared policy in base; service differences explicit |
| `django-environ` or similar typed parsing | Typed env parsing and `.env` in development | Never ship a real `.env`; parse strictly |

Rule: environment variables for values that differ per deployment; settings modules for behavior that differs per environment. Do not put policy decisions in environment variables that nobody validates.

## Validation

- `SECRET_KEY`: required in production, from the environment or secret manager, no committed fallback.
- `DEBUG`: false by default; only a development module sets it true.
- `ALLOWED_HOSTS`: explicit list per environment.
- `DATABASES`: credentials from the environment; `CONN_MAX_AGE` reviewed for sync versus async deployment.
- Cache and email: real backends in production; console/locmem only in dev/test.
- `CSRF_TRUSTED_ORIGINS`: scheme-qualified origins behind a proxy.
- Fail fast at startup: assert required values or use a small schema check; a `KeyError` at boot is better than a silent wrong default.

```python
import os
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]  # KeyError at startup if missing
DEBUG = os.environ.get("DJANGO_DEBUG", "0") == "1"
ALLOWED_HOSTS = [h for h in os.environ.get("DJANGO_ALLOWED_HOSTS", "").split(",") if h]
```

## Keep environment out of domain code

Bad:

```python
if settings.DEBUG:
    order.refund()          # behavior differs by environment
if settings.ENV == "prod":
    send_real_email()
```

Good: inject the decision at the boundary (a service parameter, a configured backend) and keep the domain branch-free. Tests then do not need to patch settings to exercise a rule.

## Testing settings

- A dedicated `test.py` with an in-memory database where supported, `PASSWORD_HASHERS` reduced, eager tasks and locmem email.
- Tests that assert settings invariants (for example "production module defines `ALLOWED_HOSTS`") are cheap and catch drift.
- Never run destructive tests against a production database; check the database name before any destructive command.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Production uses dev defaults | Entrypoint imports the wrong module | Explicit module per entrypoint; startup assertion |
| `KeyError` only in one worker | Env missing on one host | Deploy config as code; validate at boot |
| Works locally, 400/403 remotely | `ALLOWED_HOSTS`, CSRF origins, proxy header | Configure per environment; reproduce through the proxy |
| Behavior differs under test | Domain branches on `DEBUG`/`ENV` | Remove the branch; inject the dependency |
| Secrets in git | `.env` or default committed | Rotate, remove, load from secret manager |
| Settings import cycle | `settings` imports an app model | Import only strings/dicts; resolve models lazily |
