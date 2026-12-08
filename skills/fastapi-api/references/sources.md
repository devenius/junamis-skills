# Sources and version notes

## When to load this reference

Load when an API-surface recommendation depends on a FastAPI, Pydantic, OpenAPI or RFC version, or when recording what was reviewed for a contract change. Record the page, the version selector and the access date; do not cite an unopened page.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| FastAPI release notes | 0.165.2, 2026-12-05 | Current release and behavior changes | Opened 2026-12-08 |
| FastAPI 0.165.2 `applications.py` | 0.165.2 | `openapi_version="3.1.0"`, `separate_input_output_schemas=True` | Opened 2026-12-08 |
| FastAPI release notes | 0.132.0, 2026-02-23 | `strict_content_type` default | Opened 2026-12-08 |
| FastAPI release notes | 0.164.0 / 0.165.0 | `max_body_size` in 0.164.0; `form_limits` in 0.165.0 | Opened 2026-12-08 |
| FastAPI, Response Model | living page | `response_model` validation and filtering | Opened 2026-12-08 |
| FastAPI, Handling Errors | living page | 422 shape, `HTTPException`, handlers | Opened 2026-12-08 |
| FastAPI, Bigger Applications | living page | Router composition and route order | Opened 2026-12-08 |
| FastAPI, Path Operation Configuration | living page | Tags, summaries, `operation_id`, `deprecated` | Opened 2026-12-08 |
| FastAPI, Request Body Limits | living page | `max_body_size`, `form_limits`, 413/400 | Opened 2026-12-08 |
| FastAPI, Strict Content-Type | living page | JSON content-type enforcement | Opened 2026-12-08 |
| Pydantic, Models and Fields | 2.x, living pages | `ConfigDict`, extra, constraints, serialization | Opened 2026-12-08 |
| Pydantic, Migration guide | 2.x, living page | Pydantic 1 to 2 API changes | Opened 2026-12-08 |
| RFC 9110, HTTP Semantics | June 2022 | Status and method semantics | Opened 2026-12-08 |
| RFC 9457, Problem Details | July 2023 | Error media type and object model | Opened 2026-12-08 |
| RFC 6585, Additional Status Codes | April 2012 | 429 and `Retry-After` | Opened 2026-12-08 |
| OpenAPI Specification | 3.2.1, 2026-09-10 | Document structure and schema dialect | Opened 2026-12-08 |
| OWASP API Security Top 10 | 2023 edition | BOLA, property-level authorization, consumption | Opened 2026-12-08 |

## Version-dependent behavior

- **OpenAPI dialect.** FastAPI 0.165.2 emits OpenAPI 3.1.0 by default. 3.0 uses a different JSON Schema subset and `nullable`; a project that sets `openapi_version="3.0.2"` accepts different keywords.
- **Input/output schemas.** `separate_input_output_schemas=True` is the default in 0.165.2. Generated clients see distinct request and response schemas; disabling it changes the document and may change codegen.
- **Validation body.** FastAPI's default 422 body includes `type`, `loc`, `msg`, `input` and sometimes `ctx`. The exact keys come from Pydantic; a custom handler is required for a stable public shape.
- **Content type.** `strict_content_type` defaults to `True` since 0.132.0. Clients that omit `Content-Type` on JSON bodies are rejected.
- **Body limits.** `max_body_size` exists since 0.164.0; `form_limits` since 0.165.0. The 413/400 split and inheritance rules are version-specific.
- **Pydantic.** FastAPI 0.165.2 requires Pydantic `>=2.9.0`; Pydantic 1 idioms do not apply. `model_dump()` replaces `.dict()`, and `ConfigDict` replaces `class Config`.
- **Status behavior.** `HTTPException` and security-scheme defaults (for example `HTTPBearer` 401 versus pre-0.122.0 403) change across releases; confirm before documenting a client contract.

## Claim-to-source map

| Claim | Source |
|---|---|
| OpenAPI 3.1.0 is the default | FastAPI 0.165.2 `applications.py` |
| Input and output schemas are separated by default | FastAPI 0.165.2 `applications.py` |
| `response_model` validates and filters output | FastAPI, Response Model |
| Default 422 body includes `input` | FastAPI, Handling Errors; Pydantic error schema |
| `strict_content_type` default since 0.132.0 | FastAPI release notes |
| `max_body_size` since 0.164.0 and 413 on excess | FastAPI release notes; Request Body Limits |
| Form parser limits return 400 | FastAPI, Request Body Limits |
| `extra='ignore'` is the Pydantic default | Pydantic, Models |
| Pydantic 1 `.dict()`/`class Config` differ from 2 | Pydantic, Migration guide |
| Problem details use `application/problem+json` and a stable `type` | RFC 9457 |
| 429 may include `Retry-After` | RFC 6585 |
| Pagination cursor must use a unique tie-breaker | First-party guidance; no HTTP standard mandates a model |

## Recording new evidence

Capture the page title, version or date shown, the section, the URL and the access date. Prefer FastAPI, Pydantic, the OpenAPI Initiative, the RFC Editor and OWASP. Do not treat a generated snippet, a search result or a blog post as primary evidence.

## Sources

- FastAPI, *Release Notes*. https://fastapi.tiangolo.com/release-notes/ — accessed 2026-12-08.
- FastAPI 0.165.2, `applications.py`. https://github.com/fastapi/fastapi/blob/0.165.2/fastapi/applications.py — accessed 2026-12-08.
- FastAPI, *Response Model*. https://fastapi.tiangolo.com/tutorial/response-model/ — accessed 2026-12-08.
- FastAPI, *Handling Errors*. https://fastapi.tiangolo.com/tutorial/handling-errors/ — accessed 2026-12-08.
- FastAPI, *Bigger Applications*. https://fastapi.tiangolo.com/tutorial/bigger-applications/ — accessed 2026-12-08.
- FastAPI, *Path Operation Configuration*. https://fastapi.tiangolo.com/tutorial/path-operation-configuration/ — accessed 2026-12-08.
- FastAPI, *Request Body Limits*. https://fastapi.tiangolo.com/advanced/request-body-limits/ — accessed 2026-12-08.
- FastAPI, *Strict Content-Type Checking*. https://fastapi.tiangolo.com/advanced/strict-content-type/ — accessed 2026-12-08.
- Pydantic, *Models*. https://docs.pydantic.dev/latest/concepts/models/ — accessed 2026-12-08.
- Pydantic, *Fields*. https://docs.pydantic.dev/latest/concepts/fields/ — accessed 2026-12-08.
- Pydantic, *Migration guide*. https://docs.pydantic.dev/latest/migration/ — accessed 2026-12-08.
- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-08.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-08.
- RFC 6585, *Additional HTTP Status Codes*, April 2012. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-08.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-08.
- OWASP, *OWASP API Security Top 10 — 2023*. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-08.
