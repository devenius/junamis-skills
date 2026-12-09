# Routes and middleware

## When to load this reference

Load when creating an API route, wiring middleware, adding validation, configuring CORS, or overriding the error handler. Verified 2026-12-09.

## Route files

- A route is a `route.ts` or `route.js` under `src/api`.
- The file path is the URL path. `src/api/hello-world/route.ts` serves `/hello-world`; `src/api/custom/[id]/route.ts` serves `/custom/:id`.
- Export one function per HTTP method: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`, `HEAD`.
- Handlers receive `MedusaRequest` and `MedusaResponse`. Resolve container resources with `req.scope.resolve(...)`.

```ts
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { myWorkflow } from "../../../workflows/my-workflow"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { result } = await myWorkflow(req.scope).run({ input: req.validatedBody })
  res.json(result)
}
```

## Middleware

Define middleware in `src/api/middlewares.ts` with `defineMiddlewares`.

```ts
import { defineMiddlewares } from "@medusajs/framework/http"

export default defineMiddlewares({
  routes: [
    {
      matcher: "/custom*",
      method: ["POST"],
      middlewares: [/* ... */],
    },
  ],
})
```

- `matcher` is a string (compiled with `path-to-regexp`) or a `RegExp`.
- `method` makes it a route middleware; without it, it is global for the matcher.
- Middleware signature is `(req, res, next)`; you must call `next()`.
- Execution order: core global, plugin global, app global, then core/plugin/app route middlewares, then the route handler.
- Middlewares sort by matcher specificity: wildcard, regex, static, static with params.
- A middleware cannot override an existing one; it appends. To change a core route's behavior, replicate the route.

### Express 5 matchers (v2.23.0+)

- Use `{*splat}` for a named wildcard.
- Bare `*` is converted for backward compatibility, so `/custom*` still works.
- `(a|b)`, `?` and `+` throw at startup; use a `RegExp` matcher instead.
- Anchor `RegExp` matchers with `^\/` for consistent behavior.

## Validation

```ts
// src/api/custom/validators.ts
import { z } from "@medusajs/framework/zod" // since v2.13.0

export const PostCustomSchema = z.object({
  a: z.number(),
  b: z.number(),
})
```

```ts
// in middlewares.ts
validateAndTransformBody(PostCustomSchema)
validateAndTransformQuery(QuerySchema, {})
```

- Invalid input produces a 400 with a message such as `Invalid request: Field 'a' is required`.
- Valid input is available as `req.validatedBody` and `req.validatedQuery`.
- Query values arrive as strings; use `z.preprocess` or coercion.
- Use strict objects and explicit output schemas to prevent mass assignment.

## CORS

- `storeCors`, `adminCors` and `authCors` configure allowed origins for `/store`, `/admin` and `/auth`.
- Export `CORS = false` from a route to disable CORS on it.
- Custom prefixes that are not `/store` or `/admin` need the CORS middleware applied manually in `middlewares.ts`.
- CORS restricts browsers; it is not authentication.

## Errors

- Throw `MedusaError` with a type from `MedusaError.Types`.
- The default handler returns `{ type, message, code? }` with the mapped status.
- Override with `errorHandler` in `defineMiddlewares`; import the framework's `errorHandler()` to reuse the default.
- Do not return raw exception messages or stack traces to clients.

## Overriding core routes

You cannot remove core middleware. To change behavior, create a route at the same path that reimplements the operation with your own middleware and logic. Keep the original contract or document the difference.

## Checklist

- [ ] Route file path matches the intended URL.
- [ ] Input is validated and read from `validatedBody`/`validatedQuery`.
- [ ] Authentication and authorization are explicit.
- [ ] Middleware matcher is correct for the Express version.
- [ ] CORS is configured for the surface.
- [ ] Errors use `MedusaError` and the intended status.
- [ ] No business logic lives in the handler.
