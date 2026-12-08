# Streaming and pending UI

Two different problems: getting bytes to the browser early (streaming) and telling the user something is happening (pending UI). Solve them separately.

## Streaming

Framework mode can stream the document. The shell flushes first; Suspense boundaries flush as their promises resolve.

```tsx
import { Suspense } from "react";
import { Await } from "react-router";

export async function loader() {
  const reviews = getReviews(); // do not await
  return { reviews };
}

export default function Product({ loaderData }: Route.ComponentProps) {
  return (
    <main>
      <h1>Product</h1>
      <Suspense fallback={<p>Loading reviews...</p>}>
        <Await resolve={loaderData.reviews} errorElement={<p>Reviews failed.</p>}>
          {(reviews) => <Reviews items={reviews} />}
        </Await>
      </Suspense>
    </main>
  );
}
```

- Return an unawaited promise from the loader and resolve it below a boundary.
- Keep the slow promise out of the shell path; an `await` above the boundary defeats streaming.
- `<Await>` handles the promise and its rejection; a plain `use(promise)` works on React versions that support it.
- v8.2.0 made the Web Streams server entry the default. Older versions and custom entries may use a different stream implementation; check `entry.server.tsx`.
- Streaming requires a runtime and adapter that forward the stream. A buffering proxy or CDN can remove the benefit.
- Test with a deliberately slow loader, not a fast local one.

## Pending UI

| Scope | API | Use |
|---|---|---|
| Global navigation | `useNavigation()` - `location`, `state`, `formMethod`, `formAction` | Top progress bar, disabling global controls |
| Link-local | `<NavLink>` render props `isPending`, `isActive` | Spinner or style on the clicked link |
| Form submission | `useNavigation()` | Submit button text for non-fetcher forms |
| Fetcher | `fetcher.state` (`idle`, `submitting`, `loading`) | Per-row save state |
| Optimistic | `fetcher.formData` | Instant checkbox/toggle/title updates |

```tsx
const fetcher = useFetcher();
const busy = fetcher.state !== "idle";
const optimisticTitle = fetcher.formData?.get("title") ?? task.title;

<fetcher.Form method="post">
  <input name="title" defaultValue={optimisticTitle} />
  <button disabled={busy}>{busy ? "Saving..." : "Save"}</button>
</fetcher.Form>;
```

Rules:

- Show pending state immediately on the interaction, not after the response.
- Do not show two competing spinners for the same navigation.
- Optimistic values must be reconcilable: when the action returns, the loader data wins.
- On error, the optimistic value must disappear and the error must be visible.
- Keep the old page visible during navigation when possible, or use a skeleton that preserves layout.
- Pending UI is not a substitute for fast loaders; measure the loader before adding a spinner.

## Navigation states

`useNavigation().state` is `idle`, `submitting` (action running) or `loading` (loaders running). `navigation.location` is the target URL. A form submission shows `submitting` then `loading`. A plain link shows `loading`.

## Progressive enhancement

The document request should render meaningful HTML, and a form should have a server action path. Before claiming enhancement:

1. Load the page with JavaScript disabled.
2. Submit the form.
3. Confirm the action runs server-side and the response is a usable document.
4. Confirm the enhanced path (fetch + pending UI) still works with JavaScript.

Fetchers and optimistic UI require JavaScript; do not claim they are progressively enhanced.

## Hydration interaction

Pending UI and streaming both depend on correct hydration. If the first client render differs from the server, React may discard the boundary and re-render it on the client, causing a flash. Fix hydration first, then tune pending states.
