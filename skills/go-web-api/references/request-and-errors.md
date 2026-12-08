# Requests and errors

Load this when designing decoding, validation or the response contract.

## Decoding checklist

- **Content type:** require `application/json` (or the documented media type) before decoding; return 415 otherwise.
- **Size:** wrap the body with `http.MaxBytesReader(w, r.Body, n)`; on `*http.MaxBytesError` return 413. Choose `n` per route from the largest legitimate payload, not one global guess.
- **Unknown fields:** `dec.DisallowUnknownFields()` catches typos and contract drift; it also breaks clients that send extra fields, so make it a documented decision.
- **Trailing data:** decode once, then decode again and require `io.EOF`; otherwise `{"a":1}{"b":2}` is silently accepted.
- **Empty body:** distinguish "no body" from malformed JSON if the endpoint allows both.
- **Types:** decode into a dedicated input type, not a database model or a domain entity.
- **Validation:** check required fields, lengths, ranges, enums and cross-field rules before any I/O; return field-level messages without echoing secrets.
- **Numbers and time:** be explicit about integer width, decimal representation and time format (RFC 3339 is the usual JSON choice).
- **Duplicate keys:** `encoding/json` keeps the last value; if duplicates matter, reject them at the contract level or use a stricter decoder.

## Response contract

- One content type for errors, for example `application/problem+json` with `type`, `title`, `status`, `detail`, `instance` and optional field errors.
- Stable machine-readable codes; human text may change.
- Status vocabulary: 400 malformed, 401 unauthenticated, 403 unauthorized, 404 absent, 409 conflict, 412 precondition, 415 media type, 422 semantically invalid, 429 rate limited, 500 internal, 503 unavailable.
- `Location` on 201 where a resource was created.
- Never return the raw database or upstream error.
- Write the status before the body, once.

## Error classification

Keep errors meaningful at each boundary:

```go
var (
	ErrNotFound = errors.New("not found")
	ErrConflict = errors.New("conflict")
	ErrInvalid  = errors.New("invalid")
)

// repository
if errors.Is(err, sql.ErrNoRows) {
	return Ticket{}, ErrNotFound
}
var pgErr *pgconn.PgError
if errors.As(err, &pgErr) && pgErr.Code == "23505" {
	return Ticket{}, ErrConflict
}
return Ticket{}, fmt.Errorf("insert ticket: %w", err)
```

- Wrap with `%w` to preserve the chain.
- Classify driver errors in the repository, not in the handler.
- `errors.Is` for sentinels, `errors.As` for typed errors (`errors.AsType` exists on newer Go versions; confirm the project's version).
- Log the cause with a request ID; return a generic code.
- `context.Canceled` means the client is gone: usually no response body. `context.DeadlineExceeded` may map to 504 if a gateway deadline is the cause, otherwise 503.

## Testing

Table-driven `httptest` cases: valid, malformed JSON, unknown field, trailing data, oversized body, wrong content type, validation failure, duplicate, not found, cancelled context, repository internal error. Assert status, content type and a stable code - not the whole human message.
