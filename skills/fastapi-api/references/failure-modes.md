# Failure modes

## When to load this reference

Load when a FastAPI surface symptom needs a cause and a correction: inconsistent statuses, leaking responses, 422 bodies echoing secrets, OpenAPI that disagrees with the service, unstable operation IDs or pagination that skips rows. It assumes the contract is already decided; contract defects belong to `api-design-rest`.

## Diagnostic table

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| `200` with `{"error": ...}` | Handler returns an envelope instead of raising | Grep for error keys in responses; status matrix | Raise `HTTPException` or return the documented problem response |
| `500` for invalid input | Validation bypassed or a handler raises a generic exception | Send a bad field and read the status | Let Pydantic validate; map domain errors explicitly |
| 422 body contains a password | Default handler includes `input`/`ctx` | Submit a secret field and inspect the body | Custom `RequestValidationError` handler that drops or redacts input |
| Extra JSON fields | Input and output share a model, or ORM object returned | Compare response with the declared schema | Separate models, `response_model`, per-role payload test |
| Client-set `role` or `tenant_id` | Model allows unknown or server-owned fields | Send an unexpected field and see if it persists | `extra="forbid"`, derive server fields after parsing |
| `/docs` shows wrong status | `responses` metadata disagrees with runtime | Diff OpenAPI against the status matrix | Generate from real handlers; review the diff |
| Duplicate `Item-Input`/`Item-Output` schemas | `separate_input_output_schemas=True` | Inspect components | Expected; document it or disable deliberately |
| Generated client churn | Operation IDs change with function names or refactors | Compare operation IDs between builds | Explicit `operation_id` or stable generator function |
| Pagination duplicates | Non-unique sort or offset under writes | Insert while paging; compare IDs | Keyset/cursor with a unique tie-breaker |
| Deep page timeout | Large offset scans the table | Query plan and page latency | Cap offset, move export to a job, add an index |
| Invalid cursor becomes empty page | Cursor parse failure swallowed | Send a malformed cursor | Return 400 with a stable error code |
| Removed field breaks a client | Breaking change shipped as a minor edit | Consumer test or schema diff | Restore the field or version the change |

## OpenAPI drift procedure

1. Generate the document from the application object: `app.openapi()`.
2. Store it as a reviewable artifact or compare it in CI.
3. Diff paths, methods, statuses, request/response schemas, required fields, enums, security schemes and examples.
4. Treat removals, narrowed types, new required fields and changed statuses as breaking.
5. Review examples against fixtures; a schema can be valid while its example is fiction.
6. Keep one source of truth. If the document is authored elsewhere, add a contract test that compares it to the generated one.

## Safe change sequence

- Add the new field or operation first; keep the old one working.
- Make new fields optional with a documented default.
- Deploy the server before asking clients to send the new field.
- Observe error rates by operation and status before removing anything.
- Keep the previous OpenAPI document for the support window.

## Reporting

State the installed FastAPI/Pydantic/OpenAPI versions, the request and response captured, the OpenAPI diff and what was not exercised (real clients, gateway, generated SDK). A unit test that asserts a 422 shape does not prove a partner client parses it.

## Sources

- FastAPI, *Handling Errors*. https://fastapi.tiangolo.com/tutorial/handling-errors/ — accessed 2026-12-08.
- FastAPI, *Response Model*. https://fastapi.tiangolo.com/tutorial/response-model/ — accessed 2026-12-08.
- FastAPI, *Bigger Applications* — route order and include behavior. https://fastapi.tiangolo.com/tutorial/bigger-applications/ — accessed 2026-12-08.
- FastAPI, *Separate OpenAPI Schemas for Input and Output*. https://fastapi.tiangolo.com/how-to/separate-openapi-schemas/ — accessed 2026-12-08.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-08.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-08.
