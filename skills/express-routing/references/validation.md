# Validation at the boundary

Load this when input validation is missing, partial, or its result is discarded.

## Cover every trusted location

| Location | Source | Risk if unvalidated |
|---|---|---|
| `req.params` | Path | Injection into queries; authorization by raw ID |
| `req.query` | Query string | Unbounded arrays/limits; type confusion; parser quirks |
| `req.body` | Parser | Mass assignment; wrong types; oversized structures |
| Headers | Client | Spoofed tenant/role; bad content type |
| Cookies | Client | Tampered state if unsigned |

Validate in the location where the value is used. Do not validate the body and then authorize with an unvalidated `params.id`.

## Assign the parsed result

A common bug is validating into a local variable and then reading the original:

```js
// wrong: parsed value discarded
const parsed = schema.parse(req.body);
await create(req.body);

// right: single source of truth
req.body = schema.parse(req.body);
await create(req.body);
```

Prefer an explicit `req.validated = { body, query, params }` over mutating, if the project allows it; be consistent.

## Coercion and bounds

- Missing values must not coerce to `0` or `false`.
- Page size, array length, string length, numeric ranges and date ranges need explicit maxima.
- Dates and IDs should be validated as their real type, not any string.
- Unknown fields: reject (strict) by default for writes; strip deliberately for reads.
- Do not trust JSON depth or array size; the parser limit is separate from schema bounds.

## Error shape

Keep validation errors distinct from domain and auth errors:

- 400 for malformed syntax or schema failure;
- 401 unauthenticated;
- 403 authenticated but not allowed;
- 404 absent or intentionally hidden;
- 409 conflict;
- 413 too large;
- 422 only if the project uses it for semantic validation.

Return machine-readable field errors without echoing secrets or internal paths. Log the full validation failure with a request ID.

## Testing

For each endpoint: valid input, missing required field, wrong type, out-of-range value, oversized payload, unknown field, and a value that would pass validation but fail authorization. Assert the status and the error code, not only that it is "not 200".
