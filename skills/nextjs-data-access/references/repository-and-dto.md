# Repository functions and DTO boundaries

## When to load this reference

Load when defining what a data function accepts and returns, deciding where authorization belongs, selecting columns, designing pagination, or fixing a value that does not survive the server-to-client boundary. Load it before a component imports an ORM, before a page and an action duplicate a query, and before adding a field to a client prop.

## 1. The public data API is small and intentional

One module per aggregate, with functions named for the caller's intent rather than the table operation:

```ts
// src/server/invoices/repository.ts
import 'server-only'
import { db } from '@/server/db'
import { requireMembership } from '@/server/auth'
import type { InvoiceSummary } from './dto'
import { toInvoiceSummary } from './dto'

export async function listInvoicesForOrg(input: {
  orgId: string
  status?: 'open' | 'paid'
  cursor?: string
  limit?: number
}): Promise<{ items: InvoiceSummary[]; nextCursor: string | null }> {
  const principal = await requireMembership(input.orgId)
  const pageSize = Math.min(input.limit ?? 25, 100)

  const rows = await db.invoice.findMany({
    where: {
      orgId: principal.orgId,
      status: input.status,
      ...(input.cursor ? { id: { lt: input.cursor } } : {}),
    },
    orderBy: { id: 'desc' },
    take: pageSize + 1,
    select: {
      id: true,
      number: true,
      status: true,
      totalMinor: true,
      currency: true,
      issuedAt: true,
    },
  })

  const hasMore = rows.length > pageSize
  const page = hasMore ? rows.slice(0, -1) : rows

  return {
    items: page.map(toInvoiceSummary),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  }
}
```

Properties worth preserving in any ORM:

- **Explicit inputs.** Scalars or a validated object; no raw `FormData`, `unknown` or ORM filter object from a caller.
- **Principal resolved inside.** The function does not accept `userId` or `isAdmin` from the caller as proof.
- **Narrow projection.** `select` lists exactly the fields the DTO needs.
- **Bounded and ordered.** `take` is capped and `orderBy` is deterministic.
- **DTO output.** No ORM entity, lazy relation or query builder escapes.
- **One function, many callers.** A page and a Server Action call the same function rather than copying the query.

## 2. Authorization belongs at the data boundary

A page-level check controls what renders. It does not protect a Server Action, a Route Handler or a repository function that another caller can reach. Put the check where the data is read or written.

| Pattern | Safe? | Why |
|---|---|---|
| `getInvoice(id)` then compare owner in the component | No | The query has already returned another tenant's row; a later caller may skip the comparison |
| `getInvoice(id, viewerId)` with `where: { id, ownerId: viewerId }` | Yes | Ownership is part of the query and cannot be forgotten by the caller |
| `requireMembership(orgId)` inside the data function | Yes | The principal is derived from the session, not from the argument |
| Return `403` for a row that exists but is not owned | Usually no | Reveals existence; prefer not found unless policy says otherwise |

Return a typed principal from the session helper (`{ userId, orgId, role }`), not a boolean. A boolean is easy to ignore and impossible to use in a query.

Validate route params and filter inputs before they reach the query. An ID that is not a valid identifier should produce a validation error, not a database cast error.

## 3. Projection and pagination

**Projection.** Select only rendered columns. A full row is a future leak: a new `internal_notes` or `stripe_customer_id` column joins the response without anyone reviewing it. If the server needs a sensitive field for a decision, read it in a separate query or map it out before returning.

**Pagination.** Default to a cursor on a stable, unique key. Offset pagination is acceptable for small, stable sets or when a total count is a product requirement. Under concurrent writes, offset pages can skip or repeat rows.

| Need | Default | Notes |
|---|---|---|
| Feed, audit log, large table | Cursor on `(createdAt, id)` or `id` | Stable ordering; encode the cursor opaquely |
| Admin table with page numbers | Offset plus a bounded count | Accept the drift under writes |
| "Load more" | Cursor | Return `nextCursor`, not a page number |
| Export | Keyset batches | Never load the whole table into memory |

Cap the page size on the server. A client-supplied `limit=100000` must not become an unbounded query. Return a next cursor or an explicit end marker; do not make the client infer completion from a short page if the data can change.

## 4. DTOs are the serialization contract

A DTO is a plain object with only the fields a consumer may see. Map at the repository boundary, not in the component.

| Source value | Risk across the boundary | DTO representation |
|---|---|---|
| `Date` | Timezone and serialization assumptions; some runtimes reject or reshape it | ISO 8601 string, or epoch milliseconds with a documented unit |
| Decimal / `numeric` | Driver-specific class; precision loss through `Number` | Decimal string, or integer minor units plus currency |
| `BigInt` | JSON serialization fails without a replacer | String when it can exceed safe integer range |
| `Buffer` / `Uint8Array` | Large payload, encoding ambiguity | URL, base64 string with explicit encoding, or omit |
| `Map` / `Set` | Not plain JSON; client assumptions vary | Array of entries or plain object |
| Enum object | Runtime object instead of the wire value | String literal union |
| ORM proxy / lazy relation | Methods, cycles, hidden fields, accidental queries | Plain mapped object |
| `undefined` | Disappears in JSON and can differ from `null` | Choose one convention per field and test it |
| Other user's data | RSC payload is visible to the browser | Omit at the query, not in the component |

React can transport some built-in values, but the contract should not depend on that. Normalize to primitives unless the project has verified the installed React and Next.js behaviour and has a test for it.

The mapper stays pure and small: return a new object, convert `totalMinor` to a decimal string, convert `issuedAt` with `toISOString()`, and do not spread a row that may gain columns. Unit-test the mapper. If a domain has many DTOs, a `dto.ts` next to the repository is enough; split only when the file becomes hard to review.

## 5. The RSC payload is not private

Server Components can pass data to Client Components, but that data is serialized into the RSC payload and is visible to the browser. "The client will only render some fields" is not a security control. The same applies to Server Action return values.

- Redact at the query and mapper, not in JSX.
- Do not pass the session object, access tokens or internal flags.
- Treat an overly broad prop type as a design smell: it invites future fields to leak.
- Use React taint APIs only as an additional layer, not as the primary filter.

## 6. Reuse and caching scope

Wrap a read function in `React.cache` when several components in one render pass call it with the same arguments, for example `cache(async (id: string) => ...)`. `cache` is scoped to the current request or render pass. It does not memoize across Server Actions, Route Handlers or separate requests, and it is not a transaction scope. Cache lifetime and tags belong to `nextjs-caching`.

For Pages Router data functions, the same repository and DTO layer applies. `getServerSideProps` and `getStaticProps` must return JSON-serializable props; do not assume the App Router's RSC serialization rules. Convert dates and decimals identically so a page moved between routers does not change its wire shape.

## 7. Review checklist

- Every exported data function has an explicit input type and a DTO return type.
- The session principal is resolved inside the function, and ownership is part of the query.
- No ORM entity, lazy relation, query builder or driver class is exported.
- Select lists are explicit; list functions are capped and deterministically ordered.
- DTO mappers are pure, tested and free of sensitive fields.
- The client prop type contains only what the UI renders.
- A page and an action that need the same data call the same function.
- `React.cache` is used for render-pass deduplication only, with the scope documented.
- Pages Router props are JSON-safe and use the same DTO shape.

## Sources

- Next.js, *Data Security* (last updated 2026-11-11), accessed 2026-12-07: https://nextjs.org/docs/app/guides/data-security
- Next.js, *Fetching Data* (last updated 2026-09-01), accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/fetching-data
- Next.js, *Server and Client Components*, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/server-and-client-components
- React, *cache*, accessed 2026-12-07: https://react.dev/reference/react/cache
- React, *Server Components*, accessed 2026-12-07: https://react.dev/reference/rsc/server-components
- MDN, *JSON.stringify* and *Serialization*, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify
