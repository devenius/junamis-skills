---
name: state-management
description: "Choose and implement a state-management architecture: classify server, URL, form, local and global state; pick the smallest owner and library; and define SSR/hydration, persistence, devtools, testing and migration boundaries. Use when a project has several state libraries, a store has become an implicit architecture, or ownership and library choice must be settled before implementation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: state-management
  category: web-frontend
  kind: domain
---

# State management

## Purpose and activation

Decide the **portfolio** of state owners for an application, then implement only the owners the product needs. The deliverable is a short architecture record: each state class, its owner, the library that implements it (or none), the boundary between owners, and the SSR, persistence, devtools and migration rules that follow.

Activate when:

- several libraries already exist (for example a store, a query cache and a form library) and nobody can say which value belongs where;
- a global store holds fetched data, form drafts, modal flags and URL-like filters, and the team wants a defensible split;
- a new feature needs a state decision that will outlive the ticket: server cache, URL state, shared client store or local state;
- server rendering, persisted state or hydration is being added and initial state must cross the server/client boundary;
- a library migration or consolidation is proposed and the compatibility and rollback path must be defined.

If the question is only "where should this value live in React", load `react-state`. If it is framework-neutral ownership, load `frontend-state`. This skill owns architecture, library selection and cross-cutting state policy.

## When not to use

- **Ownership method and duplication repair.** Use `frontend-state` for the framework-neutral ownership map and `react-state` for React local/lifted/context/reducer decisions.
- **Library mechanics.** Use the selected child: `state-management-zustand`, `state-management-redux-toolkit`, `state-management-tanstack-query` or `state-management-alternative-stores`.
- **Fetching policy, retries, cancellation and cache keys.** Use `state-management-tanstack-query` or the detected data layer; this skill decides that server data has a cache owner, not how the cache works.
- **Form UX, validation and submission.** Use `frontend-forms`; this skill decides only whether a draft is local, shared or persisted.
- **Rendering, Suspense and framework hydration bugs.** Use `react-rendering` or `nextjs-frontend`; this skill defines what may cross the boundary.
- **Authorization or session mechanics.** Use `authentication*`; client state is never an authorization source.
- **A single component's open/closed state.** Keep it local; do not convene an architecture decision.

## Project discovery

Record evidence before recommending anything. Write "not found" rather than assuming a default.

| Area | Evidence to collect |
|---|---|
| Runtime versions | Framework and major; state libraries and majors from the lockfile; TypeScript strictness; package manager and test commands. |
| State inventory | Values that change at runtime, current owner, readers, writers, lifetime, server origin and persistence. |
| Existing libraries | Store, query cache, form library, router, URL helper, validation schema and any custom event bus. Note overlap. |
| Rendering mode | CSR, SSR, streaming, static or RSC; where initial state is serialized; which modules hold mutable state. |
| URL contract | Parameters read/written, defaults, validation, push versus replace, bookmark and Back behavior. |
| Server boundary | Resources, cache keys, mutations, invalidation owner, optimistic flows and authority. |
| Persistence | Storage engine, key names, payload versions, expiry, identity scoping, cross-tab behavior and purge paths. |
| Devtools and tests | Redux DevTools, framework devtools, store reset hooks, test harness and existing state-transition tests. |
| Constraints | Offline, multi-tab, shareability, privacy, bundle budget, browser matrix and the observable behavior that proves success. |

Inspect at least one real feature end to end. A store's file structure is not evidence of its actual ownership.

## Workflow

1. **Restate the product behavior.** Name the transitions the user must see, not the libraries. "Keep filters shareable while editing a record" is a state problem; "add Zustand" is a solution in search of one.
2. **Apply the ownership test.** For each value ask who creates it, who may change it, how long it lives, whether it must survive reload or navigation, whether it is shareable and whether the server is authoritative. Use `frontend-state` and `react-state` for the method; do not re-derive it here.
3. **Fill the portfolio table.** Assign each value to exactly one class and owner. A value in two classes is a defect to remove before adding a library.
4. **Choose the smallest library set.** Start with zero new dependencies. Add a library only when a named constraint — cross-root sharing, persistence, non-React producers, cache invalidation, time travel, fine-grained derivation — cannot be met by the current stack.
5. **Draw boundaries.** State which module owns each store or cache, which layer may write it, and how consumers read it. Keep server payloads out of client stores unless a projection is explicitly owned.
6. **Define SSR and hydration.** Decide what is serialized, where the store is created, what the first client render may read, and which values wait until after mount.
7. **Define persistence.** Choose the engine by lifetime and sensitivity, version the payload, validate on read, scope it to user/tenant and define expiry, purge and cross-tab policy.
8. **Define devtools and observability.** Name stores and actions, enable devtools only where policy allows, and exclude secrets, tokens and personal data from logs and snapshots.
9. **Plan the migration.** Add the new owner beside the old one, adapt consumers through a stable hook or selector, then delete the old path. Keep a rollback path for persisted schemas and URL parameter names.
10. **Verify and report.** Exercise reload, Back/Forward, SSR/hydration, persistence failure and the main mutation path. Record commands, evidence, unverified areas and remaining risk.

### State portfolio

| Class | Default owner | Family decision | Boundary |
|---|---|---|---|
| Server data | Query cache, loader or framework action | Which cache library, key policy and invalidation owner; never a second copy by default | `state-management-tanstack-query`, `state-management-redux-toolkit` |
| URL and navigation | Router search params | Which parameters are public contract and how unknown values are handled | `frontend-state`, router skill |
| Form state | Form component or form library | Whether a draft is local, shared across routes or persisted | `frontend-forms`, `react-state` |
| Local UI | Nearest component | Nothing to standardize; do not globalize | `react-state`, framework skill |
| Shared client | Context, Zustand, Redux, Jotai, MobX, Valtio or signals | One library per concern; smallest store that satisfies sharing, lifetime and update rate | Selected child |
| Derived value | Render, selector or computed | Compute, do not store; memoize only after measurement | `react-state`, `react-performance` |
| Session and tenant | Server-provided read-only view | Scope, purge and never authorize from it | `authentication`, `security` |

### Library selection

| Need | Smallest reasonable fit | Do not choose it when |
|---|---|---|
| One component or a small subtree | Framework local state | Any other component must read it |
| Shareable filters, tabs, paging | URL / router search params | The value is sensitive or a large payload |
| Authoritative records | TanStack Query, framework loader or RTK Query | The value is client-only UI state |
| Small cross-cutting client store | Zustand | You need normalized entities, middleware-heavy events or time travel |
| Large event-driven domain, DevTools, RTK Query | Redux Toolkit | A 30-line store would do |
| Fine-grained atomic derivations | Jotai | The team needs one inspectable store object |
| Class/domain model with computed values | MobX | The team will not follow action/observer discipline |
| Mutable proxy ergonomics | Valtio | Deep replacements or non-proxyable values dominate |
| Framework-native reactivity | Signals (Solid, Vue, Angular, Svelte, Preact) | You are adding a second reactive system to React |
| A value used once | Props or local state | A store is proposed "for the future" |

One library may serve several classes only when it genuinely owns them. Do not install a second library for a concern the existing one already covers.

### SSR and hydration contract

- Create request-scoped stores per request; a module-level mutable store is shared by every user.
- Serialize only data the client needs to match the server's first render. Functions, class instances and secrets do not belong in the payload.
- Make the first client render deterministic: same initial values, no `Date.now()`, `Math.random()`, `localStorage` or `matchMedia` during render.
- Read browser-only values after mount, or gate the dependent region behind a client-only boundary. Accept and document any intentional flicker.
- Test two concurrent requests with different users; cross-request leakage is a security defect, not a rendering bug.
- Escape serialized state when embedding it in HTML so it cannot close the script element.

### Persistence and migration rules

- Persist preferences and recoverable drafts; refetch authoritative records. Persisting server data creates staleness and privacy risk.
- Version every payload. On read, validate the shape; on mismatch, migrate or discard — never cast blindly.
- Scope keys by user and tenant, and purge on sign-out or account change. Do not persist tokens, payment data or full personal records.
- Define last-write-wins, merge or reject for multiple tabs, and make the choice observable in a test.
- Treat URL parameter names and storage keys as deployed contracts; support the old name for a deprecation window.

### Devtools and operability

Name stores and actions so a trace is readable. Enable devtools in development only unless the project has an approved production-debug policy. Redact credentials and personal data before they enter an action log or snapshot. Record which devtools integration exists; do not claim time travel or inspection that the installed version does not provide.

## Correctness, security and performance

- **Correctness.** One writer per value. If two owners must coexist during migration, nominate the canonical one and make the other read-only. Define legal transitions for complex flows so impossible combinations cannot render.
- **Security.** URL, storage and `postMessage` are untrusted input: validate and encode. Client state never grants authorization. Scope persisted state and server snapshots to the request and user.
- **Privacy.** Analytics, error reports and devtools must not capture drafts, search terms or personal data without an approved policy. Persisted drafts need retention and deletion behavior.
- **Performance.** Measure before adding memoization or splitting stores. Keep shared state narrow, return stable selector results, and treat hydration cost separately from client update cost.
- **Accessibility.** State changes that replace content must preserve focus and announce the new context. Do not make essential state depend on hover. Preserve scroll restoration on Back.
- **Operations.** A store schema, storage key or URL parameter is a deployable artifact. Version it, migrate it and keep a rollback path.

Version-dependent advice: store APIs, middleware, hydration hooks and compiler behavior vary by major. Confirm the installed versions before naming an API.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Store as dumping ground | Fetched rows, drafts and modal flags in one store | Reclassify with the portfolio table; move server data to the cache and UI state local |
| Two libraries, one concern | Two caches disagree after a mutation | Choose one owner, make the other read-only, migrate consumers, delete it |
| Server data copied into a store | Stale rows survive invalidation | Read from the cache; keep only a UI projection if it has an owner |
| Shared store rerenders everything | Typing in one field stalls the page | Narrow subscriptions, split state, measure with the profiler |
| Hydration mismatch | Server and first client markup differ | Serialize the same initial state; defer browser-only values |
| Per-request leakage | One user sees another user's data | Create stores per request; remove module-level mutable caches |
| Persisted payload breaks | App crashes after deploy | Version, validate, migrate or discard; never trust stored JSON |
| Devtools leaks data | Tokens or personal data appear in action logs | Redact or deny-list actions; disable in production |
| Big-bang library swap | Behavior changes across the app | Introduce an adapter, migrate one slice, keep rollback |
| No global store needed | Architecture work for one screen | Use local state, derivation, URL or context; record why no store was added |

If the decision needs a product or security ruling, record the options and the default, and mark the migration blocked rather than creating a second owner.

## Verification and completion criteria

- **Portfolio record:** every runtime value has one class, one owner, a lifetime and a persistence decision.
- **Boundary check:** no server payload is duplicated in a client store without a named projection owner; no value has two writers.
- **URL round-trip:** set state, reload, share, Back and Forward; visible state and URL agree; invalid and unknown values fail safely.
- **Persistence:** seed an old version, a malformed payload, an expired payload and another user's payload; the app recovers without leaking.
- **SSR/hydration:** compare server markup with the first client render; test two concurrent users where SSR is used.
- **Mutation path:** success, server rejection and rollback for any optimistic update.
- **Accessibility:** status changes announced and focus preserved where content is replaced.
- **Evidence:** record the exact commands, browser, storage state and what was not exercised. Never claim a check ran when it did not.

Complete when the portfolio has no unresolved duplicate, the chosen library set is the smallest that meets the constraints, SSR/persistence/migration rules are written down, and the report names remaining risk.

## Related first-party skills

Load only what the task needs. The whole family is not a transitive dependency.

| Skill | Load when | Boundary |
|---|---|---|
| `frontend-state` | Classifying state, URL policy or persistence theory | Framework-neutral ownership method |
| `react-state` | React local, lifted, context, reducer or external-store adapter | React mechanics, not library selection |
| `state-management-zustand` | A small shared client store, selectors, persist or transient updates | Zustand implementation |
| `state-management-redux-toolkit` | Normalized domain state, event-heavy flows, RTK Query or DevTools | Redux Toolkit implementation |
| `state-management-tanstack-query` | Server cache, keys, mutations, invalidation or SSR of query data | Query cache implementation |
| `state-management-alternative-stores` | Jotai, MobX, Valtio, signals or Pinia is installed or genuinely fits | Alternative-store implementation |
| `frontend-data-fetching` | Fetch mechanics, cancellation or request policy dominate | Transport and request policy |
| `react-rendering`, `nextjs-frontend` | Suspense, streaming or framework hydration is the defect | Rendering and framework adaptation |
| `frontend-forms` | Field UX, validation or submission behavior is central | Form implementation |
| `frontend-accessibility` | Focus, announcement or keyboard behavior needs review | Accessibility verification |
| `performance` | A measured budget or regression crosses state boundaries | Measurement method |
| `testing` (planned) | A test strategy or level is missing | Test pyramid and tooling |
| `security`, `security-web-security` | Storage, URL or client-state trust boundaries are at stake | Security controls |

## External recommendations

None. No external skill is required, and none is bundled. State libraries, routers and devtools are project dependencies, not recommendations; select them from the discovered stack. First-party fallback: this skill, its references, and the chosen child or framework skill.

## Sources

- Zustand documentation, *Introduction*, *SSR and hydration*, *persist*, *useShallow* and *Migrating to v5* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/
- TanStack Query v5 documentation, *Overview*, *Does This Replace Client State?* and *SSR* (installed major must be confirmed), accessed 2026-12-07: https://tanstack.com/query/latest/docs
- Redux Toolkit documentation, *Why Redux Toolkit?* and *RTK Query* (installed major must be confirmed), accessed 2026-12-07: https://redux-toolkit.js.org/
- React documentation, *Managing State*, *Sharing State Between Components* and `useSyncExternalStore` (React 19.3), accessed 2026-12-07: https://react.dev/learn/managing-state
- Jotai documentation, *atom*, *Store* and *Storage* (Jotai 3.1.0), accessed 2026-12-07: https://jotai.org/docs
- MobX documentation, *Observable state*, *Actions* and *React integration* (MobX 7.1.8), accessed 2026-12-07: https://mobx.js.org/
- Valtio documentation, *proxy*, *useSnapshot* and *How to persist states* (Valtio 2.3.2), accessed 2026-12-07: https://valtio.dev/docs
- MDN, `Window.localStorage`, `History.pushState()` and `storage` event, accessed 2026-12-07: https://developer.mozilla.org/
- W3C, *WCAG 2.2*, Recommendation 12 December 2024: SC 3.2.2, 2.4.3 and 4.1.3, accessed 2026-12-07.

Version anchors are documentation facts, not claims about a project. Confirm the installed framework and library majors before applying an API.

## Reference map

| File | Load when |
|---|---|
| [Selection and ownership](references/selection-and-ownership.md) | Building the portfolio, choosing a library or deciding that no store is needed |
| [Server state and SSR](references/server-state-and-ssr.md) | Separating cache from client state, planning hydration or serializing initial state |
| [Persistence and migration](references/persistence-and-migration.md) | Choosing a storage engine, versioning payloads or migrating stores and URL contracts |
| [Failure modes](references/failure-modes.md) | Diagnosing duplication, hydration mismatches, leakage, rerender storms or a failed migration |
