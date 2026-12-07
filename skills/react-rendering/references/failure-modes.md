# React rendering failure modes

## When to load this reference

Load when a rendering symptom has more than one plausible cause: a hydration warning, a fallback that never appears or never leaves, layout shift, a laggy input, state that resets, a client bundle that leaks server code, or an untrusted iframe.

## Hydration mismatch

| Symptom | Cause | Recovery |
|---|---|---|
| Currency, number or date text differs | No explicit locale; Node and browser resolve different defaults or `Intl` data | Format with explicit locale and timezone, pass the string, share one formatter |
| Time or random value differs | `Date.now()`, `new Date()` or `Math.random()` during render | Generate on the server and pass it, or render after hydration in a client-only boundary |
| Markup differs only for signed-in users | Server session and client cache disagree | Make the server the first-render source of truth; pass the resolved user |
| A widget renders empty on the server | Browser-only library or `window` read | Stable placeholder, then mount in a client-only boundary |
| Invalid nesting warning | `<div>` inside `<p>`, `<tr>` outside `<tbody>`, nested `<a>` | Fix the DOM structure |

`suppressHydrationWarning` is a one-level escape hatch for a value that genuinely cannot be made stable. It does not patch text and does not prevent handlers from attaching to the wrong element. A mismatch that only appears in development still needs a cause; StrictMode can expose it, not create it.

## Boundary mistakes

- **Root boundary.** The shell becomes a spinner, so streaming and first paint are lost. Move Suspense down to the waiting regions; keep layout, navigation and primary action outside.
- **Per-row boundary.** Dozens of boundaries flicker independently and fragment announcements. Use one boundary per meaningful region.
- **Boundary without an error partner.** A rejected `use` Promise goes to the nearest error boundary; without one, the route blanks. Pair every data boundary with a failure boundary.
- **Fallback mismatch.** Different height, font metrics or grid gaps cause layout shift and can lose scroll position. Reserve dimensions from the final component.
- **Fallback as the only accessible content.** A skeleton must not be the only label or the only focusable control. Keep real text outside the boundary and hide decorative shapes with `aria-hidden`.
- **Effect fetch inside Suspense.** Suspense does not see fetches started in effects or event handlers. Use the framework's Suspense-enabled data path or a cached Promise read with `use`.
- **Hidden content on resuspend.** Already revealed content shows the fallback again unless the update is a transition or deferred value. That is a UX decision, not a bug to suppress with more boundaries.

## Purity and identity

- **Mutation during render.** Pushing into a prop array or assigning to a module variable makes output depend on call order. Copy locally or pass a new value from the owner; StrictMode double render makes this visible.
- **Browser read during render.** `window`, `document`, `localStorage` and `matchMedia` are absent on the server and can change on the client. Read them after mount or isolate the subtree behind a browser-only boundary.
- **Unstable key.** Index keys on reorderable rows move state to the wrong item; keys based on render output or randomness remount every time and lose focus. Use a domain id.
- **Accidental key reset.** A key that changes when a parent re-renders resets the subtree. Change a key only to reset state deliberately.
- **Component type in render.** Defining a component inside another component creates a new identity on every render and remounts its subtree.
- **Side effect that must run once.** React may render twice in development and may abandon a render. Put writes, subscriptions and analytics in effects or events.

## Transition and deferred-value failures

| Failure | Cause | Recovery |
|---|---|---|
| Cursor lags while typing | `setQuery` is inside `startTransition` | Keep the input's state update urgent; defer only the result tree |
| Pending spinner never clears | Promise recreated per render, or `isPending` read from the wrong component | Cache the Promise; own the transition where the update is scheduled |
| Results stay stale forever | Deferred value never changes because the source object is recreated | Pass a primitive or a stable object from outside render |
| Update after `await` is not a transition | React loses transition scope after an async boundary | Wrap the post-`await` state update in another `startTransition` |
| Out-of-order async results | Multiple actions complete in arbitrary order | Add request identity, abort or a queue; use `useActionState` for form actions |
| External store tears | Store mutated during a concurrent render | Read through `useSyncExternalStore` with a cached snapshot and server snapshot |

## Server/client and security failures

- **Non-serializable prop.** Ordinary functions, class instances, null-prototype objects and non-global symbols cannot cross the boundary. Pass a Server Function for mutation, or a plain DTO. `Date`, `Map`, `Set`, typed arrays and Promises are serializable in current RSC documentation, but still need a deterministic formatting strategy.
- **Server-only import in client code.** A database client, filesystem module or secret-bearing SDK imported from a `"use client"` module ends up in the client graph or fails the build. Move it to a server module and pass only the result.
- **Broad DTO.** Passing a full invoice, user or order row leaks internal fields even if the UI hides them. Select only the fields the client renders.
- **Hidden UI as authorization.** Hiding a delete button is presentation. Enforce permission in the server action, route handler or data layer, return the correct status, and add a negative test.
- **Secret in props or HTML.** Private environment variables, tokens, internal URLs and raw session objects must not be serialized into client props. Check the rendered HTML and client bundle, not just the component source.
- **Untrusted iframe URL.** A user-supplied `src` can frame the app or leak referrer data. Allowlist the scheme and origin, use a least-privilege `sandbox`, set `referrerpolicy` and a CSP `frame-src`. Cross-origin DOM access throws; never disable the same-origin policy to work around it.
- **Unvalidated `postMessage`.** A resize or height message must be checked against the expected origin and source before use. Never trust a payload because it has the right shape.

```js
const ALLOWED_ORIGIN = 'https://widgets.example.com';

iframe.contentWindow?.postMessage({ type: 'resize', height }, ALLOWED_ORIGIN);

window.addEventListener('message', (event) => {
  if (event.origin !== ALLOWED_ORIGIN) return;
  if (event.source !== iframe.contentWindow) return;
  if (event.data?.type !== 'resize') return;
  // Validate the value before using it.
});
```

Do not add `allow-same-origin` together with `allow-scripts` to untrusted content: that combination can let the frame remove its own sandbox. Do not proxy the parent DOM into the frame; design a message protocol with validated fields.

## Framework duplication, no-JS and divergence

- **Re-implementing routing or caching.** If the meta-framework owns loaders, cache tags, ISR or streaming, use its primitives.
- **Blank no-JS page.** A client-only route that promises server-rendered content needs a server-rendered shell, or the product must state that JavaScript is required. Check with JavaScript disabled.
- **Error boundary swallows the failure.** A fallback with no logging and no retry turns an incident into a silent blank region. Log route, release and component stack; give the user a next step.

## Blocked and reporting

Report blocked when the rendering mode or React major is unknown, the bug only reproduces with production data or credentials that are unavailable, the framework owns the failing boundary and its behavior cannot be inspected, or an authorization decision needs an owner. State what was tried, the missing evidence, the smallest decision needed and what remains unverified. Do not present a conditional guess as a verified fix, and do not claim a check ran when it did not.

## Sources

Checked 2026-12-07.

- React, "Keeping Components Pure": https://react.dev/learn/keeping-components-pure
- React, "`hydrateRoot`": https://react.dev/reference/react-dom/client/hydrateRoot
- React, "`<Suspense>`": https://react.dev/reference/react/Suspense and "`use`": https://react.dev/reference/react/use
- React, "`useTransition`": https://react.dev/reference/react/useTransition and "`useDeferredValue`": https://react.dev/reference/react/useDeferredValue
- React, "`useSyncExternalStore`": https://react.dev/reference/react/useSyncExternalStore
- React, "`'use client'`": https://react.dev/reference/rsc/use-client
- React, "`Component`" (error boundaries): https://react.dev/reference/react/Component
