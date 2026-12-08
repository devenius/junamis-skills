# Failure modes

Load this when a handler rejects unexpectedly, a layer does not behave, a route is unreachable, or
an error body leaks more than intended.

## Symptoms and causes

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| `Json` extractor returns 415 | Missing `Content-Type: application/json` | Request headers in the test | Send the header; do not loosen the extractor |
| `Json` returns 400/422 with framework text | Default rejection | The rejection type and its body | Custom rejection with a stable shape |
| Compile error: handler not satisfied | Extractor order, missing `State`, or handler arity | Last body extractor; state registration; trait bounds | Reorder; register state; use the right signature |
| Two body extractors | Two `FromRequest` arguments | Extractor list | Keep one, last |
| Every request 500 from `Extension` | Extension/state not added | `layer`/`app_data` before routes | Add it; prefer typed `State` |
| Layer seems not to run | Wrong order; layer applied to the wrong router | `route_layer` vs `layer`; nested router | Reorder; apply at the owning scope |
| Timeout never fires | Timeout inside a buffering/body layer, or handler blocks the runtime | Layer order; blocking calls | Reorder; move blocking work off the runtime |
| Oversized body accepted | Body-limit layer after the body is buffered | Layer position | Move the limit outward; assert 413 |
| 401 on CORS preflight | Auth before CORS/OPTIONS handling | Request order | Answer `OPTIONS` before auth or set CORS outermost |
| Specific route unreachable | Wildcard/nested route shadows it | Route table order | Register the specific path first; add a test |
| Error body contains SQL/path | `Display`/`Debug` of an internal error used in the response | The `IntoResponse`/`ResponseError` impl | Public variant; log cause |
| OpenAPI missing a path/field | Hand-written spec drifted | Compare router paths to the document | Generate from types; add a comparison test |
| 422 for an unauthorized object | Authorization conflated with validation | Where ownership is checked | Validate syntax, then authorize |

## Version boundaries

- axum 0.7 -> 0.8: path syntax moved from `:id` to `{id}`; some middleware and handler APIs changed.
- actix-web 3 -> 4: runtime and middleware APIs changed; `web::` types are the 4.x model.
- tower-http majors change layer names and behaviour; read the installed version's docs.

## Testing checklist

- success: status, content type, body shape;
- rejection: malformed JSON, missing field, invalid value, wrong content type;
- error mapping: each public variant, and one internal error that must not leak;
- middleware: 413, 408/504, 401, preflight, request ID header;
- routing: a specific path and a near-miss that should 404.

Report what was not run. Never claim a test passed without executing it.
