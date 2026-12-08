# Sources

All pages below were opened during authoring on **2026-12-08**. Versions are orientation points; the installed project versions must be discovered from the environment or lockfile.

| Source | URL | Version / claim checked | Checked |
|---|---|---|---|
| Django, *Download Django* | https://www.djangoproject.com/download/ | Latest official release 6.1.4; supported series 5.2 LTS, 6.0, 6.1 | 2026-12-08 |
| Django, *FAQ: Installation* | https://docs.djangoproject.com/en/6.1/faq/install/ | Python support: 6.1 → 3.12–3.15; 6.0 → 3.12–3.14; 5.2 → 3.10–3.14 | 2026-12-08 |
| Django, *6.1 release notes* | https://docs.djangoproject.com/en/6.1/releases/6.1/ | 2026-08-05; fetch modes, DB-level `on_delete`, `MAILERS`, calendar versioning | 2026-12-08 |
| Django, *6.0 release notes* | https://docs.djangoproject.com/en/6.1/releases/6.0/ | 2025-12-03; CSP, template partials, Tasks, `DEFAULT_AUTO_FIELD` → `BigAutoField` | 2026-12-08 |
| Django, *Asynchronous support* | https://docs.djangoproject.com/en/6.1/topics/async/ | Async views, `a`-prefixed ORM methods, `SynchronousOnlyOperation`, transactions unsupported in async mode | 2026-12-08 |
| Django, *Settings* | https://docs.djangoproject.com/en/6.1/topics/settings/ | `DJANGO_SETTINGS_MODULE`, `--settings`, Python path syntax | 2026-12-08 |
| Django, *Settings reference* | https://docs.djangoproject.com/en/6.1/ref/settings/ | `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `SECURE_PROXY_SSL_HEADER` and security settings | 2026-12-08 |
| Django, *Applications* | https://docs.djangoproject.com/en/6.1/ref/applications/ | `INSTALLED_APPS`, `AppConfig`, `ready()`, app registry | 2026-12-08 |
| Django, *URL dispatcher* | https://docs.djangoproject.com/en/6.1/topics/http/urls/ | Resolution order, `include()`, namespaces | 2026-12-08 |
| Django, *Migrations* | https://docs.djangoproject.com/en/6.1/topics/migrations/ | `makemigrations`, `sqlmigrate`, `showmigrations`, data migrations | 2026-12-08 |
| Django, *Deployment checklist* | https://docs.djangoproject.com/en/6.1/howto/deployment/checklist/ | `check --deploy`, `DEBUG`, hosts, cookie/HTTPS settings, `SECRET_KEY` | 2026-12-08 |
| Django, *Security in Django* | https://docs.djangoproject.com/en/6.1/topics/security/ | CSRF, clickjacking, HTTPS/SSL, secret handling | 2026-12-08 |
| Django, *Database access optimization* | https://docs.djangoproject.com/en/6.1/topics/db/optimization/ | `select_related`, `prefetch_related`, query-count awareness | 2026-12-08 |
| Django, *Signals* | https://docs.djangoproject.com/en/6.1/topics/signals/ | Synchronous and asynchronous sending, `transaction.on_commit` interaction | 2026-12-08 |
| Django, *Testing tools* | https://docs.djangoproject.com/en/6.1/topics/testing/ | `TestCase`, `TransactionTestCase`, test client | 2026-12-08 |
| Django REST framework, *Release notes* | https://www.django-rest-framework.org/community/release-notes/ | 3.18.3 (2026-10-06); 3.18 dropped Django 4.2–5.1 and changed list errors to dict | 2026-12-08 |
| Django REST framework on PyPI | https://pypi.org/project/djangorestframework/ | 3.18.3 requires Python 3.10+ and Django ≥ 5.2 | 2026-12-08 |

## Version caveats

- **Django 6.x is the current line, but many projects run 5.2 LTS or 4.2.** Advice is version-gated: fetch modes and `MAILERS` are 6.1, CSP/partials/Tasks are 6.0, and older projects must not be given 6.x-only idioms.
- **Python support moves between patch releases.** Django 6.1 gained Python 3.15 in 6.1.3, and 5.2 gained 3.14 in 5.2.8. A minor Django version alone does not pin the Python range; check the install FAQ for the exact installed patch.
- **Django REST framework has its own Django range.** DRF 3.18 supports Django 5.2–6.1; a Django upgrade can be blocked by DRF or another third-party app.
- **This register is not a benchmark or a test run.** No Django project, server, container or benchmark was executed for this skill. Claims come from official documentation only.
- The Django documentation is the primary source; the download page and PyPI pages confirm versions. Secondary aggregators were not used as authority.
