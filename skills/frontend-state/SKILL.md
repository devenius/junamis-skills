---
name: frontend-state
description: "Decide where frontend state belongs and keep one source of truth: local component state, shared client state, URL state, server cache and derived values. Use when state is duplicated or drifting, filters and tabs are lost on reload, a global store has become a dumping ground, URL parameters are unsynchronized, persisted state breaks on upgrade, or SSR hydration mismatches. Framework-independent; load a framework skill only for adapter details."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend state

## Purpose and activation

Give every piece of state one owner, one lifetime and one update path. The deliverable is an ownership map covering local, shared, URL, server and derived state, plus the migration that removes duplicate sources without changing observable behavior.

Activate this skill when:

- The same value is stored in more than one place and the copies disagree.
- A filter, tab, sort, page or search term is lost on reload, cannot be shared, or fights the URL.
- A global store holds form drafts, server responses or values only one component reads.
- A value is copied into state and then synchronized with an effect.
- Persisted state breaks after a deploy, leaks between users, or disagrees across tabs.
- Server-rendered markup differs from the first client render because initial state is computed differently.
- You need to choose between local state, a shared store, the URL and a server cache.

## When not to use

- **Fetching, cache keys, cancellation, retries and invalidation.** Use `frontend-data-fetching`; this skill decides ownership, not request policy.
- **Loading, empty, error and optimistic presentation.** Use `frontend-feedback`.
- **Field-level form state and validation.** Use `frontend-forms`; this skill covers drafts that must survive navigation or multiple tabs.
- **Routing structure, route guards and navigation UI.** Use `frontend-navigation` (planned); this skill covers state carried in the URL.
- **Component composition and rendering performance.** Use `frontend-components` for composition and `frontend-performance` (planned) for measured rendering cost.
- **Backend session, authorization or persistence design.** Use `authentication` and `backend` skills; client state is not an authority.
- **Global architecture or framework selection.** Use `frontend` or `frontend-architecture`.
- **Framework-specific store, signal or hydration APIs.** Use the detected `react`, `vue`, `angular`, `svelte` or `solidjs` skill for adapter details.

## Project discovery

1. **Inventory state.** List every value that changes at runtime: owner, readers, writers, lifetime, initial value, persistence and whether it comes from the server.
2. **Map the component tree.** Identify the nearest common owner of each value and where props or context currently carry it.
3. **Inspect the URL contract.** Which parameters are read, written, validated and defaulted? What happens on reload, back, forward and deep link?
4. **Inspect the server boundary.** Which values are server data cached on the client, and which are genuinely client-owned? Note keys, staleness and invalidation.
5. **Inspect persistence.** Storage mechanism, key names, versioning, expiry, identity scoping and cross-tab behavior.
6. **Inspect rendering mode.** Client-only, SSR, streaming or static hydration; record where the first client render can differ from the server.
7. **Inspect the state library.** Version, conventions, middleware, devtools and whether it is used for server data.
8. **Constraints and acceptance criteria.** Shareability, offline, multi-tab, privacy, performance budget and the observable behavior that proves completion.

## Workflow

1. **State the ownership question.** For each value ask: who creates it, who may change it, how long must it live, must it survive reload or navigation, must it be shareable, and is the server authoritative? The answers select the owner.
2. **Keep local state local.** Open/closed, hover, draft input and transient selection belong to the nearest component. Lift only when a second consumer genuinely needs it; do not globalize preemptively.
3. **Use shared client state for cross-cutting client facts.** Session-derived preferences, theme, layout mode, a multi-step draft that spans routes, or a cart that must survive navigation. Keep it small, typed and free of server payloads that the data layer already caches.
4. **Put navigational state in the URL.** Filters, sort, pagination, active tab, search query and selected record belong in the URL when they should survive reload, be shared or be reachable with Back. Use `URLSearchParams` to read and write, preserve unknown parameters, and validate before use.
5. **Treat server data as a cache, not client state.** Let the data layer own fetching, keys, staleness and invalidation. Do not copy a response into a global store and then synchronize it; read from the cache and pass derived values down.
6. **Derive instead of store.** Compute filtered lists, counts, validity and labels from existing state during render or in a selector. Store only inputs. Memoize only after measuring a real cost.
7. **Remove synchronization effects.** If an effect writes state in response to other state, the value is probably derived or the owner is wrong. Compute it, lift it, or move the update to the event that caused it.
8. **Design persistence explicitly.** Choose `localStorage`, `sessionStorage` or IndexedDB by lifetime, size and sensitivity. Version the payload, validate on read, expire it, scope it to the user and handle quota and parse errors.
9. **Handle multiple tabs.** Use the `storage` event or `BroadcastChannel` for shared preferences and session changes. Decide whether last-write-wins is acceptable; otherwise merge or reject stale writes.
10. **Migrate in small steps.** Introduce the canonical owner, make other copies read-only, update consumers, delete the duplicate, then add tests for reload, Back, multi-tab and hydration.
11. **Verify and report.** Record the ownership map, the behavior preserved, the tests run and any state that remains duplicated with a reason.

### Ownership decision table

| State | Default owner | Use when | Do not use when |
|---|---|---|---|
| Open, hover, focus, transient draft | Local component | One component or a small subtree reads it | A route change must preserve it |
| Theme, density, session preferences | Shared client store plus persistence | Many distant components need it and it changes rarely | It is server data or route-specific |
| Filters, sort, page, tab, query | URL | It should be shareable, bookmarkable or survive reload | It contains sensitive data or is purely transient |
| Fetched records and collections | Server cache | The server is authoritative and data can be revalidated | The value is local UI state with no server source |
| Computed list, count, validity | Derived | It can be calculated from existing inputs | Calculation is proven expensive and memoization is needed |
| Multi-step draft across routes | Shared store or storage | The user must not lose work | The draft is small and stays on one screen |
| Selected record for a detail pane | URL or local parent | Deep linking matters or the pane is parent-owned | A global store already owns the collection and can select by ID |

### Decision points

- **Local versus lifted:** lift when two siblings need the same value; otherwise keep it where it is used.
- **Shared store versus URL:** choose URL when the browser's history or a shared link is part of the requirement.
- **URL versus server cache:** the URL identifies *which* data to show; the cache holds the data itself. Do not put payloads in the URL.
- **Derived versus stored:** store inputs, derive outputs. Store an output only when it must survive without its inputs or is measured as expensive.
- **Persist versus refetch:** persist preferences and drafts; refetch authoritative records. Persisting server data creates staleness and privacy risk.
- **SSR initial state:** serialize only what the client needs to match the server's first render; do not hydrate secrets or per-request data into a shared cache.

## Correctness, security and operations

- **Correctness.** One writer per value. Define transitions for complex flows so impossible combinations cannot render. When two sources must coexist during migration, nominate one as canonical and make the other read-only.
- **Security.** URL parameters, storage and `postMessage` are untrusted input: validate and encode before use. Never store access tokens, passwords or full personal records in `localStorage`. Scope persisted data by user and tenant, purge it on sign-out, and avoid putting sensitive identifiers in shareable URLs. Client state never grants authorization.
- **Privacy.** Analytics and error reports must not capture drafts, search terms or personal data without an approved policy. Persisted drafts need retention and deletion behavior.
- **Accessibility.** A URL change that replaces content must manage focus and announce the new context; do not reset focus to the top on every filter keystroke. Use `aria-current` for the active navigation item. Preserve scroll restoration expectations on Back, and do not make state changes depend on hover alone.
- **Performance.** Keep shared state narrow; split contexts or use selectors so a theme change does not rerender the tree. Avoid recreating derived arrays on every render when they feed memoized children. Measure rerenders before adding memoization, and check hydration cost separately from client updates.
- **Operations.** Persisted schemas are deployed artifacts: version them, migrate or discard safely, and keep a rollback path. A change to URL parameter names breaks bookmarks and shared links; support the old name for a deprecation window.
- **Version-dependent advice.** Store, signal, hydration and router APIs differ by framework and major version. Confirm the installed version before naming an API.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Duplicated state | Two copies disagree after an action | Nominate one owner, make the other derived, delete the duplicate |
| Global dumping ground | Store contains form drafts, fetched rows and modal flags | Reclassify by ownership; move each value to local, URL or cache |
| URL and state diverge | Filter shows one value, URL another | Make the URL the input; write through history; test reload |
| Lost state on reload | Filters reset; shared link opens defaults | Move navigational state to the URL |
| Effect synchronization loop | Render triggers effect, effect sets state, render repeats | Derive the value or move the update into the event handler |
| Stale closure | Handler reads an old value | Read from the current source or use the framework's functional update |
| Persisted payload breaks | App crashes after deploy | Version, validate, migrate or discard; never trust stored JSON |
| Cross-tab conflict | Two tabs overwrite each other | Listen for storage events; define merge or rejection |
| Hydration mismatch | Server and client markup differ | Serialize deterministic initial state; defer client-only values |
| Sensitive data in URL | Token or email appears in history and logs | Remove it; use server session or a short-lived opaque reference |
| Over-memoization | More code, no measured gain, stale dependencies | Remove memoization where cost is not demonstrated |
| Shared store rerenders everything | Typing in one field freezes the page | Split state, use selectors, measure with the profiler |

If the ownership of a value cannot be decided without a product decision, record the options and the default, and mark the migration blocked rather than duplicating the value again.

## Verification and completion criteria

- **Ownership map:** every runtime value has one owner, a lifetime, a persistence decision and a named writer.
- **URL round-trip:** set filters, reload, share the URL, use Back and Forward; the visible state and the URL agree. Test an invalid and an unknown parameter.
- **Persistence:** seed an old version, a malformed payload, an expired payload and another user's payload; the app recovers without crashing or leaking.
- **Multi-tab:** change a shared preference and a session-relevant value in two tabs; confirm the chosen policy is observable.
- **Derived state:** assert the derived output for boundary inputs; confirm it is not separately writable.
- **SSR/hydration:** compare server markup with the first client render in the project's rendering mode; record any intentionally client-only region.
- **Performance:** use the framework profiler or a production trace before and after a store change; report measured rerenders or interaction cost, not an invented number.
- **Evidence:** record commands, browser, tabs, storage state and anything not exercised.

Complete when the ownership map has no unresolved duplicates, URL and persistence behavior survive the listed round-trips, no sensitive value is stored or shared inappropriately, and the report names remaining migration work.

## Related first-party skills

Load only what the task needs. Planned skills are marked `(planned)`; when one is unavailable, apply this skill's method and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `frontend-data-fetching` | The value is server data and cache policy is the real question | This skill decides ownership; that skill owns fetch and cache mechanics |
| `frontend-feedback` | Async state needs loading, empty, error or optimistic presentation | This skill supplies the state boundary |
| `frontend-forms` | Field validation and submission are the subject | This skill covers cross-route drafts and persistence |
| `frontend-navigation` (planned) | Routes, guards, links and focus on navigation dominate | This skill covers state carried in the URL |
| `frontend-architecture` | The component and feature boundaries themselves are wrong | This skill works within the boundary |
| `frontend-performance` (planned) | Rerender or hydration cost is measured as a problem | This skill supplies the state shape |
| `frontend-accessibility` | Focus and announcement on URL changes need a broader review | This skill supplies the state behavior |
| `react` (ready); `vue`, `angular`, `svelte`, `solidjs` (planned) | Store, signal, router or hydration APIs are framework-specific | Adapter details only |
| `testing` (planned) | A test strategy or new test level is missing | This skill names the state scenarios |
| `security` | Persistence or URL state crosses a trust boundary | Security owns the control decision |
| `ui-ux-design`, `html-css` | The question is interaction design or semantic markup | Support only |

## External recommendations

None. No external skill is required, and none is bundled. State libraries and routers are project dependencies, not recommendations; select them from the discovered stack and existing conventions. First-party fallback: this skill, its references, and the framework skill only for adapter behavior.

## Sources

- React documentation, Managing State and Sharing State Between Components, accessed 2026-12-07; You Might Not Need an Effect, accessed 2026-12-07.
- MDN, `History.pushState()`, last modified 2025-06-23; `URLSearchParams`, last modified 2026-10-26 — accessed 2026-12-07.
- MDN, `Window.localStorage`, last modified 2026-10-12; `storage` event, last modified 2026-10-26; `BroadcastChannel`, last modified 2024-06-03 — accessed 2026-12-07.
- TanStack Query v5 documentation, Does This Replace Client State?, accessed 2026-12-07. The installed major version must be confirmed.
- W3C, WCAG 2.2, Recommendation dated 12 December 2024: SC 3.2.2 On Input, 2.4.3 Focus Order, 4.1.3 Status Messages — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Ownership map](references/ownership-map.md) | Classifying state, choosing local versus shared versus server, deriving values or modelling a complex flow |
| [URL and persistence](references/url-and-persistence.md) | Implementing URL state, storage, versioning, expiry, cross-tab sync or SSR-safe initialization |
| [Failure modes](references/failure-modes.md) | Diagnosing duplicated state, effect loops, lost filters, storage crashes, hydration mismatches or cross-tab conflicts |
