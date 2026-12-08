# Sources

Opened during authoring on **2026-12-08**. Versions are orientation points; discover the installed set from the environment or lockfile.

| Source | URL | Version / claim checked | Checked |
|---|---|---|---|
| DRF, *Release notes* | https://www.django-rest-framework.org/community/release-notes/ | 3.18.3 (2026-10-06); 3.18.0 dropped Django 4.2–5.1 and changed `many=True` errors to a dict; 3.18.2 hardened content negotiation | 2026-12-08 |
| DRF on PyPI | https://pypi.org/project/djangorestframework/ | 3.18.3; Python ≥ 3.10; Django ≥ 5.2 | 2026-12-08 |
| DRF, *Serializers* | https://www.django-rest-framework.org/api-guide/serializers/ | Field types, validation hooks, nested writes, `ModelSerializer` behavior | 2026-12-08 |
| DRF, *Serializer fields* | https://www.django-rest-framework.org/api-guide/fields/ | `read_only`, `write_only`, `source`, defaults | 2026-12-08 |
| DRF, *Viewsets* | https://www.django-rest-framework.org/api-guide/viewsets/ | Actions, `get_queryset`, `get_serializer_class`, router integration | 2026-12-08 |
| DRF, *Routers* | https://www.django-rest-framework.org/api-guide/routers/ | `SimpleRouter` vs `DefaultRouter`, `basename`, generated URL names | 2026-12-08 |
| DRF, *Pagination* | https://www.django-rest-framework.org/api-guide/pagination/ | `PageNumberPagination`, `LimitOffsetPagination`, `CursorPagination`, page-size settings | 2026-12-08 |
| DRF, *Filtering* | https://www.django-rest-framework.org/api-guide/filtering/ | `DjangoFilterBackend`, `OrderingFilter`, search fields | 2026-12-08 |
| DRF, *Throttling* | https://www.django-rest-framework.org/api-guide/throttling/ | Anonymous/user/scoped throttles, cache dependency, `NUM_PROXIES`, race conditions, not a security measure, `Retry-After` | 2026-12-08 |
| DRF, *Permissions* | https://www.django-rest-framework.org/api-guide/permissions/ | Permission classes and object-level checks | 2026-12-08 |
| DRF, *Exceptions* | https://www.django-rest-framework.org/api-guide/exceptions/ | Error response shapes and status codes | 2026-12-08 |
| DRF, *Schemas* | https://www.django-rest-framework.org/api-guide/schemas/ | Schema generation and OpenAPI support | 2026-12-08 |
| DRF, *Versioning* | https://www.django-rest-framework.org/api-guide/versioning/ | URL, namespace, header and query-parameter schemes | 2026-12-08 |
| drf-spectacular documentation | https://drf-spectacular.readthedocs.io/en/latest/ | 0.30.0; `extend_schema`, settings, client generation | 2026-12-08 |
| drf-spectacular changelog | https://drf-spectacular.readthedocs.io/en/latest/changelog.html | 0.30.0 (2026-07-06); OpenAPI 3.2 schema validation | 2026-12-08 |
| Django, *Database access optimization* | https://docs.djangoproject.com/en/6.1/topics/db/optimization/ | `select_related`/`prefetch_related` and query-count discipline | 2026-12-08 |
| Django, *Asynchronous support* | https://docs.djangoproject.com/en/6.1/topics/async/ | Transactions unsupported in async mode as of 6.1 | 2026-12-08 |

## Version caveats

- **DRF 3.18 requires Django 5.2+ and Python 3.10+.** A project on Django 4.2 must stay on DRF 3.17.x or upgrade Django first.
- **The `many=True` error shape changed in 3.18.** Error-parsing clients and tests written against the list shape will fail after the upgrade; this is a library-level breaking change, not a serializer bug.
- **Throttling depends on the cache.** A configured rate is only meaningful if the cache is shared across processes; the default `LocMemCache` makes each worker independent.
- **drf-spectacular is a separate release cadence from DRF.** A schema feature may require a newer drf-spectacular than the one installed; check both versions.
- **No API, server or test suite was executed for this skill.** Claims come from official documentation; nothing here is a benchmark result.
