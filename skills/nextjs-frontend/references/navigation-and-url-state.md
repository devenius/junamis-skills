# Navigation and URL state

## When to load this reference

Load when choosing between `<Link>`, `<a>` and `useRouter`, tuning prefetch, fixing scroll or Back behavior, or modeling filters, tabs, sort and pagination in the URL. Load it before adding client state for something a URL can represent.

## 1. Choose the navigation primitive

| Need | Use | Why |
|---|---|---|
| Ordinary move to another page | `next/link` `<Link href>` | Client transition, prefetch, keeps shared layouts; renders a real anchor. |
| Full document load is required | `<a href>` | Resets client state and reloads; correct for cross-document flows. |
| Route Handler, file download or side-effecting endpoint | `<a>` or a POST form | `<Link>` may prefetch or run the handler before the click; downloads run more than once. |
| Programmatic navigation after an event | `useRouter().push/replace` | Only when there is no meaningful `href` to render. |
| Replace an ephemeral URL state | `router.replace` or `<Link replace>` | Avoids one history entry per keystroke. |
| Navigate from a Server Component or action | `redirect()` | Throws a handled exception; place after revalidation. |
| Back/forward | Browser buttons | Do not intercept; the URL must be the source of truth. |

A clickable `div` is not a link: it loses middle-click, Ctrl/Cmd-click, open-in-new-tab, the status-bar target and keyboard semantics. Attach behavior to an anchor instead.

## 2. Prefetch behavior

Prefetching loads a linked route in the background when the link enters the viewport. It is enabled in production, not development.

| Route / prop | Behavior |
|---|---|
| Static route, default `prefetch` | Full route and data are prefetched. |
| Dynamic route, default | Partial prefetch down to the nearest `loading.tsx` boundary; without one, prefetch may be skipped. |
| `prefetch={false}` | No viewport or hover prefetch; navigation waits for the server. |
| `prefetch={true}` / `"prefetch"` | Full prefetch for static and dynamic routes. |
| `"navigation"` (Next.js 16.5+) | Also renders content deferred with `navigation()` when partial prefetching is enabled; can cause per-user server renders. |

Use `prefetch={false}` for long, dense lists (infinite scroll, thousands of rows) to avoid fetching routes the user will never visit. Prefer hover prefetch over disabling it for primary navigation. Do not add `priority`-style eager behavior to every link.

## 3. Scroll and hash behavior

`<Link>` maintains scroll position when the new page is already visible in the viewport; otherwise it scrolls to the top of the first page element. `scroll={false}` disables that. Hash links (`/docs#install`) scroll to the fragment.

Next.js 16 no longer overrides a global `scroll-behavior: smooth` during navigation. If the project relied on the old forced-instant behavior, add `data-scroll-behavior="smooth"` to `<html>`; read the installed upgrade guide before changing CSS.

Sticky headers can cover the target after a hash or scroll-to-top. Fix with `scroll-padding-top` on the scroll container or `scroll-margin-top` on the target, not by adding scripted offsets.

## 4. URL as state

Use the URL for anything a user may share, bookmark, refresh or reach with Back:

- filters and search terms;
- sort key and direction;
- active tab or view;
- page, cursor and page size;
- expanded row or selected record when deep-linkable.

Keep transient, non-shareable UI in local state: hover, draft text before submit, an unsaved dialog, a temporarily open menu.

### Define the schema

| Decision | Rule |
|---|---|
| Parameter names | Short, stable, documented; do not rename without a redirect or compatibility plan. |
| Allowed values | Validate against an allowlist; reject or normalize unknown values server-side. |
| Defaults | Omit defaults from the URL so `/invoices` and `/invoices?status=all` do not become duplicate pages. |
| Ordering | Serialize deterministically so equivalent states produce one URL. |
| Empty values | Remove the key rather than emitting `?status=`. |
| Invalid input | Fall back to the default and surface a non-blocking notice; do not crash the page. |

```ts
type InvoiceQuery = { status: 'all' | 'open' | 'paid'; page: number }

export function parseQuery(input: Record<string, string | string[] | undefined>): InvoiceQuery {
  const status = input.status === 'open' || input.status === 'paid' ? input.status : 'all'
  const page = Math.max(1, Number.parseInt(String(input.page ?? '1'), 10) || 1)
  return { status, page }
}
```

## 5. Reading search params on the server

In Next.js 16 a page's `searchParams` is a Promise. Await it, validate it, fetch with it, and pass only the values the client needs.

```tsx
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = parseQuery(await searchParams)
  const invoices = await listInvoices(query)
  return <InvoiceTable query={query} invoices={invoices} />
}
```

`PageProps`/`LayoutProps` are generated by `next typegen` (15.5+). Layouts do **not** receive `searchParams`; a shared layout is not re-rendered on navigation and would show stale values. Read the param in the page, or use `useSearchParams` in a client component that re-renders.

## 6. `useSearchParams` and Suspense

`useSearchParams` is a Client Component hook returning a read-only `URLSearchParams`. In a prerendered route it forces the client tree up to the nearest Suspense boundary to render on the client. A production build fails if a static page calls it without a boundary.

```tsx
import { Suspense } from 'react'
import { SearchBar } from './search-bar'

export default function Page() {
  return (
    <Suspense fallback={<SearchBarSkeleton />}>
      <SearchBar />
    </Suspense>
  )
}
```

Prefer the page `searchParams` prop when the server needs the value for data fetching. Use the hook for client-only controls that must react to URL changes without a server roundtrip. Do not read `useSearchParams` in a layout to drive shared chrome; read it in the component that actually changes.

## 7. Updating the URL

```tsx
function setStatus(status: string) {
  const next = new URLSearchParams(params.toString())
  if (status === 'all') next.delete('status')
  else next.set('status', status)
  next.delete('page') // a filter change resets pagination
  router.replace(`${pathname}?${next.toString()}`, { scroll: false })
}
```

Read `params` with `useSearchParams`, `pathname` with `usePathname`, and `router` with `useRouter` in a Client Component.

- Use `replace` for high-frequency changes such as typing or toggling; use `push` when the user expects Back to return to the previous state.
- Preserve unrelated parameters; do not rebuild the query from a partial object.
- Reset dependent state (page, cursor, selection) when a filter changes.
- Announce result counts or an empty result in a live region; a URL change alone is silent.
- A `<Link>` is still preferable for a filter that is a normal navigation, because it preserves open-in-new-tab.

## 8. Pending navigation feedback

- `loading.tsx` gives the segment an instant fallback and enables partial prefetching for dynamic routes. Match the skeleton to the final layout to avoid shift.
- `useLinkStatus()` exposes `pending` for a link's navigation; use it for a small, delayed indicator. Use `useTransition` when navigation is triggered programmatically.
- On slow networks the fallback may not have prefetched. Show immediate feedback, keep the old page interactive where possible, and do not block the document with a top-level spinner for a nested fetch.

## 9. Rewrites, proxy and hard cases

If `middleware.ts` or `proxy.ts` rewrites `/dashboard`, prefetch may request the rewritten URL; follow the installed Link documentation for supplying both the displayed and prefetched URL. In Next.js 16 the convention is `proxy` on Node.js; `middleware` remains for edge, so do not rename without checking runtime requirements.

When a navigation must force a reload (sign-out, identity switch, state that cannot survive a transition), use a plain `<a>` or a form POST.

## 10. Checklist

- [ ] Every navigation control is an anchor or a form; no clickable `div`.
- [ ] `<Link>` is used for pages, `<a>` for downloads and route handlers; prefetch is tuned for long lists.
- [ ] Shareable state is in the URL; defaults are omitted and ordering is deterministic.
- [ ] Server reads `await searchParams`; layouts do not depend on it, and `useSearchParams` sits under Suspense.
- [ ] Filter changes reset page/cursor, and Back/Forward, refresh, deep link and invalid input were exercised.

## Sources
- Next.js, "Linking and Navigating", last updated 2026-11-17, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/linking-and-navigating
- Next.js, "Link Component", last updated 2026-12-03, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/components/link
- Next.js, "`useSearchParams`", last updated 2026-10-19, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/functions/use-search-params
- Next.js, "How to upgrade to version 16", last updated 2026-12-04, accessed 2026-12-07: https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, "`loading.js`" file convention, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/file-conventions/loading
