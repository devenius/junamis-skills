# Validation, error contracts and status codes

## When to load this reference

Load when a handler reads untrusted input, when error responses are inconsistent, or when a client needs a stable failure shape. Validation technique and schema design beyond Nuxt belong to `backend-validation`; this file covers the Nitro boundary.

## Validate at the boundary

```ts
// server/api/users.post.ts
import { z } from 'zod'

const CreateUser = z.object({
  name: z.string().min(1).max(200),
  email: z.email(),
}).strict()

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, CreateUser)
  return { created: input.name }
})
```

- `readValidatedBody(event, schema)` parses and validates a JSON or form body.
- `getValidatedQuery(event, schema)` validates the query string.
- `getValidatedRouterParams(event, schema)` validates dynamic segments.
- A schema may be any Standard Schema implementation (Zod, Valibot, ArkType) or a function returning the value, `true` to accept or `false` to reject.
- Invalid input is rejected with a `400` whose `data.issues` lists what failed. Pass `onError` to change the error.
- `.strict()` (Zod) or the equivalent rejects unknown keys, which prevents mass assignment. Drop or explicitly allow fields the client may not set, such as `role`, `tenantId` or `id`.

Without a validator, `readBody`, `getQuery` and `getRouterParam` return loosely typed values (`unknown`, `Record<string, string | string[]>`, `string | undefined`). Narrow them before use; never pass the raw value into a query or a template.

```ts
const query = getQuery(event)
const page = Number(query.page ?? 1)
if (!Number.isInteger(page) || page < 1) {
  throw createError({ status: 400, statusText: 'Invalid page' })
}
```

## Response contract

Define it before writing the handler:

| Part | Example |
|---|---|
| Success status | `200`, `201` with `Location`, `204` |
| Success body | `{ data: UserDto }` |
| Validation error | `400` `{ error: { code: 'VALIDATION', fields: [...] } }` |
| Unauthenticated | `401` `{ error: { code: 'UNAUTHENTICATED' } }` |
| Forbidden | `403` `{ error: { code: 'FORBIDDEN' } }` |
| Not found | `404` `{ error: { code: 'NOT_FOUND' } }` |
| Conflict | `409` `{ error: { code: 'CONFLICT' } }` |
| Rate limited | `429` plus `Retry-After` |
| Dependency failure | `502`/`503`, no internal detail |

Keep one envelope across routes so `useFetch` consumers can branch on a stable shape.

## Errors

```ts
throw createError({
  status: 404,
  statusText: 'Project Not Found',
  data: { code: 'PROJECT_NOT_FOUND' },
})
```

- `status` (also spelled `statusCode` in some helpers) sets the HTTP status.
- In API routes, a short `statusText` reaches the client. A free-form `message` does not propagate; put machine-readable detail in `data`.
- `data` is available on the client as `error.value.data.data` when using `useFetch`.
- Never put raw user input, SQL, stack traces or secrets into the message or `data`.
- `fatal: true` makes a client-side error open the full-screen error page. For API routes, prefer a status over `fatal`.
- `cause` preserves the original error for server logs; in production it is not exposed to the client.

Uncaught errors become a 500. Log the real error on the server and return a generic response to the client.

## Status codes that are easy to get wrong

- Return `201` with a `Location` header when a resource is created.
- Return `204` with no body when the operation succeeded and there is nothing to return.
- Use `401` when the caller is not authenticated and `403` when they are authenticated but not allowed. Do not return `404` to hide a resource unless that is a deliberate, documented policy.
- Use `409` for a uniqueness or version conflict, not `400`.
- Use `422` only if the project already distinguishes semantic validation from malformed input; otherwise `400`.
- Use `405` for a wrong method and include `Allow` where the runtime supports it.
- Do not return `200` with `{ error }`; clients, caches and monitors treat it as success.

## Async and streaming errors

- Errors thrown after headers are sent cannot change the status. Decide the status before streaming.
- For long-running work, acknowledge with `202`, persist a job record, and expose a status endpoint.
- `event.waitUntil` work that fails should log and report; the client already has a response.

## Testing the contract

For each route, exercise:

1. valid request with the minimum body;
2. valid request with optional fields;
3. missing required field;
4. wrong type;
5. unknown or forbidden field;
6. unauthenticated;
7. authenticated but wrong owner or role;
8. not found;
9. conflict or duplicate;
10. dependency failure, with a stubbed failure if possible.

Record which of these ran and which did not. A route is not complete because the happy path returned 200.

## Checklist

- [ ] Every untrusted input is validated with one schema at the boundary.
- [ ] Unknown fields are rejected or explicitly dropped.
- [ ] Authorization runs after validation and before side effects.
- [ ] Success and error envelopes are consistent across routes.
- [ ] Status codes distinguish 400, 401, 403, 404 and 409.
- [ ] Errors contain no internal detail or user input.
- [ ] Negative paths are tested or explicitly reported as untested.
