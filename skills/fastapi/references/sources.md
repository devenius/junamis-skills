# Sources and version notes

## When to load this reference

Load when a FastAPI claim depends on a version or date, when recording what was reviewed, or when a project's installed versions differ from the anchors. Do not cite a page that was not opened; record the access date and the version selector actually used.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| FastAPI release notes | 0.165.2, 2026-12-05 | Current release, fixes, behavior changes | Opened 2026-12-08 |
| FastAPI release notes | 0.162.6, 2026-11-13 | Python 3.10 support dropped | Opened 2026-12-08 |
| FastAPI release notes | 0.132.0, 2026-02-23 | `strict_content_type` default and CSRF rationale | Opened 2026-12-08 |
| FastAPI release notes | 0.164.0 / 0.165.0 | `max_body_size` in 0.164.0; `form_limits` in 0.165.0 | Opened 2026-12-08 |
| FastAPI 0.165.2 `pyproject.toml` | 0.165.2 | Python `>=3.11`, Pydantic `>=2.9.0`, Starlette `>=1.6.0` | Opened 2026-12-08 |
| FastAPI 0.165.2 `applications.py` | 0.165.2 | `openapi_version="3.1.0"`, `separate_input_output_schemas=True` | Opened 2026-12-08 |
| FastAPI, Lifespan Events | living page | Lifespan recommended; startup/shutdown deprecated; sub-app behavior | Opened 2026-12-08 |
| FastAPI, Dependencies with yield | living page | Cleanup order, `scope="function"` versus `"request"` | Opened 2026-12-08 |
| FastAPI, Bigger Applications | living page | `APIRouter`, include order, router dependencies | Opened 2026-12-08 |
| FastAPI, Response Model | living page | Output validation and filtering | Opened 2026-12-08 |
| FastAPI, Settings | living page | `pydantic-settings`, cached settings, overrides | Opened 2026-12-08 |
| FastAPI, Concurrency and async / await | living page | Threadpool execution for plain `def` | Opened 2026-12-08 |
| FastAPI, FastAPI CLI | living page | `fastapi dev`/`run`, `FASTAPI_ENV`, entrypoint | Opened 2026-12-08 |
| FastAPI, Strict Content-Type and Request Body Limits | living pages | `strict_content_type`, `max_body_size`, `form_limits`, 413/400 | Opened 2026-12-08 |
| FastAPI, Testing Events | living page | Lifespan runs only inside `with TestClient(app)` | Opened 2026-12-08 |
| Pydantic, Models | 2.x, living page | `ConfigDict`, extra default `ignore`, `from_attributes` | Opened 2026-12-08 |
| Starlette, Middleware | 1.x, living page | `TrustedHostMiddleware`, `www_redirect` default, middleware order | Opened 2026-12-08 |
| Uvicorn, Settings | master, living page | Proxy headers default, `forwarded-allow-ips`, graceful shutdown | Opened 2026-12-08 |
| ASGI, Lifespan Protocol | living spec | Startup/shutdown event semantics | Opened 2026-12-08 |
| PyPI JSON API | checked 2026-12-08 | fastapi 0.165.2, pydantic 2.14.4, starlette 1.10.0, uvicorn 0.56.0 | Opened 2026-12-08 |

## Version-dependent behavior

- **Python floor.** FastAPI 0.162.6 dropped Python 3.10; 0.165.2 declares `requires-python = ">=3.11"`. A project on Python 3.9/3.10 cannot upgrade without an interpreter move.
- **Pydantic floor.** FastAPI 0.165.2 requires Pydantic `>=2.9.0`. Pydantic 1 models must migrate to native Pydantic 2 idioms; pinning Pydantic 1 or relying on the `pydantic.v1` namespace is not a supported combination with this FastAPI release.
- **Starlette floor.** FastAPI 0.165.2 requires Starlette `>=1.6.0`. Middleware names and arguments are Starlette's; verify the installed Starlette, not a tutorial.
- **Content-Type strictness.** `strict_content_type=True` has been the default since 0.132.0. It rejects JSON requests without a valid JSON `Content-Type`; older clients may need fixing rather than disabling the check.
- **Body limits.** `max_body_size` exists since 0.164.0; `form_limits` since 0.165.0. Exceeding `max_body_size` returns 413 when the response has not started; parser form limits return 400.
- **OpenAPI output.** FastAPI 0.165.2 emits OpenAPI 3.1.0 and separates input/output schemas by default. A service pinned to `openapi_version="3.0.2"` or `separate_input_output_schemas=False` produces a different document.
- **Security-scheme errors.** In 0.165.2, `HTTPBearer(auto_error=True)` raises 401 with `WWW-Authenticate`; releases before 0.122.0 raised 403. Verify before documenting a client contract.
- **CLI environment.** `fastapi dev` sets `FASTAPI_ENV=development` before importing the app and preserves an existing value; `fastapi run` leaves it unchanged. Confirm the installed CLI behavior with `fastapi --help`.

## Claim-to-source map

| Claim | Source |
|---|---|
| FastAPI 0.165.2 released 2026-12-05 | FastAPI release notes |
| Python 3.10 support dropped in 0.162.6 | FastAPI release notes |
| Python `>=3.11`, Pydantic `>=2.9.0`, Starlette `>=1.6.0` | FastAPI 0.165.2 `pyproject.toml` |
| Lifespan is the recommended startup/shutdown mechanism | FastAPI, Lifespan Events |
| A mounted sub-app's lifespan does not run | FastAPI, Lifespan Events |
| `scope="function"` closes before the response; default is request scope | FastAPI, Dependencies with yield |
| Router dependencies run before decorator and parameter dependencies | FastAPI, Bigger Applications |
| `response_model` validates and filters output | FastAPI, Response Model |
| Lifespan runs only inside `with TestClient(app)` | FastAPI, Testing Events |
| Pydantic ignores unknown fields by default | Pydantic, Models (`extra='ignore'` default) |
| OpenAPI defaults to 3.1.0 and separate input/output schemas | FastAPI 0.165.2 `applications.py` |
| `strict_content_type` default since 0.132.0 | FastAPI release notes |
| `max_body_size` since 0.164.0 and `form_limits` since 0.165.0, 413 on excess | FastAPI release notes and Request Body Limits |
| Proxy headers are enabled but restricted to trusted IPs | Uvicorn, Settings |
| `TrustedHostMiddleware` rejects invalid hosts with 400 and `www_redirect` defaults to `True` | Starlette, Middleware |

## Recording new evidence

Record the page title, the version selector or release date shown on the page, the section, the URL and the access date. Prefer the official FastAPI, Pydantic, Starlette, Uvicorn and ASGI sources. A search result, generated summary or blog post is a lead, not primary evidence. Do not invent a release date, a default or an API name.

If the installed version is unknown, say so and give the discovery command rather than assuming the latest behavior.

## Sources

- FastAPI, *Release Notes* (0.165.2, 2026-12-05; 0.164.0, 2026-11-18; 0.162.6, 2026-11-13; 0.132.0, 2026-02-23). https://fastapi.tiangolo.com/release-notes/ — accessed 2026-12-08.
- FastAPI 0.165.2, `pyproject.toml`. https://github.com/fastapi/fastapi/blob/0.165.2/pyproject.toml — accessed 2026-12-08.
- FastAPI 0.165.2, `applications.py`. https://github.com/fastapi/fastapi/blob/0.165.2/fastapi/applications.py — accessed 2026-12-08.
- FastAPI 0.165.2, `security/http.py`. https://github.com/fastapi/fastapi/blob/0.165.2/fastapi/security/http.py — accessed 2026-12-08.
- FastAPI, *Lifespan Events*. https://fastapi.tiangolo.com/advanced/events/ — accessed 2026-12-08.
- FastAPI, *Dependencies with yield*. https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/ — accessed 2026-12-08.
- FastAPI, *Bigger Applications*. https://fastapi.tiangolo.com/tutorial/bigger-applications/ — accessed 2026-12-08.
- FastAPI, *Response Model*. https://fastapi.tiangolo.com/tutorial/response-model/ — accessed 2026-12-08.
- FastAPI, *Settings and Environment Variables*. https://fastapi.tiangolo.com/advanced/settings/ — accessed 2026-12-08.
- FastAPI, *Concurrency and async / await*. https://fastapi.tiangolo.com/async/ — accessed 2026-12-08.
- FastAPI, *FastAPI CLI*. https://fastapi.tiangolo.com/fastapi-cli/ — accessed 2026-12-08.
- FastAPI, *Testing Events: lifespan and startup/shutdown*. https://fastapi.tiangolo.com/advanced/testing-events/ — accessed 2026-12-08.
- FastAPI, *Strict Content-Type Checking*. https://fastapi.tiangolo.com/advanced/strict-content-type/ — accessed 2026-12-08.
- FastAPI, *Request Body Limits*. https://fastapi.tiangolo.com/advanced/request-body-limits/ — accessed 2026-12-08.
- Pydantic, *Models*. https://docs.pydantic.dev/latest/concepts/models/ — accessed 2026-12-08.
- Starlette, *Middleware*. https://starlette.dev/middleware/ — accessed 2026-12-08.
- Uvicorn, *Settings*. https://raw.githubusercontent.com/encode/uvicorn/master/docs/settings.md — accessed 2026-12-08.
- ASGI, *Lifespan Protocol*. https://asgi.readthedocs.io/en/latest/specs/lifespan.html — accessed 2026-12-08.
