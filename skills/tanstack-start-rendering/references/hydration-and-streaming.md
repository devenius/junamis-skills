# Hydration and streaming

## Why hydration mismatches happen

The client's first render must produce the same tree as the server HTML. Sources of difference:

- `Date.now()`, `Math.random()`, generated IDs;
- `window`, `localStorage`, `matchMedia`, `navigator`;
- locale- or timezone-dependent formatting;
- user-agent branching;
- third-party scripts that mutate the DOM before hydration;
- invalid HTML nesting that the browser corrects (for example a `<div>` inside `<p>`).

## Fixing a mismatch

1. Reproduce with the production build, not only the dev server.
2. Diff the server HTML against the first client render for the failing subtree.
3. Remove the nondeterminism from render:
   - compute time or random values in an effect and store them;
   - use a stable ID from the framework;
   - move browser checks into `useEffect` or an event handler.
4. If the subtree is inherently browser-only, isolate it in a client-only component or set the route to `ssr: false`.
5. Do not suppress the warning as the fix.

## Client-only boundaries

Prefer the smallest boundary:

- a single component that renders after mount;
- a chart or map that needs `canvas` or `window`;
- a widget that owns its DOM.

Whole-route `ssr: false` is for routes whose loaders or guards also need the browser, not for one widget. Remember that `ssr: false` disables server execution of `beforeLoad` and `loader` too.

## Streaming

Start supports full-document streaming: the shell and eager content are sent first, and suspended parts are flushed as they resolve. Server functions can also stream typed chunks via a `ReadableStream` or an async generator.

Guidance:

- Put a Suspense boundary around slow, non-critical content, not around the whole page.
- Provide a fallback that matches the final layout to avoid layout shift.
- Check that no proxy or middleware buffers the response; buffering defeats streaming.
- Errors thrown after the shell is flushed cannot change the status code; design error UI inside the boundary.
- Streamed server function data is typed on the client, but each chunk still crosses the network; validate and authorize on the server.

## Data during SSR

`beforeLoad` and `loader` run on the server for SSR routes. Their return values are serialized into the document. Therefore:

- return plain, minimal DTOs;
- never include session secrets, tokens or internal rows;
- keep per-user responses out of public caches.

On the client, the same loaders run during navigation. Code must be safe in both environments or explicitly gated.

## Verification

- `curl` the route and inspect the HTML for expected content and absence of secrets.
- Load with JavaScript disabled to confirm SSR output.
- Load the client-only route cold and watch the console.
- Compare the production build, not just dev.
- For streaming, confirm chunks arrive incrementally rather than after completion.
