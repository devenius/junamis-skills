# Feedback state model

## When to load this reference

Use when defining or reviewing the states of an asynchronous region: first load versus refresh, empty versus error, optimistic mutations, offline cache and queued writes.

## One region, one state

Model each independently loading region as a discriminated union. Flags such as `isLoading`, `isError` and `isEmpty` allow contradictory combinations and force every consumer to guess precedence.

```ts
type AsyncState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; data: T; stale?: boolean; updatedAt?: number }
  | { status: "empty"; reason: "first-use" | "no-match" | "no-access" }
  | { status: "refreshing"; data: T; updatedAt?: number }
  | { status: "error"; kind: "network" | "timeout" | "permission" | "server" | "validation"; retryable: boolean; message: string; correlationId?: string }
  | { status: "offline"; data?: T; updatedAt?: number; queued: number }
  | { status: "pending"; data: T; previous: T; operationId: string }
  | { status: "mutation-error"; data: T; message: string; rollback: T };
```

Keep idiomatic variants for the project's language. The invariant matters more than the exact type: every state carries the data needed to render it, and transitions are explicit.

## Allowed transitions

| From | Event | To | Rule |
|---|---|---|---|
| idle | load | loading | First load only; clear old errors |
| loading | success with items | ready | Record freshness |
| loading | success with zero items | empty | Empty is success, not failure |
| loading | failure | error | Preserve retryability and correlation ID |
| ready/empty | refresh | refreshing | Keep current data; do not blank the region |
| refreshing | success | ready/empty | Replace only if the response is for the current request |
| refreshing | failure | ready with stale warning | Do not discard good data |
| ready | mutation | pending | Capture the previous value for rollback |
| pending | success | ready | Replace with the server-authoritative value |
| pending | failure | mutation-error | Roll back and explain; preserve user input |
| any | connectivity lost | offline | Show cache and queued count; do not claim success |
| offline | reconnect | refreshing | Replay queue, then refresh |

Transitions caused by a stale response must be rejected. Use the signal or request sequence supplied by the data layer; do not compare timestamps guessed on the client.

## First load versus refresh

- **First load** has no usable content. A skeleton or progress indicator is appropriate if the region would otherwise be blank.
- **Refresh** has usable content. Keep it visible, mark it subtly, and block only actions that depend on the new value.
- **Refetch after mutation** should show the optimistic or server-confirmed value immediately; a full skeleton would erase the user's context.
- **Slow first load** should expose a way to cancel or leave when the operation is long-running.

The question is not "is it loading?" but "is the content on screen still trustworthy for the action the user is about to take?"

## Empty-state classification

| Cause | Signal | Copy and action |
|---|---|---|
| First use | No records exist for this account | Explain the benefit and offer the primary create action |
| No match | Filters or search exclude everything | Keep filters visible; offer clear-filters and a broader search |
| No access | Authorization denies the listing | Explain the permission boundary; do not offer retry |
| Not found | The requested resource no longer exists | Offer navigation back to a valid parent |
| Partial | Some sections have data | Show available sections; do not replace the page with one empty message |

An empty state is data, not an exception. It should not be logged as an error or trigger retry loops.

## Error taxonomy

Classify before choosing presentation:

- **Network / timeout:** retryable; keep data; offer retry with backoff.
- **Rate limited:** retryable after `Retry-After`; do not hammer the endpoint.
- **Authentication expired:** refresh once through the auth flow, then return the user to the same view.
- **Permission:** not retryable; explain the boundary and who can grant access.
- **Validation:** attach field-level messages where possible; preserve every value.
- **Server:** retryable only when the operation is safe; show a correlation ID and a fallback path.
- **Aborted:** not an error; do not announce it or show a retry action.

The backend contract decides these classes. If the API collapses all failures into one status, report that as a contract gap rather than guessing from prose.

## Optimistic mutations

An optimistic update is a prediction with a visible debt:

1. Capture the previous value.
2. Apply the predicted value and mark it pending.
3. Send an idempotency key and a pending guard.
4. On success, replace the prediction with the server response.
5. On failure, restore the previous value and explain what happened.
6. Reconcile related regions through the data layer's invalidation, not ad hoc edits.

Use optimistic updates for reversible, low-cost actions (favorite, reorder, draft save). Use pessimistic confirmation for deletion, payment, permission changes and anything the user cannot undo. A pending marker must remain visible long enough to be perceived; do not rely on a spinner that disappears before the request settles.

## Offline and queued writes

- `navigator.onLine` reports an interface hint, not reachability. Confirm with request outcomes and treat `false` as stronger evidence than `true`.
- Reads: serve the last cached value with a timestamp and a visible "last updated" label. Do not present it as current.
- Writes: queue only operations with a defined replay and conflict policy. Show queued, replaying and failed counts.
- Conflicts: choose last-write-wins, server-wins, or manual merge per data class, and write the choice down. Silent overwrite of another device's edit is a correctness defect.
- Storage: scope by user, expire, and purge on sign-out. Do not queue secrets or full personal records without an approved storage design.

## Test shapes

- Load → empty → create → ready, with the empty state never shown as an error.
- Load → ready → refresh failure → ready with stale warning.
- Slow request A then fast request B: B must win, A must not overwrite it.
- Mutation failure after optimistic apply: rollback, message, preserved input.
- Offline queue → reconnect → replay success, duplicate suppression, conflict path.
- Abort on navigation: no error state, no announcement, no state update after unmount.

## Sources

- MDN, Using the Fetch API (2025-08-20) and AbortController (2025-09-17), accessed 2026-12-07.
- MDN, `Navigator.onLine` (2026-11-13), accessed 2026-12-07.
- web.dev, Offline data (Learn PWA), accessed 2026-12-07.
- React documentation, `useOptimistic`, accessed 2026-12-07; API availability is version-dependent.
