# Context and validation

## When to load this reference

Load when designing context types, when a context value is missing, or when validators accept the wrong input or lose type information.

## Two kinds of value

| Mechanism | Lifetime | Typical use | Type slot |
|---|---|---|---|
| `c.env.X` | The environment of the invocation | Secrets, bindings, config | `Bindings` |
| `c.set('x', v)` / `c.get('x')` / `c.var.x` | One request | Authenticated principal, request ID, tenant | `Variables` |
| `ContextVariableMap` augmentation | Global type, every context | A variable guaranteed app-wide | Global interface |

```ts
type Bindings = { DB: D1Database; JWT_SECRET: string }
type Variables = { user: { id: string; tenantId: string }; requestId: string }

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>()
```

Rules:

- Set a variable before any consumer. Registration order is the only guarantee.
- `ContextVariableMap` makes `c.get('x')` look defined in handlers where the setter never ran. The Hono docs warn about exactly this. Prefer app-level `Variables` unless the middleware is truly global.
- A sub-app has its own context type. Values set in one sibling are not visible in another; set them in a shared parent or pass them explicitly.
- Never store request data in a module-level variable. Isolates are reused.
- Avoid `any` in `c.env` or `c.get`; it hides missing bindings until a request fails.

## Reading the request

- `c.req.param('id')`, `c.req.query('q')`, `c.req.queries('tag')`.
- `c.req.header('x')` (case-insensitive) and `c.req.raw.headers`.
- `c.req.json()` (`unknown` in Hono 5), `c.req.text()`, `c.req.arrayBuffer()`.
- `c.req.parseBody()` only for `multipart/form-data` and `application/x-www-form-urlencoded`.
- Reading the body twice is limited: Hono caches one source and rebuilds the others, and `json()` returns the same object each time.

Prefer validated data over raw parsing in handlers.

## Validator targets

| Target | Source | Note |
|---|---|---|
| `json` | JSON body | Requires a JSON `Content-Type` |
| `form` | form body | Requires the matching content type |
| `query` | query string | Values are strings; coerce deliberately |
| `param` | path params | Values are strings |
| `header` | headers | Keys must be lowercase |
| `cookie` | cookies | Check the installed package's support |

Multiple validators may run for one route:

```ts
app.post('/posts/:id',
  validator('param', (v, c) => v),
  validator('query', (v, c) => v),
  validator('json', (v, c) => v),
  (c) => {
    const { id } = c.req.valid('param')
    const { page } = c.req.valid('query')
    const body = c.req.valid('json')
    return c.json({ id, page, body })
  }
)
```

## Third-party validators

- `@hono/zod-validator`: `zValidator(target, schema)`.
- `@hono/standard-validator`: `sValidator(target, schema)` for any Standard Schema library (Zod, Valibot, ArkType and others).
- Valibot and TypeBox have their own adapters.

The installed package README is authoritative for its options, including how to customize the error response. Do not copy an option name from memory.

## Coercion and bounds

Coercion turns strings into numbers/booleans. It is convenient for query and params and dangerous for empty values: `''` may become `0` or `false`. Decide per field:

- required vs optional vs default;
- minimum and maximum for numbers;
- maximum length for strings;
- maximum items for arrays;
- an allowlist for enums and sort fields;
- page size and cursor bounds.

Unbounded arrays, page sizes and string lengths are denial-of-service inputs even when the type is correct.

## Validation is not authorization

A schema proves the shape, not the right to the record. Tenant and owner checks belong after authentication and inside the data query. Do not accept `tenantId` from the body or query when it can be derived from the principal.

## Error behavior

A validator that returns a `Response` short-circuits. A validator that throws reaches `onError`. Choose one error shape for both, and make malformed JSON a 400 rather than an unhandled 500.

## Test checklist

- valid input reaches the handler with the expected type;
- missing field, wrong type, out-of-range, oversized array;
- wrong or missing `Content-Type`;
- lowercase header key;
- `c.req.valid` target matching the validator;
- client type matches the returned shape.
