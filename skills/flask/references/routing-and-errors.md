# Routing, responses and error handling

## When to load this reference

Load when designing URL rules, converters, trailing-slash behavior, JSON response shapes or error handlers.

## URL rules

- `@app.route("/items")` answers `GET` by default. Use `methods=[...]` or the `@app.get`/`@app.post` shortcuts.
- `GET` implies `HEAD`; `OPTIONS` is answered automatically unless `PROVIDE_AUTOMATIC_OPTIONS` (3.1+) or a per-route setting disables it.
- Converters: `string` (default, no slash), `int`, `float`, `path` (allows slashes), `uuid`. Custom converters are Werkzeug classes.
- A rule ending in `/` is a branch: `/projects` redirects (308) to `/projects/`. A rule without it returns 404 for the extra slash. Pick one canonical form and test both.
- Literal rules should be declared before parameter rules that could capture them, for example `/users/me` before `/users/<int:id>`.

## Building URLs

Use `url_for("bp.view", **values)` instead of hard-coded paths. It handles `APPLICATION_ROOT`, escaping and unknown values (appended as query arguments). Inside a blueprint view or template, `url_for(".index")` refers to the same blueprint. `url_for` fails at request time if the endpoint does not exist, which is a useful route test.

## Response conversion

Flask turns a view return value into a response:

| Return value | Result |
|---|---|
| `Response` | Used directly |
| `str` | `text/html` body, 200 |
| `dict` or `list` | `jsonify`, `application/json` |
| Generator/iterator | Streaming response |
| `(body, status)` | Status overridden |
| `(body, headers)` | Headers replace existing ones |
| `(body, status, headers)` | Both overridden |
| Valid WSGI callable | Converted into a response |

`jsonify` uses the app's `JSONProvider` (`app.json`), not a global encoder. Datetimes, `Decimal` and other non-JSON types need explicit conversion or a provider hook. For JSON APIs, return a dict with an explicit status rather than relying on defaults, and set `Content-Type` deliberately.

## JSON error handlers

```python
from flask import jsonify
from werkzeug.exceptions import HTTPException

@app.errorhandler(HTTPException)
def handle_http_error(e):
    response = e.get_response()
    response.data = jsonify(
        error={"code": e.code, "name": e.name, "message": e.description}
    ).get_data()
    response.content_type = "application/json"
    return response
```

- Handler lookup is by code first, then by class hierarchy; the most specific class wins.
- Blueprint handlers take precedence over app handlers for requests the blueprint routed, except 404/405 from routing.
- A `500` handler receives an `InternalServerError`; the original exception is `e.original_exception`.
- The status of the handler's response is not set from the handler's code automatically; return it explicitly, or reuse `e.get_response()`.
- Never return traceback text or SQL to the client when `DEBUG` is off. Log the exception server-side with a request id.

## Content negotiation

If the same app serves HTML and JSON, branch on `request.accept_mimetypes.best_match(["application/json", "text/html"])` or on a path prefix (`/api/`) rather than on `request.is_json` alone. A browser sending `Accept: */*` should get HTML; a client sending `Accept: application/json` should get JSON. Include `Vary: Accept` when a cached response depends on negotiation.

## Request data

- `request.args` for query strings, `request.form` for form bodies, `request.json`/`request.get_json()` for JSON (415 when the content type is not JSON), `request.files` for uploads.
- `request.json` raises on invalid JSON; validate the shape before indexing.
- Size limits belong to `MAX_CONTENT_LENGTH`, `MAX_FORM_MEMORY_SIZE` and `MAX_FORM_PARTS`, not to hand-rolled reads of the stream.

## Testing routing

```python
def test_unknown_route_is_json(client):
    response = client.get("/api/nope")
    assert response.status_code == 404
    assert response.is_json
```

Assert status, content type and the parsed body (`response.json`), not raw string fragments. Cover a 404, a 405 (wrong method), a 400 (bad input) and a redirect for the trailing-slash branch.
