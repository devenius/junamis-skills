# Server functions

`createServerFn` defines server-only logic that the client calls as a typed RPC. On the client the call becomes a `fetch`; the server code is extracted from the client bundle at build time.

## Shape

```tsx
import { createServerFn } from '@tanstack/react-start'

export const getPost = createServerFn({ method: 'GET' })
  .validator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    return { id: data.id, title: 'Example' }
  })
```

- `method` defaults to `GET`; use `POST` for mutations and `FormData`.
- `.validator` runs before the handler and narrows the `data` type.
- `.handler` receives `{ data, context, request }` depending on the configured middleware.
- `.middleware([...])` wraps the handler.
- `.url` supports progressive-enhancement form submissions.

## Validation

```tsx
import { z } from 'zod'

const CreatePost = z.object({ title: z.string().min(1), body: z.string() })

export const createPost = createServerFn({ method: 'POST' })
  .validator(CreatePost)
  .handler(async ({ data }) => db.posts.create(data))
```

Validate every value from the caller, including IDs, pagination, enums and "internal" flags. Validation proves shape only; authorization is separate.

## Serialization

Inputs and outputs cross a network boundary. Default `strict` mode enforces serializable validator input and handler output at the type level. `FormData` is allowed for POST, and `Response` is allowed as output.

- Return plain objects, arrays, primitives, dates handled by the serializer, or a `Response`.
- Do not return database rows with internal fields, functions, class instances or server-only objects.
- `strict: false` or `{ input: false }` / `{ output: false }` only relaxes TypeScript checks; runtime serialization still applies. Prefer the default.

## `useServerFn`

In components, wrap the function for use in hooks:

```tsx
const getPosts = useServerFn(listPosts)
const { data } = useQuery({ queryKey: ['posts'], queryFn: () => getPosts() })
```

Static imports of `.functions.ts` files are safe; the bundler replaces them with RPC stubs. Avoid dynamic imports of server functions.

## Errors, redirects and not-found

```tsx
throw redirect({ to: '/login' })
throw notFound()
throw new Error('Message safe to show the client')
```

Errors are serialized to the client. Do not include stack traces, SQL or internal identifiers in messages. Handle expected failures explicitly and let unexpected ones become a generic error.

## Request and response utilities

From `@tanstack/react-start/server`:

- `getRequest()`, `getRequestHeader(name)`
- `setResponseHeader(name, value)`, `setResponseHeaders(headers)`, `setResponseStatus(code)`

Cache rules:

```tsx
// Public, non-personalized data only.
setResponseHeaders(new Headers({ 'Cache-Control': 'public, max-age=300' }))

// Authenticated data.
setResponseHeaders(
  new Headers({ 'Cache-Control': 'private, max-age=60', Vary: 'Cookie, Authorization' }),
)
```

If the handler reads a session, cookie or auth header, never use `public`.

## File organization

- `*.functions.ts` — server function wrappers, safe to import anywhere.
- `*.server.ts` — server-only helpers, imported only inside handlers.
- `*.ts` — client-safe types, schemas and constants.

The build performs environment shaking, but a server-only import in a client module is still a bug.

## Checklist

- Method matches the effect (no mutating GET).
- Validator covers every field and rejects extras where appropriate.
- Authorization runs in the handler or middleware for the specific resource.
- Output is a minimal DTO.
- Errors, redirects and not-found are deliberate.
- Cache headers match identity.
- No module-scope environment read.
