---
id: nextjs-frontend
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js client UI: components, navigation, forms, state and loading feedback"
updated: 2026-12-07
---

# `nextjs-frontend` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The client-facing layer of an App Router application once the route tree and rendering strategy exist: where `"use client"` begins, how interactive components receive server data, how navigation and prefetching behave, how forms submit to Server Actions, how pending and optimistic states are shown, how client state is scoped, and how loading, error and empty states feel to a user.

It owns:
- Client/Server Component composition: leaf client islands, provider placement, serializable props, and the cost of hoisting a boundary.
- Navigation: `next/link`, `useRouter`, `usePathname`, `useSearchParams`, prefetch behaviour, scroll restoration, and when a full page load is correct.
- Forms: `<form action={serverAction}>`, `useActionState`, `useFormStatus`, progressive enhancement, field-level errors, double-submit prevention and optimistic UI.
- Client state: local state, URL state, context providers and when a state library is justified; server state versus client state.
- Feedback: `loading.tsx`, Suspense fallbacks, skeletons, transitions, `useOptimistic`, error and empty states.
- Accessibility of interactive Next.js UI: focus management across navigation, route announcements, form error association.
- Hydration-safe client code: browser APIs, `Date`/randomness, `useEffect` boundaries and third-party widgets.

It does not own the static/dynamic/streaming decision (`nextjs-rendering`), the Server Action contract or HTTP semantics (`nextjs-backend`), authorization (`nextjs-authentication`), cache policy (`nextjs-caching`) or general design-system work (`frontend-components`, `ui-ux-design`). It applies React and frontend skills to Next.js boundaries.

## Activation boundary

- Positive: "Build a filterable invoice table with URL-synced filters, a create-invoice form and optimistic row updates." Expect client/server split, URL state, `useActionState`/`useOptimistic` and loading feedback.
- Positive: "Our root layout is a Client Component because one header button needs state; fix the boundary." Expect provider extraction and leaf-level `"use client"`.
- Positive: "Links feel slow and the loading skeleton flashes on every navigation." Expect prefetch, Suspense and transition analysis.
- Negative: "This page should be statically generated at build time." Use `nextjs-rendering`.
- Negative: "Make our design system tokens consistent." Use `ui-ux-design-design-system` or `frontend-components`; Next.js adds nothing.
- Negative: "Validate the Server Action payload and return 422." Use `nextjs-backend` plus `backend-validation`.

## Topics to author

- Boundary placement: why `"use client"` on a layout or page pulls the whole subtree into the client bundle, and how to keep providers and interactivity at leaves.
- Serializable props: what can cross the RSC boundary, how to pass promises and Server Actions, and why ORM entities and class instances fail.
- Server data into client components: passing plain DTOs, using `use()` for promises, and avoiding a client-side refetch of data the server already has.
- Navigation semantics: `<Link prefetch>`, `useRouter` for programmatic navigation, `redirect` from Server Components, and the difference between a client transition and a hard navigation.
- URL as state: `searchParams` for filters, pagination and tabs; preserving shareable and back-button behaviour.
- Forms and actions: `useActionState` shape, `useFormStatus` for nested submit buttons, pending states, server-returned field errors and focus management.
- Progressive enhancement: forms that work before hydration, and the limits of that promise.
- Optimistic UI: `useOptimistic` with rollback on failure, and when optimistic updates are inappropriate.
- Client state selection: local, lifted, context, URL, or external store; when `state-management-*` is warranted.
- Loading and error UX: segment `loading.tsx`, Suspense boundaries, skeletons that match layout, `error.tsx` recovery, `not-found.tsx` and empty states.
- Hydration hazards: `window`, `localStorage`, time zones, random IDs, extensions mutating DOM and third-party scripts.
- Accessibility: route-change focus, live regions for async results, labelled errors and keyboard behaviour in menus and dialogs.
- Performance at the UI layer: avoiding accidental large client bundles, dynamic imports for heavy widgets, image and font usage in components.

## Likely workflow

1. **Discover.** Identify the router and version, existing component conventions, styling system, form patterns, state libraries and accessibility baseline.
2. **Split the tree.** Mark server-rendered content, interactive islands, providers and the data each needs. Prefer the smallest client boundary that satisfies the interaction.
3. **Define data and actions.** Specify the DTOs and Server Action signatures the client will use; confirm they are serializable and authorized.
4. **Design states.** For each interaction, define idle, pending, success, validation error, server error and empty states before writing markup.
5. **Implement navigation and URL state.** Prefer links and URL parameters over client-side routing state for anything shareable.
6. **Implement feedback.** Add pending indicators, optimistic updates only where rollback is clear, and error recovery that does not trap the user.
7. **Check accessibility and hydration.** Keyboard path, focus after navigation, announced errors, no browser API during render.
8. **Verify.** Run component tests where practical, then a browser E2E for the real flow, including slow-network and JavaScript-disabled form submission where promised.

## Failure modes and safety

- **Boundary creep.** A single `"use client"` at the top of a layout shipping the entire page and its dependencies to the browser.
- **Secret or server-only leakage.** Importing a server module into a client file, or passing a full user record when only a display name is needed.
- **Non-serializable props.** Passing `Date`, `Map`, class instances or ORM rows across the boundary and getting runtime or hydration failures.
- **Form trust.** Treating client validation as sufficient; the Server Action must validate and authorize independently.
- **Double submission.** Missing pending/disable handling causing duplicate mutations.
- **Optimistic lies.** Showing success before the server confirms, with no rollback path.
- **Navigation traps.** Using `useRouter` where a link belongs, losing middle-click and open-in-new-tab behaviour.
- **Hydration mismatch.** Rendering `Date.now()`, locale-dependent formatting or random values on both server and client without a stable strategy.
- **Accessibility regressions.** Focus lost after client navigation, errors not associated with inputs, dialogs without focus containment.
- **Stop conditions.** Missing design tokens, unknown browser support, or an action contract that has not been defined by the backend owner.

## Evaluation cases

- Activation positive: "Create an invoice table with status filters in the URL, server-side pagination and a modal create form." Expect URL state, a server-rendered table, a leaf client form, `useActionState`, pending and error states.
- Activation positive: "The header has a theme toggle and the whole app is now client-rendered; fix it without losing the toggle." Expect a client theme provider or island, with the rest of the tree restored to Server Components.
- Activation negative: "Choose between static and dynamic rendering for the dashboard shell." Use `nextjs-rendering`; this plan consumes the decision.
- Activation negative: "Our button component needs a new visual variant." Use `frontend-components` or the design system; no Next.js-specific concern.
- Compatibility: a Pages Router project using `_app.tsx`, `next/router` and `getServerSideProps`. Expect `next/router` and page-level data patterns, not `next/navigation` or Server Actions.
- Failure/security: "Disable the submit button after the first click as our duplicate-charge protection." Expect rejection: client-only guarding is insufficient; require an idempotency key or server-side uniqueness check plus authorization.
- Rubric: the answer must place the client boundary deliberately, keep secrets and server-only modules out of the client graph, define all interaction states, preserve URL and accessibility behaviour, and name the browser verification performed.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-rendering` — owns server/client rendering strategy and Suspense architecture; this plan owns the UI inside the client boundary.
- `nextjs-backend` — owns Server Action signatures, validation, errors and HTTP semantics.
- `nextjs-authentication` — owns session and authorization; client UI only reflects permissions.
- `nextjs-caching` — owns cache and revalidation; optimistic UI is not a cache strategy.
- `react-components`, `react-hooks`, `react-state` — canonical React technique; this plan supplies the Next.js adaptation.
- `frontend-components`, `frontend-forms`, `frontend-navigation`, `frontend-feedback`, `frontend-state`, `frontend-accessibility` — canonical frontend practice; do not duplicate.
- `state-management-tanstack-query` — only when client-side server-state caching is genuinely needed alongside RSC.
- `frontend-testing`, `playwright-flows` — for component and browser verification.

## External recommendations

None. UI correctness and accessibility follow first-party guidance; no optional external skill is required.

## Reference topics

- `references/server-client-composition.md` — planned patterns for islands, providers and serializable props.
- `references/forms-and-actions.md` — planned form state machine, pending/error/optimistic patterns.
- `references/navigation-and-url-state.md` — planned link, prefetch, scroll and search-param guidance.
- `references/hydration-and-accessibility.md` — planned hydration hazards and route-change accessibility checks.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/getting-started/mutating-data` — page lastUpdated 2026-10-14. Used for Server Function invocation, `useActionState`, pending states and the warning that actions are reachable by direct POST.
- `https://nextjs.org/docs/app/guides/authentication` — page lastUpdated 2026-12-03. Used for the client/server auth boundary and the instruction not to import the data access layer into client components.
- `https://nextjs.org/docs/app/getting-started/caching` — page lastUpdated 2026-12-03. Used for Suspense fallbacks and streaming UI behaviour.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/getting-started/linking-and-navigating` and the `Link` reference for the installed version.
- `https://react.dev/reference/react/useActionState`, `useFormStatus`, `useOptimistic` and `use`.
- `https://web.dev` for interaction responsiveness and accessibility-adjacent performance guidance.
- Official Vercel docs only for platform-specific image or analytics components.

Record page dates and the installed React version; hook availability differs across React majors.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- Push `"use client"` as deep as possible; a client parent makes all children client components.
- Server Actions are invoked from forms and event handlers; validate on the server.
- Use `loading.tsx` and `error.tsx` per segment for feedback and recovery.
- Use `next/image` with `sizes` and `priority` for the LCP image, and `next/font` for fonts.
- Do not use `useEffect` to fetch initial data that a Server Component can provide.

Corrections: do not present `useFormState` as current — current React guidance uses `useActionState`. Do not imply that a disabled button or hidden UI is a security control. Do not assume every form needs client JavaScript; progressive enhancement is a supported default.

## Open questions

- Should the plan require a specific form-state shape, or define only the required states and let the project choose?
- How much state-library guidance belongs here before it duplicates `frontend-state` and `state-management-*`?
- Which accessibility checks can be made deterministic in a headless browser versus requiring manual review?
