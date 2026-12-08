# Typed client and contract drift

## When to load this reference

Load when using `hc`, when the client compiles but the runtime response differs, or when deciding where the server/client type boundary should be.

## How the type flows

1. The server defines routes and validators.
2. A route chain produces a type describing path params, input (`json`, `form`, `query`, `param`, `header`) and output (`c.json` value and status).
3. The server exports `type AppType = typeof routes`.
4. The client imports the type and calls `hc<AppType>(baseUrl)`.
5. `client.<path>.<method>({ param, query, json, form, header })` is checked against the type.

Each link can break.

## Server-side rules

- **Chain the routes.** `new Hono().get(...).post(...)` accumulates the schema type. `app.get(...); app.post(...)` on separate statements often loses inference.
- **Return explicit statuses.** `c.json(value, 200)` and `c.json(err, 404)` become separate response types. A bare `c.json(value)` is 200 only.
- **Use validators.** The input type of `hc` comes from the validator; without one, input is weakly typed.
- **Do not use `c.notFound()`** where the client needs the 404 shape: it is a generic 404 and the body is inferred as unknown. Return `c.json({ error }, 404)` or augment `NotFoundResponse`.
- **Merge global errors.** `onError` responses are not inferred automatically; use `ApplyGlobalResponse<typeof app, { 500: { json: { error: string } } }>`.
- **Export only types to the client.** Keep server runtime modules out of the client import graph.

```ts
// server
const routes = app
  .get('/notes', listNotes)
  .post('/notes', zValidator('json', NoteInput), createNote)

export type AppType = typeof routes

// client
import type { AppType } from '../server'
import { hc } from 'hono/client'

const client = hc<AppType>('http://localhost:8787/')
const res = await client.notes.$post({ json: { title: 'x' } })
if (res.ok) {
  const data = await res.json()
}
```

## Client-side rules

- `param` and `query` values are strings on the wire, even if the validator coerces them to numbers. Pass strings.
- `hc` does not URL-encode `param` values. For values containing slashes, either constrain the route with a regexp (`:id{.+}`) or `encodeURIComponent` before calling.
- `$url()` requires an absolute base URL; `$path()` works with a relative one.
- `InferRequestType` and `InferResponseType` extract types for tests and UI code.
- `parseResponse()` parses by content type and throws a `DetailedError` on a non-ok response.
- Pass `init.credentials: 'include'` if the client must send cookies.
- Pass a custom `fetch` for service bindings or test doubles.

## Drift checklist

| Check | Why |
|---|---|
| Client and server resolve the same `hono` version | A mismatch produces "Type instantiation is excessively deep". |
| Same lockfile/workspace | Duplicate installs silently disagree. |
| `strict: true` in both tsconfigs | Inference degrades without it. |
| Project references in a monorepo | Client sees the server's compiled types. |
| Handler returns `async`/`await`, not a `.then()` chain | A `.then()` chain loses the response type. |
| Response helper and status are explicit | Otherwise the client sees only the default. |
| Validator on every consumed input | Otherwise the input type is loose. |
| Contract test asserts the runtime body | Types do not prove runtime. |

## Contract test

```ts
const res = await app.request('/notes', {
  method: 'POST',
  body: JSON.stringify({ title: 'x' }),
  headers: { 'Content-Type': 'application/json' },
})
expect(res.status).toBe(201)
const body = await res.json()
// assert the same shape the client type declares
```

A compile error is evidence about types; a request test is evidence about behavior. Keep both.

## Performance notes

Large apps make `tsserver` slow because each route instantiates many types. Mitigations from the Hono docs: split apps and clients per feature, compile before the IDE reads types, specify route type arguments manually, and keep versions aligned. Do not trade runtime correctness for type speed.
