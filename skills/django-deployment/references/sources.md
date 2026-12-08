# Sources: Django deployment

Checked 2026-12-08. Versions are orientation points; discover the project's installed Django, Python, server and worker versions from the deployment artifact and lockfile.

| Claim | Source | Version / date |
|---|---|---|
| Django 6.1.4 is the latest release; 5.2 LTS (5.2.20) is supported; 6.0 and 6.1 are current feature releases | https://www.djangoproject.com/download/ | Accessed 2026-12-08 |
| Django 6.1 supports Python 3.12–3.15; Django 5.2 supports Python 3.10–3.14 | https://docs.djangoproject.com/en/6.1/faq/install/ | Django 6.1 docs, accessed 2026-12-08 |
| Deployment checklist, WSGI/ASGI options, static files and server guidance | https://docs.djangoproject.com/en/6.1/howto/deployment/ | Accessed 2026-12-08 |
| Security deployment checklist derived from `check --deploy` | https://docs.djangoproject.com/en/6.1/howto/deployment/checklist/ | Accessed 2026-12-08 |
| `STATIC_ROOT`, `collectstatic`, manifest storage | https://docs.djangoproject.com/en/6.1/howto/static-files/deployment/ | Accessed 2026-12-08 |
| `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `SECURE_*`, `STORAGES`, proxy settings | https://docs.djangoproject.com/en/6.1/ref/settings/ | Accessed 2026-12-08 |
| Migration planning and backward-compatible changes | https://docs.djangoproject.com/en/6.1/topics/migrations/ | Accessed 2026-12-08 |
| `check --deploy` command | https://docs.djangoproject.com/en/6.1/ref/django-admin/#check | Accessed 2026-12-08 |

## Version caveats

- `STORAGES` replaced `STATICFILES_STORAGE` and `DEFAULT_FILE_STORAGE`; older pinned projects and third-party backends may still use the old settings.
- `check --deploy` warning IDs and messages change between releases; quote the installed output.
- Server and worker packages (Gunicorn, Uvicorn, Daphne, Hypercorn, Celery, RQ, Django-Q) have independent release cycles; read their installed documentation.
- Platform behaviour (container termination grace, health probe semantics, CDN caching) comes from the platform's documentation, not Django's.
