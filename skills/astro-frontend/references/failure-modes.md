# Failure modes

Frontend-specific Astro symptoms with causes, evidence and recovery. Load this when a component, island, style, image or transition misbehaves.

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Component renders but is not interactive | No `client:*`, or the component is not a framework component, or its renderer is missing | Built HTML lacks the island script; `integrations[]` lacks the renderer | Add the weakest valid directive; install the renderer; keep the import direct |
| Hydration mismatch / flicker | Server output differs from first client render | `Date`, `Math.random`, `window`, locale or unstable ids in render | Make the first render deterministic; move browser-only values into effects or props |
| Props missing in island | Non-serializable value (function, class instance) | Inspect the prop at the boundary | Pass a serializable DTO or move logic into the island |
| `client:only` blank on first paint | No SSR and no fallback | Built HTML has no component markup | Add `slot="fallback"` content, or render on the server |
| Styles from parent not applied to child | Scoped styles do not cross component boundaries | Inspect the generated `data-astro-cid-*` attributes | Wrap and style, use `:global()`, or forward the rest props |
| `class` prop ignored | Component does not accept/forward it | Read the child component | Destructure `class` and spread the rest onto the root |
| Global CSS order surprising | Imports evaluated in import order; scoped styles come last | Inspect the built stylesheet order | Import the layout/global CSS first; raise specificity deliberately |
| Tailwind utilities lose to Astro image styles | Tailwind uses cascade layers, Astro responsive styles do not | Compare computed styles | Disable `image.responsiveStyles` or add explicit styles |
| Image not optimized | Image in `public/`, remote host unauthorized, or Sharp missing | Check path, `image.*`, installed `sharp` | Move to `src/`, authorize the host, install Sharp |
| Alt text error at build | Missing `alt` on `<Image />` / `<Picture />` | Compiler message | Add descriptive alt or `alt=""` when decorative |
| Transition scripts run once | Bundled module scripts execute once across client navigation | Behavior after navigating, not after reload | Re-bind on `astro:page-load`; persist only what should survive |
| Focus lost after navigation | No focus management with client routing | Keyboard test across navigation | Move focus to a sensible target; keep the route announcement intact |
| `set:html` renders unexpected markup | Value is unescaped by design | Trace the value to its source | Sanitize untrusted HTML; prefer normal expressions or `set:text` |
| Whitespace missing between inline elements | Astro 7 `compressHTML: 'jsx'` default | Compare source and rendered output | Insert `{" "}` or set `compressHTML: true` |

When the Astro version, renderer or output mode is unknown, report the missing evidence instead of guessing.
