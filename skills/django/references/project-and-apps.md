# Project and apps

How a Django codebase is laid out decides where a change belongs. Establish the layout before editing; a file in the right app is cheaper to test and review than a correct function in the wrong one.

## Project versus app

| Concept | Owns | Typical contents |
|---|---|---|
| Project | Deployment configuration and composition | `settings`, root `urls.py`, `asgi.py`, `wsgi.py`, `manage.py` |
| App | One bounded domain or reusable capability | `models.py`, `views.py`, `urls.py`, `forms.py`, `admin.py`, `apps.py`, `migrations/`, `templates/<app>/`, tests |
| Shared module | Cross-app policy with no models | base model, mixins, permissions, service helpers, context processors |

A project is not a domain. Avoid a `core` app that becomes the home for every model; prefer domain apps (`orders`, `billing`, `accounts`) and a small `common` package only for genuinely shared primitives.

Signals that an app boundary is wrong:

- an app imports models from many unrelated apps in its views;
- two apps always migrate and deploy together;
- an app has no models and no templates, only a views file that calls other apps;
- a single `models.py` mixes unrelated aggregates and is a merge-conflict hotspot.

## Standard project layout

A conventional layout is:

```
config/                 # or the project-named package
  settings/
    base.py
    dev.py
    test.py
    prod.py
  urls.py
  asgi.py
  wsgi.py
manage.py
apps/
  orders/
    apps.py
    models.py
    views.py
    urls.py
    migrations/
    tests/
```

This is a convention, not a Django requirement. Follow the repository's existing layout first; a mixed layout is a migration risk, not a style preference to fix opportunistically.

## Settings package

`DJANGO_SETTINGS_MODULE` selects the module. `manage.py` usually sets a default; `asgi.py` and `wsgi.py` set another; tests may override it.

| Layout | Use when | Costs |
|---|---|---|
| Single `settings.py` | One environment, small project, configuration from environment variables | Easy to leak development defaults into production |
| Split package with `base.py` | Multiple environments with real differences | Every entrypoint must agree on the module; import-time differences are easy to miss |
| Split package plus environment loader | Containerized deployment where one image serves several environments | Requires fail-fast validation and explicit defaults |

Rules that apply to every layout:

- Read `manage.py`, `asgi.py`, `wsgi.py` and the test configuration to see which module each uses.
- Never let production silently inherit a development default. Make required values fail fast.
- `SECRET_KEY`, database credentials and third-party keys come from the environment or a secret store.
- Keep `DEBUG` false by default outside development; set `ALLOWED_HOSTS` explicitly.
- Document the mapping from environment variable to setting in one place.

Django's settings documentation describes `DJANGO_SETTINGS_MODULE` in Python path syntax and the `--settings` override: https://docs.djangoproject.com/en/6.1/topics/settings/.

## App registry and `AppConfig`

Each entry in `INSTALLED_APPS` is an app module or an `AppConfig` path. `AppConfig.ready()` runs once during startup and is also executed by management commands and tests.

- Use `ready()` for registration that must happen once, such as connecting a signal receiver, and guard against running twice.
- Do not query the database in `ready()`: the database may not exist during `migrate` or startup.
- Prefer an explicit import or a small registry over hidden `ready()` side effects.
- Set `default_auto_field` deliberately if the project supports older Django; Django 6.0 changed the global default to `BigAutoField`.
- Set `label` when an app's dotted path would collide with another app's default label.

Django's application documentation: https://docs.djangoproject.com/en/6.1/ref/applications/.

## Discovery checklist

Run from the project root:

```bash
python -m django --version
python -c "import django; print(django.get_version())"
python -c "import os; print(os.environ.get('DJANGO_SETTINGS_MODULE'))"
python manage.py diffsettings
python manage.py check
rg -n "INSTALLED_APPS|AppConfig|def ready|ROOT_URLCONF|DJANGO_SETTINGS_MODULE" --glob '*.py' .
```

`diffsettings` shows defaults that have been overridden; use it to find settings that differ from Django's defaults rather than assuming a value.

## Failure modes

| Symptom | Likely cause | Recovery |
|---|---|---|
| `ModuleNotFoundError: No module named 'settings'` | `DJANGO_SETTINGS_MODULE` unset or wrong package path | Set it in the entrypoint or pass `--settings`; verify with `python -c` |
| Works in `runserver`, fails in tests | Test settings import a different module | Print the module in a test; align `pytest.ini`/`pyproject.toml` or the test runner |
| `Apps aren't loaded yet` | Model imported at app-registry time | Move the import inside the function or use `apps.get_model` |
| Duplicate signal handlers | `ready()` runs more than once or is imported twice | Idempotent registration or a single `signals.py` connected from `ready()` |
| Migration history diverges per environment | Different settings select different app sets | Compare `showmigrations` across environments; keep `INSTALLED_APPS` stable |
| Two apps share a label | Same `label` in two `AppConfig`s | Set an explicit unique `label` |

## Reporting

When finishing a layout change, report: the project package name, the settings module(s), the apps added or moved, the affected entrypoints, the migration status and the checks run. If a layout decision belongs to a child skill, say so and name it.
