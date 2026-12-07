# Hydration and accessibility

## When to load this reference

Load when the console reports a hydration mismatch, a client widget touches `window` or `localStorage`, third-party code mutates the DOM, or focus and announcements are wrong after a client-side route change.

## 1. What hydration expects

The server sends HTML, then React hydrates it by attaching event handlers and reconciling the tree. The first client render must produce the same output from the same inputs. A mismatch is a correctness bug: React may recover visually while handlers attach to the wrong nodes, or the tree may remount and lose state.

| Divergence | Typical cause | Fix |
|---|---|---|
| Text differs | `Date.now()`, `new Date()`, relative time, `Math.random()` | Compute on the server and pass the value, or render it after mount. |
| Formatting differs | `toLocaleString` with an implicit locale/timezone | Pass an explicit locale and timezone, or format on the server. |
| Attribute differs | `typeof window`, feature detection, auth or flag read during render | Move the branch into an effect or a client-only boundary. |
| Random id differs | `Math.random()` or a counter used for `id`/`htmlFor` | Use `useId()`. |
| Markup differs | Invalid nesting (`<div>` inside `<p>`, `<a>` inside `<a>`) repaired by the parser | Correct the structure; do not suppress. |
| Extra text | Whitespace or comments injected around the root | Remove the injected content; check the root template. |
| Third-party DOM | Extensions, analytics, chat widgets, translation tools | Isolate the widget, hydrate around it, and do not assume you control the DOM. |
| Store snapshot differs | External store read during render | Use `useSyncExternalStore` with a cached snapshot and a server snapshot. |

## 2. Deterministic rendering rules

- Do not read `window`, `document`, `localStorage`, `sessionStorage`, `navigator` or `matchMedia` during render.
- Do not call `Date.now()`, `new Date()` without an explicit value, `Math.random()` or `crypto.randomUUID()` during render.
- Do not use the ambient timezone or locale for user-visible output. Format with explicit options or send formatted strings.
- Do not mutate module-level state during render. A value that changes between the server and client render is a mismatch.
- Prefer server-computed values for anything that depends on the request, the user, the clock or the deployment.
- Use `useId()` for accessible ids shared by labels and inputs.
- Keep the server and client trees structurally identical; conditionally rendering different elements is a mismatch even when the text looks the same.

### Browser-only values

```tsx
'use client'
import { useEffect, useState } from 'react'

export function LocalTime({ iso }: { iso: string }) {
  const [label, setLabel] = useState<string | null>(null)

  useEffect(() => {
    setLabel(new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(new Date(iso)))
  }, [iso])

  return <time dateTime={iso}>{label ?? '—'}</time>
}
```

Render a stable placeholder that reserves space, then replace it after mount. Do not render an empty string on the server and a full date on the client without a layout-stable fallback.

`suppressHydrationWarning` suppresses one level of text/attribute difference. It does not fix structure, does not apply to descendants and hides bugs. Keep it only for a proven unavoidable value such as a timestamp that is intentionally client-only, and document why.

## 3. Third-party scripts and widgets

- Load chat, analytics, A/B testing and personalization scripts outside the React-rendered content, or in a dedicated client component that does not own layout.
- Do not let a script rewrite text or inject nodes inside a hydrated subtree; if it must, isolate the region and accept that React does not own it.
- Browser extensions mutate the DOM after hydration. A mismatch that only reproduces in one browser profile may be an extension; verify in a clean profile before changing app code.
- A widget that needs `window` at import time must be dynamically imported from a client boundary, not imported into a Server Component.

## 4. Accessibility across client navigation

A client transition updates the document without a page load. Screen readers and keyboards do not automatically know that the view changed. Verify what the framework and layout actually do; do not assume a route announcer covers it.

| Check | Requirement |
|---|---|
| Focus | After navigation, focus moves to the new `<main>` or `<h1>` (with `tabIndex={-1}`) or to a skip-link target. Focus must not remain on the old link or be lost to `<body>`. |
| Title | `document.title` reflects the new page. Metadata exports handle this on the server; verify in the browser after a client transition. |
| Announcement | A polite live region announces the new page or the result of a filter. One concise message, not the whole content. |
| Skip link | The first focusable control jumps to main content and bypasses repeated navigation. |
| Heading | Each route has one descriptive `<h1>`; the outline is not broken by visual-only headings. |
| Loading | `aria-busy` or a status message describes waiting; fallbacks do not steal focus. |
| Error | An error summary receives focus, links to fields, and uses `role="alert"` only for the newly appeared message. |
| Dialog | Focus is contained, Escape closes, focus returns to the trigger, and the dialog has an accessible name. |
| Keyboard | Menus, tabs and comboboxes follow the expected arrow/Escape/Enter model; every control has a visible focus indicator. |

### Route-change pattern

```tsx
'use client'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

export function RouteFocus() {
  const pathname = usePathname()
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const main = document.querySelector<HTMLElement>('main')
    main?.focus()
  }, [pathname])

  return null
}
```

Mount this once in the layout, give `<main>` `tabIndex={-1}` and an id, and keep the announcement separate if the page needs one. Do not focus on the initial load; that would skip the top of the document.

## 5. Form and feedback accessibility

- Associate labels with controls; a placeholder is not a label.
- Mark invalid fields with `aria-invalid` and connect the message with `aria-describedby`.
- Keep the submit control's pending state perceivable in text, not colour alone; `disabled` removes it from the tab order, so consider `aria-disabled` and preventing duplicate dispatch.
- Reserve space for validation messages and error summaries to avoid layout shift.
- Announce optimistic results and rollbacks; a silent rollback looks like data loss.
- Skeletons are decorative: `aria-hidden` on shapes, a real status message outside them, and no focusable fake controls.

## 6. Verification

```bash
pnpm exec tsc --noEmit
pnpm build
pnpm start          # production mode: hydration warnings are meaningful
```

Then in a browser:

1. Open the production build with a clean console and navigate every changed route; record any hydration warning and the component stack.
2. Disable cache and throttle the network; confirm the fallback appears, the final content replaces it and the layout does not jump.
3. Use keyboard only: Tab through the page, activate a link, confirm focus lands on the new main content, then use Back and confirm focus and scroll are sane.
4. Run the changed flow with a screen reader (or the accessibility tree) and confirm the page/result announcement is not duplicated.
5. Submit an invalid form and confirm focus moves to the error and the message is read with the field.
6. Test with JavaScript disabled where server-rendered content or progressive enhancement is promised, and reproduce any extension-only mismatch in a clean profile before changing app code.

## 7. Checklist

- [ ] No browser API, clock, randomness or ambient locale is read during render; shared ids use `useId`.
- [ ] Browser-only values render after mount into a layout-stable placeholder; suppression is absent or justified.
- [ ] Focus moves to meaningful content after client navigation, not on first load; title and announcement reflect the view.
- [ ] Loading, empty and error states are perceivable and do not steal focus.
- [ ] The production console is clean and keyboard/screen-reader checks ran.

## Sources

- React, "Hydration" and "`hydrateRoot`", accessed 2026-12-07: https://react.dev/reference/react-dom/client/hydrateRoot
- React, "`useId`" and "`useSyncExternalStore`", accessed 2026-12-07: https://react.dev/reference/react/useId and https://react.dev/reference/react/useSyncExternalStore
- React, "`use`" (`browser()`), accessed 2026-12-07: https://react.dev/reference/react/use
- Next.js, "Server and Client Components", last updated 2026-11-25, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/server-and-client-components
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, Recommendation 12 December 2024, accessed 2026-12-07: https://www.w3.org/TR/WCAG22/
- W3C WAI, *ARIA Authoring Practices Guide*, accessed 2026-12-07: https://www.w3.org/WAI/ARIA/apg/
