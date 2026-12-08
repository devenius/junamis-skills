# Request path

Django turns an HTTP request into a response through a fixed pipeline. Debug by following that pipeline in order and recording what each stage observes.

## Lifecycle

1. **Server** hands the request to the WSGI or ASGI handler.
2. **Request middleware** runs top-down (for example security, sessions, CSRF, authentication, messages).
3. **URL resolver** walks the root URLconf, applying `include()` boundaries and converters until a view is found.
4. **View middleware** hooks (`process_view` in the classic middleware style) run.
5. **View** executes: function-based or class-based, sync or async. It reads `request`, validates input, calls the ORM or a service, and returns an `HttpResponse`.
6. **Template response middleware** and **response middleware** run bottom-up (context processors have already rendered templates when the response is rendered).
7. **Exception middleware** converts an exception into a response (`404`, `403`, `500`) or re-raises it.

Middleware is a nested stack: the order in `MIDDLEWARE` is the order of request processing and the reverse order of response processing.

## URL resolution

- Patterns are tried in declaration order; the first match wins.
- `include()` mounts another URLconf under a prefix.
- `app_name` plus `namespace` gives every app's URL names a unique prefix; reverse with `app:name`.
- `path()` uses converters (`<int:pk>`); `re_path()` uses regular expressions.
- `APPEND_SLASH` (with `CommonMiddleware`) redirects a missing trailing slash when a matching pattern exists; this can turn a 404 into a redirect and surprises clients that do not follow redirects.
- Named URLs are stable contracts; hard-coded paths break when a prefix changes.

## Views

| Style | Use when | Watch |
|---|---|---|
| Function view | Small, explicit logic; easy decorators | Manual method and auth checks |
| Class-based generic view | Standard list/detail/create/update patterns | Implicit context names, `get_queryset` overrides, mixin order |
| `ViewSet`/router (DRF) | API resources with shared queryset/permissions | Routing magic; action-level overrides |
| Async view | I/O-bound concurrency under ASGI | Synchronous ORM calls; transaction support |

Class-based views are composition by inheritance. Read the MRO and the overridden hooks (`dispatch`, `get_queryset`, `get_context_data`, `form_valid`) before changing one; a mixin placed after the base class may never run.

## Templates

- Template loaders and `DIRS` decide which template wins; two apps with `detail.html` silently shadow each other unless names are app-scoped (`orders/detail.html`).
- Context processors run for every template response; a slow processor slows every page.
- Auto-escaping is on for HTML by default. Use `|safe` and `mark_safe()` only on trusted content; user input is never trusted.
- Template partials (`{% partialdef %}`/`{% partial %}`) are a Django 6.0 feature; do not use them in older projects.

## Async boundaries

Django 6.1 documentation states:

- async views work under WSGI but run in a one-off event loop; the concurrency benefit requires ASGI;
- the synchronous ORM API is async-unsafe and raises `SynchronousOnlyOperation` in an async context;
- QuerySet methods that hit the database have `a`-prefixed variants, and `async for` works on QuerySets;
- **transactions do not work in async mode**: write the transactional unit as a synchronous function and call it with `sync_to_async()`;
- persistent database connections (`CONN_MAX_AGE`) should be disabled in async mode in favor of database-level pooling;
- a sync middleware between an ASGI server and an async view forces thread adaptation.

Source: https://docs.djangoproject.com/en/6.1/topics/async/

Do not set `DJANGO_ALLOW_ASYNC_UNSAFE` to silence the error in production; it can corrupt data under concurrency.

## Debugging table

| Observation | Check | Likely cause |
|---|---|---|
| 404 on a path that exists | `python manage.py show_urls` (if available) or `resolve()` in a shell; compare trailing slash | Pattern order, missing include, wrong prefix |
| 403 on POST | CSRF token present; cookie sent; `CSRF_TRUSTED_ORIGINS`; proxy scheme | CSRF cookie not sent over HTTPS, origin mismatch, proxy header |
| 500 only in production | `DEBUG`, logs, exception middleware | Missing setting, host restriction, static/media gap |
| Redirect loop | `SECURE_SSL_REDIRECT`, proxy header, health check path | Proxy not trusted or health check redirected |
| Slow page | Query count, template processors, middleware timing | N+1, unbounded list, heavyweight context processor |
| `SynchronousOnlyOperation` | Whether the view is async and calls the sync ORM | Async/sync mismatch |

Useful commands:

```bash
python manage.py check
python manage.py findstatic <path> --verbosity 2
python manage.py shell -c "from django.urls import resolve; print(resolve('/path/'))"
```

For a request-level reproduction, write a test with the Django test client (or `pytest-django`'s `client` fixture) and assert status, redirect target and context before changing code.
