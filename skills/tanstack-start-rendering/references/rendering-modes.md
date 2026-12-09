# Rendering modes

TanStack Start renders matching routes on the server by default: `beforeLoad` and `loader` run on the server, the component renders to HTML, and the client hydrates it. Per-route options change this.

## The `ssr` route option

| Value | `beforeLoad` on server | `loader` on server | Component on server |
|---|---|---|---|
| `true` (default) | yes | yes | yes |
| `'data-only'` | yes | yes | no |
| `false` | no | no | no |

```tsx
export const Route = createFileRoute('/posts/$postId')({
  ssr: 'data-only',
  loader: ({ params }) => fetchPost(params.postId),
  component: PostView,
})
```

Use `true` for content that must be indexable or painted immediately. Use `'data-only'` when server data is valuable but the component depends on the browser. Use `false` when `beforeLoad`, `loader` and the component all need the browser.

## Functional form

```tsx
ssr: ({ params, search }) => {
  if (search.status === 'success' && search.value.details) return 'data-only'
}
```

`params` and `search` are discriminated unions with `status: 'success' | 'error'`. The function runs only on the server during the initial request and is stripped from the client bundle. Returning `undefined` falls back to the inherited value.

## Defaults and inheritance

- `defaultSsr` in `createStart` changes the default for the app.
- A child inherits its parent's effective value and can only become more restrictive: `true` → `'data-only'` → `false`.
- A child that sets a less restrictive value is ignored. Example: parent `'data-only'`, child `true` stays `'data-only'`; grandchild `false` becomes `false`.
- Plan the hierarchy from the most restrictive route upward instead of fighting inheritance.

## Fallbacks

For the first route with `ssr: false` or `'data-only'`, the server renders:

1. the route's `pendingComponent`, else
2. the router's `defaultPendingComponent`, else
3. nothing.

On hydration the client keeps the fallback for at least `defaultPendingMinMs` (or the configured minimum), even if the route has no loader. Always provide a meaningful pending component for client-only routes.

## Root route

The root component can be client-only, but the document shell must still be rendered on the server. Put `<html>`, `<head>` with `<HeadContent />`, and `<body>` with `<Scripts />` in `shellComponent`. The shell wraps the root component, error component and not-found component.

## SPA mode

```ts
tanstackStart({ spa: { enabled: true } })
```

The build prerenders the root route with the pending fallback into a shell (`/_shell.html` by default), then expects the host to rewrite 404s to that shell. Server functions and server routes still work if the host forwards their paths. SPA mode trades SEO and time-to-full-content for simple static hosting. Do not enable it only to hide a hydration bug.

## Decision table

| Situation | Choice |
|---|---|
| Marketing or content page | `ssr: true` |
| Dashboard with browser-only charts | `'data-only'` or a client-only chart inside an SSR page |
| Admin page that reads `localStorage` in `beforeLoad` | `ssr: false` |
| Docs with a details panel driven by search | functional `ssr` |
| Entire app is behind login and SEO is irrelevant | SPA mode is a legitimate option |
| Third-party widget mutates DOM on mount | client-only boundary, not whole-page `ssr: false` |
