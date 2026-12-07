# Server/client composition

## When to load this reference

Load when placing or moving a `"use client"` boundary, extracting a provider from a page, deciding what data an interactive island may receive, passing a promise into a client component, or investigating a server module that ended up in the browser bundle.

## 1. What the directive actually does

App Router layouts and pages are Server Components by default. A file with `"use client"` at the top starts the client module graph: every module it imports and every component it directly renders is included in the client bundle. The directive is a boundary marker, not a per-component opt-in.

Two things do **not** cross into the client graph:

- Server Components passed as `children` or another prop. They are rendered on the server and delivered as part of the RSC payload.
- A Server Function imported from a `"use server"` module. The client receives a reference that can be invoked; the implementation stays on the server.

This is why a client modal can accept a server-rendered cart as `children`, and why a client page cannot import a database module.

| Symptom | Interpretation |
|---|---|
| Adding one hook forced a large page into the client bundle | The directive sits too high; move it to the interactive leaf. |
| A parent Server Component imports a Client Component | Fine; the client component remains a client island. |
| A Client Component imports a Server Component | Not allowed directly. Pass it as `children` or a prop from a server parent. |
| Context is undefined in a Server Component | React context is not supported there; the provider must be a Client Component. |
| A client file imports a module that reads a private environment variable | The value is replaced with an empty string or the build fails; the module must stay server-side. |

## 2. Placement rules

| Artifact | Default placement | Rule |
|---|---|---|
| `layout.tsx`, `page.tsx` | Server | Keep server unless the whole route is genuinely interactive. |
| Data access, auth, secrets | Server | Never import into a client file; add `server-only`. |
| Theme, session, query provider | Client wrapper | Accept `children`; render as deep as possible, not around `<html>`. |
| Button, menu, tabs, combobox | Client leaf | The smallest component that needs state or events. |
| Third-party widget without a directive | Client wrapper | Re-export it from a file marked `"use client"`. |
| Heavy editor or chart | Client leaf, lazy | Load from a client boundary with `next/dynamic`; do not pull it into the layout. |

Provider extraction is the common repair for boundary creep:

```tsx
// app/providers.tsx
'use client'
import { createContext, useState } from 'react'

export const ThemeContext = createContext<'light' | 'dark'>('light')

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme] = useState<'light' | 'dark'>('light')
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
}
```

```tsx
// app/layout.tsx — still a Server Component
import { ThemeProvider } from './providers'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
```

Only the provider and its consumers ship. The layout, page content and data access stay on the server. Avoid wrapping `<html>` unless the provider must control document-level attributes; prefer a small client component that owns that attribute.

## 3. Serializable props

Props are serialized into the RSC payload, inlined into the initial HTML and fetched again on client navigation. The payload is visible to the user.

| Value | Crosses the boundary | Notes |
|---|---|---|
| String, number, boolean, `null`, `undefined`, bigint | Yes | Prefer primitives for display data. |
| Plain object, array | Yes | Keep it narrow; nested functions fail. |
| `Date` | Yes in current RSC serialization | Rendering it directly can still diverge by timezone; pass an ISO string or preformatted value. |
| `Map`, `Set`, typed array | Yes in current RSC serialization | Verify the installed React version; do not assume for older majors. |
| Promise | Yes | Read with `use()` inside Suspense; cache the promise. |
| JSX / React element | Yes | Used for `children` slots and server-rendered composition. |
| Server Function | Yes | Imported from `"use server"` or passed as a prop. |
| Ordinary function, class instance, null-prototype object, non-global symbol | No | Fails at runtime or build; map to a plain DTO. |
| ORM entity with methods and cycles | No | Select only the fields the UI needs. |

Do not send a full user, invoice or product row "so the client can decide". Send the display fields and the identifiers needed for actions. Authorization is enforced where the data is read and where the mutation runs.

```tsx
// server page
const invoice = await getInvoice(id, session.user.id)
return <InvoiceActions id={invoice.id} status={invoice.status} canDelete={invoice.canDelete} />
```

`canDelete` controls the interface only. The delete Server Function must repeat the permission check.

## 4. Promises and streaming into an island

When a client component needs a value that is still loading, pass the promise from the server and read it with `use()`:

```tsx
// app/page.tsx (Server Component)
import { Suspense } from 'react'
import { Activity } from './activity'

export default function Page() {
  const activity = getActivity() // cached request, do not recreate per render
  return (
    <Suspense fallback={<p>Loading activity…</p>}>
      <Activity activity={activity} />
    </Suspense>
  )
}
```

```tsx
// app/activity.tsx
'use client'
import { use } from 'react'

export function Activity({ activity }: { activity: Promise<Item[]> }) {
  const items = use(activity)
  return <ul>{items.map((item) => <li key={item.id}>{item.label}</li>)}</ul>
}
```

Rules:

- Create the promise once per request, in a cached function or Server Component. A promise recreated on every render makes `use()` suspend again.
- Wrap the consumer in Suspense. A promise read outside a boundary blocks the segment.
- Do not add a client `useEffect` fetch for the same data. The server already started it.
- A rejected promise surfaces to the nearest error boundary; design that path.

## 5. Keeping the server on the server

- Add `import 'server-only'` to data-access, auth and secret-bearing modules. A client import then becomes a build error instead of a silent empty string.
- Only `NEXT_PUBLIC_` variables are inlined for the browser; everything else stays on the server when read there.
- Client components may receive a Server Function reference, but not the module's other exports unless they are explicitly client-safe.
- Use a narrow DTO at the boundary. A `select` in the query is cheaper and safer than deleting fields later.
- If a value must be read at request time rather than bundled at build time, use `connection()` on the server before reading `process.env` (Next.js 15+; verify the installed version).

## 6. Composition checklist

- [ ] Every `"use client"` marks a leaf, provider or deliberately interactive route segment.
- [ ] Layouts and pages that fetch data or read secrets remain Server Components.
- [ ] Providers accept `children` and wrap the smallest useful subtree.
- [ ] Every prop crossing the boundary is serializable and limited to fields the island renders.
- [ ] Server Functions are imported from `"use server"` modules or passed as props; arbitrary callbacks are not passed.
- [ ] Promises read with `use()` are created once per request and wrapped in Suspense.
- [ ] Server-only modules are marked and cannot be imported from the client graph.
- [ ] The production build and a bundle inspection confirm no server module or secret reached the client.

## Sources

- Next.js, "Server and Client Components", last updated 2026-11-25, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/server-and-client-components
- Next.js, "`use client`" directive reference, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/directives/use-client
- Next.js, "How to upgrade to version 16", last updated 2026-12-04, accessed 2026-12-07: https://nextjs.org/docs/app/guides/upgrading/version-16
- React, "Server Components" and "`'use client'`", accessed 2026-12-07: https://react.dev/reference/rsc/server-components and https://react.dev/reference/rsc/use-client
- React, "`use`", accessed 2026-12-07: https://react.dev/reference/react/use
- React, "`'use server'`" (serializable parameters and return values), accessed 2026-12-07: https://react.dev/reference/rsc/use-server
