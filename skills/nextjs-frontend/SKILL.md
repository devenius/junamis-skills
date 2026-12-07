---
name: nextjs-frontend
description: "Use when the interactive client layer of a Next.js App Router application is the problem: deciding where \"use client\" begins, passing server data into islands, wiring forms to Server Functions with useActionState, useFormStatus or useOptimistic, keeping filters in search params, choosing Link prefetch and scroll behavior, or fixing hydration and focus after client navigation. Owns the Next.js composition of React UI; rendering strategy, action validation, authorization, caching and general design-system work belong to sibling skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js frontend

## Purpose and activation

Own the client-facing layer of an App Router application after the route tree and rendering strategy exist: where the server/client boundary runs, how interactive islands receive server data, how navigation and URL state behave, how forms submit to Server Functions, what users see while an action is pending, and whether the result is hydration-safe and accessible.

The outcome is a deliberate boundary map, narrow serializable props, a defined interaction state machine, URL-backed navigation where the state is shareable, and browser evidence for the flows that changed.

Activate when:

- a root layout or page became a Client Component because one control needs state;
- a filter, tab, sort or pagination state must survive refresh, deep links and the back button;
- a form must submit to a Server Function with pending, field-error and optimistic states;
- links feel slow, skeletons flash, or scroll position is wrong after navigation;
- hydration warns, or browser-only code runs at the wrong time;
- focus is lost or nothing is announced after a client-side route change.

The task resolves here when the question is **how React UI is composed and behaves inside Next.js**. If it is **which rendering mode the route uses**, use `nextjs-rendering`.

## When not to use

- Static, dynamic, streaming or PPR decisions, and Suspense architecture above the component: `nextjs-rendering`.
- Server Action signatures, payload validation, HTTP semantics, idempotency and authorization: `nextjs-backend` and `nextjs-authentication`.
- Cache tags, `revalidateTag`, `updateTag`, `refresh` policy or freshness: `nextjs-caching`; this skill only calls the mutation API the backend owner defines.
- Route tree, route groups, parallel routes, locale segments or URL architecture: `nextjs-architecture`.
- Design tokens, variants, visual hierarchy or a component library API: `frontend-components` or `ui-ux-design` (planned); Next.js adds nothing.
- General React state, effects, reducers or context design: `react-state` and `react-hooks`.
- A measured bundle or interaction regression: `nextjs-performance` or `frontend-performance` (planned) after a baseline.

## Project discovery

Read the installed versions and the actual route files. Do not name an API from memory.

| Area | Evidence to collect |
|---|---|
| Next.js and React | `node -p "require('next/package.json').version"` and the same for `react`/`react-dom`; lockfile; whether App Router, Pages Router or both are present. |
| Routing conventions | `app/` tree, layouts, `loading.tsx`, `error.tsx`, `not-found.tsx`, parallel slots and their `default.js`; `middleware.ts` or `proxy.ts` rewrites. |
| Boundary graph | Files with `"use client"` and `"use server"`, what each client file imports, and which server modules leak into the client graph. |
| Data into islands | Props crossing the boundary, promises read with `use()`, Server Functions passed as props, DTO shapes and `server-only` usage. |
| Forms and mutations | `<form action>`, `useActionState`, `useFormStatus`, `useOptimistic`, event-handler actions, validation and error shape. |
| Navigation and URL | `<Link>` usage and `prefetch`, `useRouter`, `usePathname`, `useSearchParams`, page `searchParams`, scroll and hash behavior. |
| State ownership | Local, lifted, context, URL and external store; which server data is refetched on the client and why. |
| Feedback and accessibility | Segment loading and error files, Suspense fallbacks, skeleton dimensions, focus target after navigation, live regions, dialog behavior. |
| Verification | Build, type-check, lint, component test and browser E2E commands; whether JavaScript-disabled and slow-network runs are possible. |

### Version gates

| Installed | Consequence |
|---|---|
| Next.js 16 | `params` is a Promise in pages, layouts, routes, `default.js` and metadata image files; `searchParams` is a Promise in pages only; metadata image `id` is a Promise when generated. `PageProps`/`LayoutProps` come from `next typegen` (15.5+). `sitemap` receives `id` as `Promise<string>`. Global `scroll-behavior` is no longer overridden during navigation. |
| Next.js 15 | Request APIs still allow a synchronous compatibility path in some releases; write the async form and let the codemod or types confirm. `fetch` is not cached by default. |
| Next.js 13–14 | Synchronous `params`/`searchParams`; no `useActionState`; Server Actions arrive in 14. Server Functions and `"use server"` are not available in the Pages Router. |
| React 19 | `useActionState`, `useFormStatus`, `useOptimistic` and `use(promise)` are available; `useFormState` is deprecated. |
| React 18 | No `useActionState` or `useOptimistic`; a framework-provided `useFormState` is the older form path. |
| React 19.3 | `use(browser())` can keep a browser-only component out of the server render inside Suspense; it does not excuse nondeterminism elsewhere. |

`proxy` is the Next.js 16 rename of `middleware`, runs on Node.js and cannot be configured to edge. If the project still uses `middleware` for edge behavior, do not rename it blindly; read the installed upgrade guide and check rewrites that affect links and prefetch.

## Workflow

1. **Discover and fix the version.** Complete the table above. Record the App Router version, React major and whether the route is prerendered or dynamic. A UI fix that assumes the wrong request API or form hook is a regression.
2. **Draw the boundary map.** Mark server-rendered content, interactive islands, providers and the exact data each island needs. Prefer the smallest client boundary; read `references/server-client-composition.md` before moving a directive.
3. **Define the data and action contract.** Write the DTO and Server Function signature the client will use. Confirm the DTO is serializable, minimal and free of secrets, and that authorization is enforced in the action or data layer, not in the UI.
4. **Design the states before markup.** For every interaction, define idle, pending, success, validation error, server error and empty. Decide which state is URL-backed, which is optimistic and which waits for the server.
5. **Implement navigation and URL state.** Use `<Link>` for navigation and search params for shareable filters, sort, tabs and pagination. Keep transient UI state local. Follow `references/navigation-and-url-state.md`.
6. **Implement forms and feedback.** Use a form action where a form exists, `useActionState` for returned errors, `useFormStatus` for nested submit controls and `useOptimistic` only when rollback is well defined. Follow `references/forms-and-actions.md`.
7. **Check hydration and accessibility.** Remove browser reads, time, randomness and locale drift from render. Verify focus, announcement, error association and keyboard behavior across a client navigation. Follow `references/hydration-and-accessibility.md`.
8. **Verify in a browser.** Run the project's checks, then exercise the real flow, including back/forward, slow network and JavaScript-disabled submission where progressive enhancement is promised. Report exact commands and any check not run.

### Decision table

| Situation | Choose | Avoid |
|---|---|---|
| One button in a static header | A leaf Client Component; keep the layout a Server Component | `"use client"` on the layout or page |
| Theme, session or query provider | A Client Component that accepts `children` and wraps as deep as possible | Putting the provider around `<html>` and pulling the tree into the client graph |
| Server data already fetched | Pass a narrow DTO to the island | `useEffect` refetch of data the server already has |
| A promise should stream into a client island | Pass the promise and read it with `use()` inside a Suspense boundary | Recreating the promise each render |
| Filters, sort, tabs, pagination | URL search params plus `<Link>` or `router.replace` | Local state that disappears on refresh or breaks Back |
| A mutation with a form | `<form action={serverAction}>` and `useActionState` | `onClick` plus a manual `fetch` when a form and progressive enhancement fit |
| A submit button deep inside a form | `useFormStatus` in a child Client Component | Passing `isPending` through many props |
| A reversible list update | `useOptimistic` reconciled by the action result | Optimism for payments or other irreversible effects |
| Navigation to a page | `<Link>`, preserving modifier clicks and open-in-new-tab | `useRouter().push` in a click handler for ordinary links |
| A route handler, file download or logout | A plain `<a>` or a form POST | `<Link>`, which may prefetch and run the handler |
| A hard reload is correct | Plain `<a>` / full navigation | Fighting the router to force a reload |

## Correctness, security, accessibility and performance

**Boundaries.** `"use client"` declares the start of the client module graph. Every import and directly rendered component below it is bundled for the browser; Server Components passed as `children` or other props stay server-rendered. A directive at a layout or page hoists the whole subtree. Providers belong in a client wrapper around `{children}`, not around the document.

**Props and secrets.** Props are serialized into the RSC payload and inlined into the initial HTML. Pass only the fields the island uses. Functions other than Server Functions, class instances and non-plain objects are rejected; `Date`, `Map`, `Set`, typed arrays and Promises are supported by current RSC serialization but can still create timezone or identity bugs if rendered directly. Never pass tokens, internal URLs or a full database row. Mark server modules `server-only` and keep non-`NEXT_PUBLIC_` variables on the server.

**Actions are public endpoints.** A Server Function is reachable by direct POST, not only through the UI. Validate and authorize every call on the server, scope mutations to the current user or tenant, and use an idempotency key or uniqueness constraint for duplicate-sensitive operations. A disabled button is feedback, not a security control.

**Forms.** Prefer the native form and submit button so Enter, autofill and password managers work. Keep field errors associated with inputs (`aria-describedby`, `aria-invalid`) and move focus to the first invalid field or an error summary. `useActionState` queues dispatches sequentially; call its dispatcher inside a transition or pass it to an action prop, or pending state will not update. `useFormStatus` reads the nearest parent form and must be rendered inside it.

**Navigation.** A client transition keeps shared layouts and does not reload the document. Preserve link semantics: do not intercept clicks with a `div`, and do not break Ctrl/Cmd-click, middle-click or `target="_blank"`. Use `replace` for ephemeral URL updates such as keystroke-driven filters and `push` for a new history entry. `router.refresh()` is a data refresh, not a replacement for navigation.

**URL state.** Treat the URL as a schema: define parameter names, allowed values, defaults and normalization. Omit defaults from the URL, keep ordering deterministic and reject unknown values server-side. A page's `searchParams` is a Promise in Next.js 16; layouts do not receive it. Reading `useSearchParams` in a prerendered route forces the nearest client subtree to render on the client, so wrap it in Suspense or read the page prop on the server.

**Hydration.** The first client render must reproduce the server HTML. Do not read `window`, `localStorage`, `Date.now()`, `Math.random()`, the ambient timezone or a mutable module value during render. Move browser work into an effect or an explicit client-only boundary; use `useId` for generated ids. `suppressHydrationWarning` is a one-level escape hatch for a proven unavoidable value, not a fix.

**Accessibility.** A client navigation does not reload the document. Check where focus lands, whether the document title and main heading update, and whether the new view is announced; add an explicit focus target and live region where the framework or layout does not provide one. Keep loading fallbacks semantically equivalent to the final content, mark decorative skeletons `aria-hidden`, and never put focusable fake controls in a fallback. Dialogs need focus containment, Escape handling and a labelled name. Preserve focus and scroll across a reveal.

**Performance at the UI layer.** The boundary is the main bundle decision: every client import ships. Keep providers and interactive leaves small, lazy-load heavy editors and charts from a client boundary with `next/dynamic`, and avoid client-side refetching of server data. Use `next/image` with dimensions or `fill` plus `sizes`; preload only the actual LCP image (`preload` on Next.js 16, `priority` on 15 and earlier). Prefetch long lists selectively rather than disabling it globally or prefetching every row.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Boundary creep | A layout directive pulls the page into the client graph. Move the directive to the leaves, extract a provider wrapper around `children`, and confirm server modules no longer appear in the client bundle. |
| Non-serializable prop | A `Date`, `Map`, class instance or ORM row crosses the boundary and fails at runtime. Map to a plain DTO at the server edge and pass primitives or supported containers only. |
| Secret or server-only leak | A client import reaches a module that reads a private key. Remove it from the client graph, add `server-only`, rotate any exposed secret, and add a build or lint check. |
| Form works only after hydration | The form depends on an `onSubmit` handler or client validation. Switch to a form action, keep server validation authoritative, and test with JavaScript disabled if the product promises it. |
| Duplicate submission | The button is disabled after the first click but the mutation still runs twice. Add server-side idempotency or a uniqueness constraint; keep pending UI for feedback. |
| Optimistic lie | The UI shows success before the server confirms and never rolls back. Derive the optimistic value from server state, clear it when the action settles, and surface the returned error. |
| Filters lost on refresh | Filter state lives only in `useState`. Move shareable state into search params and normalize defaults. |
| Navigation trap | A `useRouter` click handler replaces a link. Restore `<Link>` (or `<a>` for downloads and handlers) and verify modifier clicks, Back and open-in-new-tab. |
| `useSearchParams` build failure | A static page reads it without Suspense. Wrap the client subtree in Suspense or read `searchParams` in the page Server Component and pass the value down. |
| Hydration mismatch | Find the divergent input (time, locale, randomness, browser API, auth, feature flag, invalid nesting) and make the first render deterministic. Do not suppress first. |
| Focus lost after navigation | Nothing moves focus to the new heading. Add a skip-to-content target and a route-change focus/announcement step, then verify with a keyboard and screen reader. |
| Error blanks the route | An unexpected action error is thrown without a boundary. Return expected validation errors as state; let unexpected errors reach `error.tsx` with a retry path. |
| Blocked or unverified | Report the missing version, action contract, design tokens or browser access. State the smallest decision needed instead of guessing. |

## Verification and completion criteria

Use the project's real commands and record **passed**, **failed** or **not run**.

```bash
pnpm exec tsc --noEmit
pnpm exec eslint .
pnpm test -- <component-or-flow-pattern>
pnpm build
pnpm start          # or the project's production preview
```

Add task-specific evidence:

- a browser flow for the changed interaction, including pending, success, validation error, server error and empty states;
- URL checks: deep link, refresh, Back/Forward, default omission and an invalid parameter;
- a form submission with JavaScript disabled where progressive enhancement is claimed;
- a slow-network or throttled run proving the loading state appears and does not shift layout;
- a hydration check with a clean console on the production build;
- a keyboard-only pass with focus after navigation, error association and dialog Escape behavior;
- a bundle inspection showing the new client imports are proportional to the interaction.

Complete when:

- the server/client boundary is explicit and the client graph contains no server-only module or secret;
- every prop crossing the boundary is serializable, minimal and needed by the UI;
- every interaction defines idle, pending, success, validation error, server error and empty behavior;
- shareable state lives in the URL, transient state stays local, and Back/Forward behave correctly;
- the Server Function validates and authorizes independently, with duplicate-submission protection where it matters;
- hydration is clean, focus and announcements are verified, and the checks above ran;
- the report names changed files, evidence and unverified assumptions.

## Related first-party skills

Load on demand; none is mandatory. If a named sibling is absent, apply this skill's method and record the gap.

- `nextjs` — family context, version discovery and child selection.
- `nextjs-rendering` — owns server/client rendering strategy and Suspense architecture; this skill owns the UI inside the client boundary.
- `nextjs-backend` — owns Server Function signatures, validation, HTTP errors and mutation semantics.
- `nextjs-authentication` — owns session and authorization; the client only reflects permissions.
- `nextjs-caching` — owns cache and revalidation; optimistic UI is not a cache strategy.
- `nextjs-architecture` — owns route tree, route groups and URL structure.
- `react`, `react-hooks`, `react-state`, `react-components` — canonical React technique; this skill supplies the Next.js adaptation.
- `frontend-components`, `frontend-forms`, `frontend-feedback`, `frontend-accessibility`, `frontend-state` — canonical frontend practice; do not duplicate it.
- `frontend-navigation` (planned) — general navigation model; this skill maps it to `next/link` and `next/navigation`.
- `frontend-testing` (planned) and `playwright-flows` (planned) — browser and component verification strategy.
- `state-management-tanstack-query` (planned) — only when client-side server-state caching is genuinely needed alongside RSC.

## External recommendations

None. This capability records no optional external skill. UI correctness, forms and accessibility follow the first-party skills and official Next.js/React documentation. Do not load or bundle a third-party Next.js skill for this capability; first-party fallback is this skill, its references and the installed version's documentation.

## Sources

- Next.js, "Server and Client Components" (last updated 2026-11-25). Accessed 2026-12-07.
- Next.js, "Linking and Navigating" (2026-11-17) and "Link Component" (2026-12-03). Accessed 2026-12-07.
- Next.js, "Mutating Data" (2026-10-14). Accessed 2026-12-07.
- Next.js, "`useSearchParams`" (2026-10-19). Accessed 2026-12-07.
- Next.js, "How to upgrade to version 16" (2026-12-04), for async request APIs, image/sitemap parameters and scroll behavior. Accessed 2026-12-07.
- React, "`useActionState`", "`useFormStatus`", "`useOptimistic`" and "`use`". Accessed 2026-12-07.
- React, "`'use client'`" and "Server Components". Accessed 2026-12-07.
- MDN, "FormData", "URLSearchParams" and "History API". Accessed 2026-12-07.
- The project's installed `next`, `react` and `react-dom` versions are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Server/client composition](references/server-client-composition.md) | Placing `"use client"`, extracting providers, designing serializable DTOs, streaming promises with `use()`, or stopping server-only leakage |
| [Forms and actions](references/forms-and-actions.md) | Implementing a form action, `useActionState`, `useFormStatus`, optimistic updates, progressive enhancement, validation errors or duplicate-submission protection |
| [Navigation and URL state](references/navigation-and-url-state.md) | Choosing Link versus router versus `<a>`, tuning prefetch, fixing scroll, or modeling search params, filters and pagination |
| [Hydration and accessibility](references/hydration-and-accessibility.md) | A hydration mismatch, a browser-only widget, or focus, announcements and error association across client navigation |
| [Sources](references/sources.md) | Checking the exact Next.js/React page and date behind a version-dependent claim |
