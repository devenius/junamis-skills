# Input and mass assignment

## When to load this reference

Load when untrusted request data reaches a model, when a form accepts nested or conditional fields, or when a privilege field might be settable from the client.

## Validation boundary

- Put rules in a FormRequest (`php artisan make:request StoreInvoiceRequest`). `rules()` returns the schema; `authorize()` returns the gate result.
- Use `$request->validated()` (or `safe()` where the installed version provides it), never `$request->all()` or `$request->input()` for persistence.
- Validate on the server even when the client already does; the client is not a trust boundary.

## Rule patterns

| Need | Rule |
|---|---|
| Required scalar | `required`, `string`, `max:255` |
| Optional field | `sometimes`, `nullable` |
| Conditional | `required_if`, `required_with`, `exclude_if` |
| Nested list | `items.*.id` with `distinct`, `exists` |
| Unique per tenant | `Rule::unique('invoices')->where('tenant_id', $tenant)` |
| Enum | `Rule::enum(Status::class)` |
| Field a client must never send | `prohibited` |
| Drop silently | `exclude` |
| Password | `password:defaults`, `confirmed`, `current_password` |
| File | `file`, `mimes:pdf`, `max:10240` |

- Prefer allow-lists over deny-lists.
- Validate the shape you persist, including array depth and item count, to avoid mass-assignment through nested keys.
- Return a shaped error response (field → messages); do not echo the raw input back.

## Mass assignment

- `$fillable` lists user-settable attributes. `$guarded` lists the opposite; `$guarded = []` means everything is settable and is a bug in most apps.
- Server-owned fields (`is_admin`, `tenant_id`, `status`, `balance`, `email_verified_at`) are set by code, never by `create($request->validated())` unless they are absent from the rules.
- Map to a DTO or use `forceFill` only in a reviewed, trusted path.
- `Model::preventSilentlyDiscardingAttributes()` in local/test turns a dropped key into an exception.

## Unsafe versus safe

```php
// Unsafe: every request key becomes an attribute.
Invoice::create($request->all());

// Safe: only validated keys, server-owned fields set explicitly.
$invoice = Invoice::create([...$request->validated(), 'tenant_id' => $request->user()->tenant_id]);
```

## Other input risks

- **Stored XSS:** escape on output (`{{ }}`); sanitize only when rich HTML is a requirement.
- **File uploads:** validate by content, not the client name; see deployment hardening.
- **SQL injection:** use bindings; never interpolate into `whereRaw`/`DB::raw` (`laravel-data`).
- **Mass-assignment via JSON:** `application/json` and form bodies both flow through the same request bag; validate both.
- **Array key injection:** reject unexpected keys with explicit `items.*.field` rules or a DTO.

## Failure patterns

| Symptom | Cause | Fix |
|---|---|---|
| User becomes admin | `is_admin` in fillable and rules absent | Remove from fillable/rules; `prohibited`; test |
| Cross-tenant row created | `tenant_id` from the request | Derive from the authenticated user |
| Rule passes, column wrong | Rule allows a type the column rejects | Match rule to column cast |
| Partial update wipes fields | `update($request->all())` | `validated()` plus explicit merge |

## Verification

- A test that submits `is_admin`, `tenant_id` and an unknown key and asserts none is persisted.
- A test per conditional branch of the rules.
- A test that an invalid nested array is rejected with the expected error shape.
