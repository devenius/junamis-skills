# Errors and redirects

Errors and redirects are part of the route contract. Decide them per route, not from a single global handler.

## Error boundaries

React Router renders the closest boundary above the route that threw.

```tsx
// Framework mode: the error is a prop
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  if (isRouteErrorResponse(error)) {
    return <h1>{error.status} {error.statusText}</h1>;
  }
  return <h1>Something went wrong</h1>;
}
```

```tsx
// Data mode: read it with a hook
function RootErrorBoundary() {
  const error = useRouteError();
  return isRouteErrorResponse(error) ? <p>{error.status}</p> : <p>Error</p>;
}

createBrowserRouter([
  { path: "/", Component: Root, ErrorBoundary: RootErrorBoundary },
]);
```

- Always have a root boundary. Add nested boundaries where the surrounding shell should survive.
- Boundaries catch errors from loaders, actions, components, headers, links and meta in the route subtree.
- In framework production builds, server errors are sanitized before reaching the browser; `throw data(yourData)` is not sanitized because it is intended to render.
- Do not use a boundary as control flow for form validation. Return validation data from the action.

## Throwing HTTP responses

```ts
import { data } from "react-router";

export async function loader({ params }: Route.LoaderArgs) {
  const record = await db.record.find(params.id);
  if (!record) throw data("Record not found", { status: 404 });
  return record;
}
```

Use `data()` or a plain `Response` for status, headers and body. If the installed version does not export `data()`, throw a `Response` instead. Branch in the boundary with `isRouteErrorResponse`.

## Redirects

```ts
import { redirect } from "react-router";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getUser(request);
  if (!user) throw redirect("/login?returnTo=" + encodeURIComponent(new URL(request.url).pathname));
  return { user };
}
```

- `redirect(url, init)` returns a `Response` with `Location` and defaults to 302.
- It accepts absolute URLs and can leave the site. Never pass an unvalidated user-supplied target; allowlist known paths or same-origin URLs.
- Throw it from a loader; return it from an action when the form should navigate.
- In an action, a redirect revalidates the destination unless a newer navigation supersedes it.
- Avoid redirecting from `/login` back to `/login`; whitelist public paths.
- `redirectDocument` forces a document navigation (useful when leaving the client app); `replace` avoids a history entry.

## Recommended boundary layout

```
root (boundary: last resort, full page)
  app layout (boundary: keeps nav and session shell)
    records layout (boundary: keeps list)
      record detail (boundary: 404 for one record)
```

A leaf 404 should not blank the whole app. A root crash should still render a usable page.

## Recovery checklist

1. Reproduce with a direct URL and with a client navigation.
2. Identify the throw site and the nearest boundary.
3. Distinguish an expected response (404/403) from a bug (undefined access, network failure).
4. Fix the cause; do not widen the boundary to hide it.
5. Add a test that throws from the route and asserts the chosen boundary.
