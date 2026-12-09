# Admin SDK and data

## When to load this reference

Load when setting up the admin SDK, choosing between typed SDK methods and `client.fetch`, wiring TanStack Query for reads and mutations, handling SDK errors, or deciding what can be tested.

## SDK setup

The JS SDK (`@medusajs/js-sdk`) ships with the Medusa application. Create one instance for the admin:

```ts
// src/admin/lib/sdk.ts
import Medusa from "@medusajs/js-sdk"

export const sdk = new Medusa({
  baseUrl: __BACKEND_URL__ || "/",
  debug: import.meta.env.DEV,
  auth: { type: "session" },
})
```

- `baseUrl` defaults to the same origin via `__BACKEND_URL__` or `/`.
- `auth.type: "session"` uses the admin session cookie. `"jwt"` sends a bearer token instead.
- Do not create a new client per component.

## SDK methods versus raw fetch

| Need | Use |
|---|---|
| Built-in Admin API operation | `sdk.admin.<resource>.<method>()`, e.g. `sdk.admin.product.list()` |
| Custom API route | `sdk.client.fetch("/admin/my-route", { method: "post", body })` |
| SSE stream | `sdk.client.fetchStream("/admin/stream")` |
| Binary/file response | `sdk.client.fetch(path, { headers: { accept: "application/pdf" } })` |

`client.fetch` appends authentication and global headers, serializes the body, and parses JSON automatically. It is preferred over the raw Fetch API because the raw API does not reject on HTTP error status and does not attach auth.

For a binary response, the method decides parsing from the request `accept` header. Override it and read the returned `Response` yourself.

## Errors

The SDK throws a `FetchError` for non-success statuses:

- `status`: HTTP status code
- `statusText`: short code, e.g. `Unauthorized`
- `message`: human-readable message

```ts
try {
  const { products } = await sdk.admin.product.list()
} catch (error) {
  const err = error as FetchError
  if (err.status === 401) {
    // session expired
  }
}
```

Do not treat a resolved promise as proof that a mutation succeeded if the code path can swallow errors.

## TanStack Query

TanStack Query is installed by default. Do not install a second copy; with pnpm it can cause the `No QueryClient set` error.

```tsx
const { data, isLoading, isError } = useQuery({
  queryKey: ["products", { limit: 20 }],
  queryFn: () => sdk.admin.product.list({ limit: 20 }),
})

const { mutateAsync, isPending } = useMutation({
  mutationFn: (payload: HttpTypes.AdminUpdateProduct) =>
    sdk.admin.product.update(product.id, payload),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
})
```

Rules:

- Include every input that changes the result in the query key (filters, pagination, id).
- Invalidate the affected keys after a mutation; do not rely on a manual refetch.
- Use `isPending` to disable submit buttons and prevent double submissions.
- Keep server state in Query and local UI state in React state.

## Route loaders

Use a React Router `loader` only when data must exist before the route renders, for example to build a dynamic breadcrumb or page title. Loaders block rendering. Otherwise fetch in the component with Query. Access loader data with `useLoaderData`.

## Medusa UI

Use `@medusajs/ui` for layout and controls (`Container`, `Heading`, `Button`, `Table`, `Input`, `Text`, and so on) and `@medusajs/icons` for icons. The admin's own composite components and hooks live in `@medusajs/dashboard` (for example RBAC hooks).

Keep forms accessible: label every input, show validation errors next to the field, keep focus after submission, and use the component library's modal/drawer focus management.

## Testing constraints

There is no general-purpose automated test runner for arbitrary admin React components documented here. Verify at the levels that exist:

1. **Build**: `npm run build` compiles the admin; a broken import or invalid extension shape fails here.
2. **Lint**: Medusa's ESLint rules catch admin-specific mistakes such as a non-arrow component (`admin-component-must-be-arrow-function`) or `import.meta` env misuse (`admin-env-vars-import-meta`).
3. **API integration tests**: `@medusajs/test-utils` with Jest covers the API routes and workflows the admin calls, including auth and validation. See `medusa-operations`.
4. **Browser check**: run `npm run dev`, open the page, and exercise loading, empty, error, success and forbidden states.
5. **Access check**: call the underlying route directly with and without the required permission. Hiding a UI element is not evidence.

Do not claim an admin UI test passed unless one was actually run.

## Sources

- JS SDK: https://docs.medusajs.com/resources/js-sdk (checked 2026-12-09).
- Admin tips (SDK + TanStack Query), constraints and routing: https://docs.medusajs.com/learn/fundamentals/admin/tips, https://docs.medusajs.com/learn/fundamentals/admin/constraints, https://docs.medusajs.com/learn/fundamentals/admin/routing (checked 2026-12-09).
- ESLint rules index: https://docs.medusajs.com/resources/lint/rules/admin-component-must-be-arrow-function (checked 2026-12-09).
