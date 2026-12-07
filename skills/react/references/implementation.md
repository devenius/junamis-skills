# React family implementation guide

## When to load this reference

Load when you are planning a React feature, reviewing a React change end to end, choosing a child capability, mapping state ownership, or checking whether a version-gated API is available in the installed project.

## Discovery commands

Run the package-manager equivalent for the project. These commands read the installed dependency graph; the lockfile remains the authoritative record of what ships.

```bash
node -p "require('react/package.json').version"
node -p "require('react-dom/package.json').version"
node -p "require('@types/react/package.json').version"
pnpm why react react-dom
pnpm list react react-dom --depth 0
```

Useful evidence beyond the versions:

- `rg -n "'use client'|'use server'|hydrateRoot|createRoot|renderToPipeableStream|renderToReadableStream"` to find the rendering model.
- The framework config and entry points to see who owns routing, data loading and caching.
- `rg -n "babel-plugin-react-compiler|reactCompiler|eslint-plugin-react-hooks"` to find compiler and lint setup.
- `rg -n "StrictMode"` to see whether development and tests use it.
- The nearest existing feature to learn naming, data, styling and test conventions.

Do not infer RSC, Actions, streaming or the compiler from current documentation. Confirm each one in the project.

## Version register

Record the installed version before using any row. The dates are the publication dates of the official sources, not claims about the project.

| Version or tool | Relevant behavior | Guard |
|---|---|---|
| React 19.3 (2026-09-09) | Stable `<ViewTransition>`, `addTransitionType`, Fragment refs, `browser()` from `react-dom`, Trusted Types pass-through, RSC can render `<Context>` directly from a client module | Requires 19.3. Do not present these as available in 19.0-19.2. |
| React 19.2 (2025-10-01) | `<Activity>`, stable `useEffectEvent`, `cacheSignal`, partial pre-rendering, `eslint-plugin-react-hooks` v6, `useId` prefix `_r_` | `useEffectEvent` is 19.2+; Activity hidden mode cleans up effects. |
| React 19.0 (2024-12-05) | Actions, `use`, ref as a prop, `<Context value>`, `useActionState`, `useOptimistic`, `useFormStatus`, removed legacy APIs | New JSX transform required; `propTypes` ignored; function `defaultProps` removed. |
| React 18 | Automatic batching, transitions, streaming SSR, `useSyncExternalStore`, `useId`, StrictMode double-invokes effects in development | Do not apply to React 17. |
| React 17 and earlier | Legacy roots, class-heavy code, `forwardRef` required for refs, no automatic batching, no built-in `useSyncExternalStore` | Use version-valid alternatives or make the upgrade an explicit decision. |
| React Compiler 1.0 (2025-10-07) | Build-time automatic memoization and compiler-powered lint rules; supports React 17+ with a configured target and runtime package | Confirm the compiler is enabled. It is not a correctness fix. |

The installed `react` and `react-dom` versions win over any documentation example. A canary or vendor-pinned build must be recorded as such.

## Ownership map

For each value, write one owner and one lifetime. If two owners exist, the change is not ready.

| Value | Natural owner | Test |
|---|---|---|
| Current route, filters, sort, pagination that must be shareable | URL / router | Reload, deep-link and back/forward preserve the view |
| Server data and its cache | Server cache, router loader or server-state library | Navigating away and back follows the documented cache policy |
| Form draft and validation | Form component or form library | Typing, reset, submit and server error paths are correct |
| Open/closed, hover, selected row | Component | Parent re-render does not reset it unexpectedly |
| Value shared by siblings | Lifted parent or context | Moving the provider changes all consumers consistently |
| Value shared across routes or non-React code | External store | `useSyncExternalStore` snapshot is stable and SSR-safe |
| Value derived from props or other state | Render | No second state copy; deleting the source removes the value |

Duplicated ownership is a design defect. Do not patch it with an effect that copies one owner into the other.

## Child selection examples

| Scenario | Select | Do not select | Reason |
|---|---|---|---|
| New authenticated settings area using RSC, a client store and a design system | `react-components`, `react-state`, `react-rendering`; add `frontend-forms` for form method | `react-performance` without measurement | Boundaries, ownership and API shape are the real work |
| Feature audit with Suspense, an effect fetch and no tests | `react-hooks`, `react-rendering`, `react-testing`; add `frontend-accessibility` for the interaction | `react-performance` unless a profile exists | The review spans lifecycle, boundaries and evidence |
| Button remains disabled after a request | `react-hooks` if timing/cleanup, `react-state` if the pending flag is owned incorrectly | Whole family | The task resolves to one concern |
| Combobox with keyboard interaction | `react-components` plus `frontend-accessibility` | `react-state`, `react-rendering` | Component contract and accessibility method |
| List re-renders too often | `react-performance` after a profile | `react-hooks` solely to add memoization | Cost must be measured before optimization |
| Hydration mismatch on local time | `react-rendering`; `react-hooks` only if an effect is part of the fix | `react-components` | The boundary and first render are the cause |

## Vertical slice template

Plan one slice that proves the design:

1. Entry and route: who renders the feature, and under which boundary.
2. Data: owner, fetch location, cache policy, loading and error representation.
3. State: URL, server, form, component, context or store; what is derived.
4. Interaction: the primary action, its pending state, failure and retry.
5. Rendering: server/client split, Suspense/error boundaries, hydration concerns.
6. Accessibility: name, role, focus order, keyboard path, announcements.
7. Security: authorization point, DTO shape, untrusted content handling.
8. Tests: one behavior test, one boundary/hydration check where relevant, one accessibility check.
9. Rollback: feature flag, reversible data change or containment plan.

Include empty, loading, error and unauthorized states even when the happy path is the only requested outcome.

## Review checklist

- Versions and rendering model are stated with evidence.
- The ownership map has one owner per value.
- The selected children match the concerns; rejected children are justified.
- Server/client props are serializable and authorization is enforced on the server.
- Every effect has a purpose and symmetric cleanup.
- Loading, empty, error and unauthorized states exist where applicable.
- Accessibility is verified by keyboard and semantics, not only by appearance.
- A measured performance claim has a profile or budget behind it.
- The verification commands and their results are recorded.
- Remaining assumptions and risks have an owner or next check.

## Sources

- React documentation, "Versioning Policy", accessed 2026-12-07.
- React blog, "React 19.3" (2026-09-09), "React 19.2" (2025-10-01), "React Compiler v1.0" (2025-10-07) and "React 19 Upgrade Guide" (2024-04-25), accessed 2026-12-07.
- React documentation, "Learn React" and "React Reference", accessed 2026-12-07.
