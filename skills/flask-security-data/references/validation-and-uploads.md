# Validation, uploads and secrets

## When to load this reference

Load when choosing how to validate request input, handling file uploads, or deciding where secrets live and what must never be logged.

## Validation choices

| Tool | Best for | Watch |
|---|---|---|
| WTForms / Flask-WTF | HTML forms, CSRF integration, file fields | Form encoding, not JSON |
| marshmallow | Explicit schemas, JSON, serialization | `unknown` policy defaults to raise; set deliberately |
| Pydantic | Typed JSON models, FastAPI-like reuse | Major-version idioms; `extra` policy |
| Hand-written | Tiny payloads, no dependency | Easy to miss bounds and unknown fields |

Principles:

- Parse, then validate, then use. Never index untrusted input before checking it.
- For security-sensitive payloads reject unknown fields (`extra="forbid"` or `unknown=RAISE`), so a typo or a mass-assignment attempt is visible.
- Enforce type, range, length, enum and format; map failures to 400 (malformed) or 422 (semantically invalid), and conflicts to 409.
- Separate form, JSON and query sources; do not silently merge them.
- Bound resources: `MAX_CONTENT_LENGTH`, `MAX_FORM_MEMORY_SIZE`, `MAX_FORM_PARTS` (Flask 3.1+), and a per-route `Request.max_content_length` where needed.
- Return an explicit error envelope, not a stack trace.

```python
from pydantic import BaseModel, ConfigDict, Field

class ItemIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=1, max_length=200)
    quantity: int = Field(ge=1, le=1000)
```

## File uploads

Risks: path traversal, overwriting files, executable content served back, decompression bombs, memory exhaustion.

```python
import uuid
from pathlib import Path
from werkzeug.utils import secure_filename

ALLOWED = {"png": ".png", "jpeg": ".jpg"}   # keyed by sniffed content, not Content-Type

@app.post("/avatar")
def upload():
    f = request.files["avatar"]
    head = f.stream.read(16)           # magic bytes decide the type
    f.stream.seek(0)
    kind = sniff_image(head)           # your sniffer: b"\x89PNG..." -> "png", b"\xff\xd8\xff" -> "jpeg"
    if kind not in ALLOWED:
        abort(415)
    name = f"{uuid.uuid4().hex}{ALLOWED[kind]}"
    f.save(UPLOAD_DIR / name)          # UPLOAD_DIR outside the web root
    return {"stored": name}, 201
```

- Never use the client filename as the stored path. `secure_filename` is a sanitizer, not an authorization; a UUID plus an allow-listed extension is stronger.
- Validate the actual content (magic bytes), not only the declared `Content-Type`.
- Enforce a size limit before saving; stream to a temp file for large bodies.
- Store outside the static/web root, or in object storage; serve through a view with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
- Scan untrusted files if they are redistributed; restrict the destination directory permissions.
- Clean up orphans and enforce per-user quotas.

## Secrets

- `SECRET_KEY`, database URLs, API keys and signing keys come from the environment or a secret store, required at startup with no code default.
- Use `SECRET_KEY_FALLBACKS` (Flask 3.1+) to rotate session signing without invalidating everyone.
- Do not log cookies, authorization headers, tokens, passwords or full request bodies. Redact in error handlers and exception reporting.
- Do not return internal exception text, SQL or config to clients; log it server-side with a request id.
- Keep `.env` untracked; commit only a `.env.example` with names and no values.
- Rotate anything that leaked, and invalidate sessions that depended on it.

## Error mapping

| Condition | Status |
|---|---|
| Malformed JSON / wrong content type | 400 / 415 |
| Missing CSRF token | 400 |
| Not authenticated | 401 (or redirect for browsers) |
| Authenticated but not allowed | 403 (404 to hide existence) |
| Validation failed | 422 |
| Unique / state conflict | 409 |
| Payload too large | 413 |
| Unexpected server error | 500 with a generic body |

## Tests to keep

- Valid input succeeds and persists exactly once.
- Unknown field is rejected, not ignored.
- Oversized body is 413.
- Missing CSRF leaves the DB unchanged.
- Another tenant's id yields 403/404 without leaking existence.
- Upload with `../../etc/passwd` or an HTML content type is rejected or stored inert.
- No secret or token appears in the response or captured logs.
