---
name: frontend-feedback
description: "Design and implement the user-visible states of asynchronous UI: initial loading, background refresh, empty results, errors, offline behavior and optimistic mutations. Use when a data-driven view lacks a state model, shows permanent spinners or layout-shifting skeletons, hides failures in toasts, or needs accessible status announcements and a tested recovery path. Framework-independent; load a framework skill only for adapter details."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend feedback

## Purpose and activation

Make every asynchronous region of the interface legible: the user can tell whether data is loading, refreshing, empty, unavailable, cached, saved optimistically, or failed, and can recover without losing work. The deliverable is an explicit state model per region, accessible presentation for each state, and evidence from forced-failure tests.

Activate this skill when:

- A data-driven view has no loading, empty, error, offline or optimistic state, or the states are inconsistent across screens.
- Spinners or skeletons flash, shift layout, block content that is already usable, or never resolve.
- An error is shown only as a transient toast, or exposes a raw exception.
- A mutation updates the screen before the server confirms it, and the failure path is undefined.
- The product must work on unreliable networks or report cached and queued data honestly.
- You are reviewing an existing async UI for state completeness, accessibility and recovery.

## When not to use

- **Fetch policy, cache keys, cancellation, retry and invalidation.** Use `frontend-data-fetching`. This skill consumes the request lifecycle; it does not design it.
- **Form field errors, validation timing and submission semantics.** Use `frontend-forms`. This skill covers the mutation's pending and failure presentation.
- **Where state lives across routes, stores and the URL.** Use `frontend-state`.
- **Component visual design, spacing and motion language.** Use `frontend-components` and `frontend-layout`, or `ui-ux-design`.
- **A full accessibility audit or remediation programme.** Use `frontend-accessibility`; this skill owns only the status and focus behavior of async regions.
- **Backend error taxonomy, status codes or retry semantics.** Use `backend-http-api` or `backend-resilience`; agree the contract before inventing client states.
- **Framework-specific suspense, transition or server-component behavior.** Use the detected `react`, `vue`, `angular`, `svelte` or `solidjs` skill for adaptation.

## Project discovery

Establish these before changing presentation. Record the answer, not an assumption.

1. **Async regions.** List every region that fetches or mutates: page shell, list, detail, search, counters, uploads, background sync. Note its trigger, owner and lifetime.
2. **Current states.** For each region, write the states the code can actually produce today. Look for independent booleans (`isLoading`, `isError`, `isEmpty`) that can contradict each other.
3. **Data contract.** What does the server return for no results, no permission, not found, validation failure, rate limiting and server failure? Which responses are retryable? Is there a correlation ID?
4. **Latency and caching.** Use measured p50/p95 if available. If not, use the product's stated budget; never invent a latency number. Note whether the client cache can serve stale data and for how long.
5. **Mutation semantics.** Which actions are idempotent, reversible, financially material or destructive? Is there an idempotency key? What is the conflict policy?
6. **Offline expectations.** Read-only cache, queued writes, or hard failure? What may be stored on the device, for how long, and who can read it?
7. **Accessibility conventions.** Existing live regions, focus management, reduced-motion handling, and the assistive technologies the team tests.
8. **Test harness.** Unit, integration and end-to-end tools; ability to delay, abort, fail or replay a request; whether offline can be simulated.
9. **Acceptance criteria.** The observable states and recovery behavior that prove completion, and who confirms them.

## Workflow

1. **Model the region as one state machine.** Prefer a discriminated union over flags: `idle`, `loading` (first load), `ready` with `data` or `empty`, `refreshing` with previous data, `error` with kind and retryability, `offline` with cached data and timestamps, `pending` mutation, `mutation-error` with rollback information. Make impossible combinations unrepresentable.
2. **Separate first load from refresh.** A refresh must not replace usable content with a skeleton. Keep previous data visible, mark it as refreshing, and disable only the controls that would conflict.
3. **Choose the smallest honest indicator.** Use a skeleton when the final structure is known and stable; a progress indicator when it is not; a static shell when the response normally arrives within the first paint. Delay a flashing indicator only with a measured or product-approved threshold.
4. **Reserve the final geometry.** Skeleton blocks must match the real text, image and control sizes. Set `min-height`, `aspect-ratio` or explicit dimensions so the swap does not move content. Avoid animating large surfaces; honor `prefers-reduced-motion`.
5. **Announce state without stealing focus.** Put `aria-busy="true"` on the updating region. Use one polite status node for progress and completion, and reserve assertive announcements for errors that need immediate action. Keep focus on the control the user used; move focus only to an error summary or newly revealed dialog.
6. **Make empty states specific.** Distinguish first use, no matching results, no permission and not found. Keep active filters visible, explain why the region is empty, and offer one relevant next action. Never render an error as an empty state.
7. **Make errors recoverable and safe.** Show what failed, what was preserved, and what the user can do. Offer retry only for retryable failures. Keep a correlation ID; never render stack traces, SQL, tokens, internal hostnames or personal data. If a refresh fails, keep stale data with a visible stale warning rather than blanking the page.
8. **Implement optimistic updates explicitly.** Apply the predicted change, mark it pending, reconcile with the server response, and roll back with an explanation on failure. Use an idempotency key and a pending guard for repeat submissions. Do not optimistically confirm irreversible, financial or permission-changing actions unless the product owner has accepted the risk.
9. **Handle offline as a degraded mode, not a boolean.** Treat `navigator.onLine` and online/offline events as hints; confirm with request outcomes. Show cached content with its age, queue writes with a visible queued state, retry on reconnect, and define conflict resolution before shipping.
10. **Verify every transition.** Force loading, empty, error, slow refresh, abort, offline, queued mutation and failed mutation. Check announcements, focus, layout stability and duplicate-submit behavior.
11. **Report.** State the regions changed, the transitions covered, the evidence, the states not exercised, and any contract still missing.

### Presentation decision points

| Situation | Safe default | Alternative | Decide by |
|---|---|---|---|
| Structure known, first load | Geometry-matched skeleton | Static placeholder shell | Whether the response usually arrives before the first meaningful paint |
| Structure unknown | Progress indicator with text | Progressive reveal | Whether partial content is useful and safe to show |
| Background refresh | Keep data, show subtle refreshing state | Full skeleton | Whether stale data could mislead an irreversible action |
| Transient failure | Inline error with retry | Toast plus persistent inline state | Whether the user must act on it |
| Reversible mutation | Optimistic with pending marker | Pessimistic with pending button | Cost of a wrong prediction and ease of rollback |
| Irreversible mutation | Pessimistic, explicit confirmation | Never optimistic | Financial, destructive or permission impact |
| Offline write | Queue with visible pending state | Block with explanation | Whether the action can be safely replayed and reconciled |

## Correctness, security and operations

- **Correctness.** One source of truth per region. A success response must not overwrite a newer request; rely on cancellation or a request sequence from the data layer. A failed refresh must not erase the last good data.
- **Security.** Error copy is an output sink: escape it and keep internals out. Do not place tokens, personal data or full payloads in URLs, toasts, analytics or client logs. Scope offline caches to the authenticated user, expire them, and clear them on sign-out. Never treat a client-side optimistic state as authorization.
- **Accessibility.** Status messages must be programmatically determinable and not depend on color alone. Avoid repeated live-region announcements during polling. Keep touch targets usable while pending, and do not disable an entire form merely to show progress.
- **Performance.** Loading UI is part of the performance budget: reserve space to protect CLS, avoid heavy animation that competes with INP, abort work for hidden tabs, and do not poll faster than the product needs. Measure with the project's tools rather than quoting a target from memory.
- **Version-dependent advice.** `navigator.onLine` is only a hint; live-region behavior varies with assistive technology; framework primitives such as React's `useOptimistic` require the installed major version to support them. Confirm the version before naming an API.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Flag soup | Loading and error both true; empty flashes before data | Replace flags with a discriminated state and a transition test |
| Permanent spinner | Promise rejection has no terminal state | Add `try/catch/finally`, a timeout and a test that rejects |
| Skeleton flash and shift | Content jumps when data arrives | Match geometry, or render a static shell until content is ready |
| Empty treated as error | "No results" shows a retry button and alarm copy | Classify empty as a successful response with zero items |
| Toast-only failure | Error disappears before it can be read | Add a persistent inline state and keep the toast optional |
| Optimistic lie | UI says saved, server rejected | Mark pending, reconcile, roll back and explain |
| Retry storm | Repeated automatic retries amplify an outage | Move policy to the data layer; cap, back off and honor `Retry-After` |
| Offline false positive | `onLine` is true but requests fail | Use request outcome as truth; show a degraded state |
| Live-region spam | Screen reader repeats status on every poll | Announce transitions, not ticks; keep one status node |
| Lost focus | Rerender removes the focused control | Keep stable keys and DOM; restore focus deliberately |
| Duplicate mutation | Double click creates two records | Pending guard plus server idempotency key |
| Sensitive cache | Signed-out user sees another user's cached data | Scope, expire and purge caches on identity change |

If the data contract, test harness or offline policy is missing, report the work as blocked for that state rather than guessing. State exactly which transitions were exercised and which were not.

## Verification and completion criteria

Force each state rather than waiting for it:

- **State matrix:** for every async region, tests cover first load, success, empty, refresh, retryable error, terminal error, offline with cache, queued mutation and rejected optimistic mutation.
- **Deterministic delays:** use the project's mocking or route interception. For Playwright, `page.route()` can delay, fulfil or abort a request, and `context.setOffline(true)` simulates loss of connectivity. Record the exact command, for example `npx playwright test tests/feedback.spec.ts`.
- **Accessibility:** assert the accessible role and name of status and error nodes, that `aria-busy` clears, that focus remains or moves as specified, and that the state is conveyed without color. Run the project's automated accessibility check if one exists, and inspect the live region manually with a screen reader where available.
- **Layout stability:** compare element positions before and after the swap at narrow and wide viewports; use the project's CLS measurement or a layout snapshot. Do not claim a CLS score that was not measured.
- **Recovery:** fail the mutation after an optimistic update and confirm rollback, message and preserved input. Reconnect after an offline queue and confirm replay or an explicit conflict path.
- **Evidence:** record commands, results, viewport, simulated conditions and anything not run.

Complete when the state model is explicit, every state has an accessible presentation, all forced transitions pass, no failure path loses user work or leaks internals, and the report lists unverified states and remaining contract gaps.

## Related first-party skills

Load only what the task needs. Planned skills are marked `(planned)`; when one is unavailable, apply this skill's method and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `frontend-data-fetching` | Cache, cancellation, retry, race or invalidation policy is the cause | This skill owns presentation and recovery, not fetch policy |
| `frontend-state` | State is duplicated, globalized or must survive navigation | This skill owns async presentation, not ownership decisions |
| `frontend-forms` | The pending state belongs to a form submission | Validation and field errors stay there |
| `frontend-accessibility` | A broader audit or assistive-technology test programme is needed | This skill supplies the async status behavior |
| `frontend-performance` (planned) | CLS, INP or a measured loading budget is in scope | This skill supplies the state-level technique |
| `frontend-components`, `frontend-layout` | Skeleton and empty-state visuals need design-system work | Presentation only; state logic stays here |
| `react` (ready); `vue`, `angular`, `svelte`, `solidjs` (planned) | Framework suspense, transition or reactivity semantics change the implementation | Adapter details only |
| `testing` (planned) | A test strategy or new test level is missing | This skill names the scenarios |
| `security` | Error output, offline storage or caching crosses a trust boundary | Add security review for sensitive data |
| `performance`, `ui-ux-design`, `html-css` | A measured budget, interaction design or semantic markup question dominates | Support only; do not restate their guidance |

## External recommendations

None. No external skill is required, and none is bundled. Status, offline and optimistic patterns are framework- and product-specific; an external skill's defaults would need review against the installed stack. First-party fallback: this skill, its references, and the framework skill only when adapter behavior matters.

## Sources

- MDN, Using the Fetch API, last modified 2025-08-20; AbortController, 2025-09-17 — accessed 2026-12-07.
- MDN, `aria-live`, last modified 2025-09-23; `aria-busy`, 2025-06-23 — accessed 2026-12-07.
- MDN, `Navigator.onLine`, last modified 2026-11-13 — accessed 2026-12-07.
- W3C, Web Content Accessibility Guidelines (WCAG) 2.2, Recommendation dated 12 December 2024, especially SC 4.1.3 Status Messages, 2.2.2 Pause Stop Hide, 2.3.3 Animation from Interactions and 1.4.13 Content on Hover or Focus — accessed 2026-12-07.
- web.dev, Cumulative Layout Shift (CLS), updated 2023-04-12; Optimize Interaction to Next Paint, updated 2025-09-02 — accessed 2026-12-07.
- web.dev, Offline data (Learn PWA), accessed 2026-12-07.
- React documentation, `useOptimistic`, accessed 2026-12-07. The API is version-dependent; confirm the installed major version before using it.

## Reference map

| File | Load when |
|---|---|
| [State model](references/state-model.md) | Defining transitions, separating first load from refresh, classifying empty and error, or implementing optimistic and offline reconciliation |
| [Accessibility and layout](references/accessibility-and-layout.md) | Wiring live regions and busy state, managing focus, honoring reduced motion, or preventing skeleton-induced layout shift |
| [Failure modes](references/failure-modes.md) | Diagnosing a stuck spinner, flicker, stale overwrite, retry storm, lost focus or sensitive offline cache |
