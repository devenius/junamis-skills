# Streaming and errors

## When to load this reference

Load when `load` returns promises, when a slow layout affects page rendering, when a streamed section fails, or when `+error.svelte` does not behave as expected.

## Streaming promises from load

```js
// +page.server.js
export function load({ fetch }) {
  return {
    fast: await fetch('/api/summary').then(r => r.json()),
    slow: fetch('/api/report').then(r => r.json()) // returned unawaited -> streamed
  };
}
```

```svelte
{#await data.slow}
  <p>Loading report…</p>
{:then report}
  <Report {report} />
{:catch err}
  <p>Could not load the report.</p>
{/await}
```

- Awaiting inside `load` blocks the response; returning the promise lets the shell render first and fills the value later.
- Streaming depends on the adapter and runtime. Verify it in the target environment, not only in dev.
- Data is serialized as it resolves; ensure values are serializable.
- Dependency tracking ends when `load` returns. Reads inside a nested promise are not tracked; access params/url in the main body.

## Layout versus page timing

- Layout and page loads run concurrently unless the child calls `await parent()`.
- A slow `+layout.server.js` blocks a child that awaits `parent()`, but not one that does not.
- Put slow, page-specific data in the page load, not the layout.
- A layout load that throws still lets the page load run, but the client does not receive the page data.

## Error boundaries

```text
+layout.svelte
  +error.svelte        catches errors from children of this layout
  dashboard/
    +page.server.js    throws error(404, 'Not found')
```

- `error(status, message)` throws an expected HTTP error; the nearest `+error.svelte` renders with `page.status` and `page.error`.
- An error thrown in `+layout.svelte`/`+layout.server.js` is caught by the parent boundary, not the `+error.svelte` beside it.
- The root boundary is `src/routes/+error.svelte`; `src/error.html` is the fallback when the app cannot render.
- Errors during client-side navigation and during SSR should be checked separately.

```js
// hooks.server.js
export function handleError({ kind, error, event }) {
  console.error(error);            // log details server-side
  return { message: 'Something went wrong.' }; // safe client message
}
```

In Kit 3, `handleError` receives all errors and can influence the status code. Never return stack traces, SQL, tokens or internal paths.

## Late errors and streaming

Once the response status and headers are sent, a failure in a streamed promise cannot change them. Design for it:

- Render a local catch state for each streamed value.
- Do not put critical authorization decisions in a late promise.
- Do not stream data the user is not allowed to see, even if the UI would hide it.

## Timeouts and aborts

- Use `AbortSignal`/`event.request.signal` where the runtime supports it.
- Set timeouts on upstream fetches; a hung promise can hold a streamed section open.
- Clean up subscriptions in components.

## Verification

- View the raw HTML: is the shell present, and is the streamed placeholder present?
- Inspect the network waterfall: does the shell arrive before the slow data?
- Force the slow promise to reject and confirm the UI shows a catch state, not a blank page.
- Hit a route that throws and confirm the right boundary and status.
- Confirm the production adapter, not just dev, supports streaming.

## Cautions

- Streaming is not a substitute for fast data.
- A streamed value still counts against serialization and memory.
- Error messages are user-facing; keep them generic and log the detail.
- Do not leak whether a resource exists through differing status codes unless that is intentional.
