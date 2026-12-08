# Sources

Opened during authoring on **2026-12-08**. Versions are orientation points; discover the installed set from the environment or lockfile.

| Source | URL | Version / claim checked | Checked |
|---|---|---|---|
| Django, *Download Django* | https://www.djangoproject.com/download/ | Latest official 6.1.4; 5.2 LTS, 6.0 and 6.1 support windows | 2026-12-08 |
| Django, *FAQ: Installation* | https://docs.djangoproject.com/en/6.1/faq/install/ | Python support: 6.1 → 3.12–3.15, 6.0 → 3.12–3.14, 5.2 → 3.10–3.14 | 2026-12-08 |
| Django, *Applications* | https://docs.djangoproject.com/en/6.1/ref/applications/ | `INSTALLED_APPS`, `AppConfig`, `ready()` lifecycle | 2026-12-08 |
| Django, *Settings* | https://docs.djangoproject.com/en/6.1/topics/settings/ | `DJANGO_SETTINGS_MODULE`, `--settings`, conventions | 2026-12-08 |
| Django, *Settings reference* | https://docs.djangoproject.com/en/6.1/ref/settings/ | `ALLOWED_HOSTS`, `DEBUG`, `CSRF_TRUSTED_ORIGINS`, `SECURE_PROXY_SSL_HEADER` | 2026-12-08 |
| Django, *Signals* | https://docs.djangoproject.com/en/6.1/topics/signals/ | Synchronous/asynchronous sending, receiver semantics | 2026-12-08 |
| Django, *Transactions* | https://docs.djangoproject.com/en/6.1/topics/db/transactions/ | `atomic`, `on_commit`, savepoints | 2026-12-08 |
| Django, *Testing tools* | https://docs.djangoproject.com/en/6.1/topics/testing/ | `SimpleTestCase`, `TestCase`, `TransactionTestCase` | 2026-12-08 |
| Django, *Migrations* | https://docs.djangoproject.com/en/6.1/topics/migrations/ | Migration history is per app label; moving models requires a plan | 2026-12-08 |
| Django, *6.0 release notes* | https://docs.djangoproject.com/en/6.1/releases/6.0/ | CSP, template partials, Tasks, `DEFAULT_AUTO_FIELD` → `BigAutoField` | 2026-12-08 |
| Django, *6.1 release notes* | https://docs.djangoproject.com/en/6.1/releases/6.1/ | Fetch modes, DB-level delete options, `MAILERS`, calendar versioning | 2026-12-08 |
| Django, *Asynchronous support* | https://docs.djangoproject.com/en/6.1/topics/async/ | Async ORM, `SynchronousOnlyOperation`, transactions unsupported in async mode | 2026-12-08 |

## Version caveats

- **Django 6.x is current, but 5.2 LTS and 4.2 projects are common.** App registry, settings and default-field behavior must be checked against the installed release; 6.x-only idioms do not belong in older projects.
- **`DEFAULT_AUTO_FIELD` changed in Django 6.0** from `AutoField` to `BigAutoField`. An explicit app-level `default_auto_field` overrides it.
- **Signals are version-sensitive for async receivers**; verify `asend`/async receiver behavior in the installed release.
- **Python version support is per patch release** (for example, Django 6.1 gained Python 3.15 in 6.1.3). Read the install FAQ for the exact version.
- **No Django project, server or test suite was executed for this skill.** The claims come from official documentation; nothing here is a benchmark or an evaluation result.
