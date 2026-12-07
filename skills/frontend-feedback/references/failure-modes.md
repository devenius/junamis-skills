# Feedback failure modes

## When to load this reference

Use when an async region is stuck, flickers, overwrites newer data, announces too much, loses focus, or exposes cached data to the wrong user.

## Diagnose in this order

1. Reproduce with the network panel throttled and with the API forced to fail.
2. Record the state sequence, not just the final screen. Add temporary logging of the region's status transitions.
3. Check whether the last response or the last error is applied after a newer request.
4. Check the accessibility tree for busy state, live-region text and focus.
5. Check whether the cache or service worker is serving a response from a different identity or deploy.

## Symptom table

| Symptom | Likely cause | Fix | Regression test |
|---|---|---|---|
| Spinner never stops | Rejection path does not set a terminal state; `finally` missing; request never settles | Add timeout, catch, terminal state; surface abort separately | Reject the request and assert an error state within the timeout |
| Skeleton flashes for fast responses | Indicator shown immediately | Delay display using a measured threshold, or render a static shell | Return a fast response and assert no skeleton frame |
| Content jumps on load | Skeleton geometry differs; banner inserted late | Reserve height/aspect ratio; keep banner slot | Compare bounding boxes across the swap |
| Empty looks like failure | Zero items routed to the error branch | Classify zero items as success | Return an empty collection and assert the empty copy |
| Error disappears | Transient toast is the only surface | Persistent inline error with retry | Advance timers past the toast and assert the message remains |
| New data overwritten by old | No abort or sequence check | Abort previous request or ignore stale responses | Delay A, resolve B first, then resolve A |
| Duplicate records | Double submit; no idempotency | Pending guard plus idempotency key | Double click and assert one mutation |
| Optimistic value stays after failure | No rollback path | Capture previous, restore, explain | Reject mutation and assert previous value |
| Retry storm | Automatic retries with no cap | Cap attempts, add jitter, honor `Retry-After` | Fail repeatedly and assert a bounded request count |
| Offline shown while online | Trusting `navigator.onLine` only | Use request outcomes; treat online as a hint | Simulate request failure with `onLine` true |
| Screen reader repeats status | Live region rewritten every render | Write only on transition; one node per region | Assert the node text is stable during polling |
| Focus lost after refresh | Spinner replaces the focused control | Keep the control mounted; disable it instead | Focus the button, refresh, assert focus remains |
| Old user's data visible after sign-out | Cache not scoped or purged | Scope by identity, expire, purge on sign-out | Sign out, sign in as another user, assert no old data |
| Error leaks internals | Raw exception rendered | Map to safe copy; keep correlation ID | Force a 500 and assert no stack or host appears |

## Stuck-loading triage

Check these in order:

- Is the request actually sent? Look for a cache hit, an early return or a disabled trigger.
- Does the promise reject? An unhandled rejection can leave the UI in loading forever.
- Is the component unmounted before completion, so the state update is discarded?
- Is a guard (`if (loading) return`) preventing the completion branch?
- Is the state machine waiting for a refresh event that never fires?
- Is a framework transition or suspense boundary holding the old UI?

Do not "fix" a stuck spinner by adding a timer that always flips to success. A timer hides the defect and produces false data.

## Error-copy review

An error message is safe when it:

- says what failed in the user's terms,
- says what was preserved,
- names one next action,
- avoids stack traces, SQL, internal hosts, tokens and personal data,
- includes a correlation ID only when support can use it.

"Something went wrong" is acceptable only when the product truly cannot classify the failure and offers a recovery path. It is not a substitute for handling permission, validation and not-found separately.

## Offline-cache review

- Confirm the cache key includes user or tenant identity when the response is private.
- Confirm sign-out clears or invalidates cached personal data.
- Confirm the service worker does not serve an authenticated response to a signed-out request.
- Confirm queued mutations have an owner, a replay order and a conflict policy.
- Confirm the UI labels cached data with its age and queued data as unsent.
- Confirm storage quota and eviction produce a recoverable message rather than a crash.

## Reporting blocked work

If the API cannot distinguish empty from forbidden, or the test harness cannot simulate failure and offline, report the state as unverified. State the missing contract or capability and the smallest change that would unblock it. Do not present a manual happy-path check as coverage of failure states.

## Sources

- MDN, Using the Fetch API (2025-08-20), AbortController (2025-09-17) and `Navigator.onLine` (2026-11-13) — accessed 2026-12-07.
- web.dev, Offline data (Learn PWA), accessed 2026-12-07.
- W3C, WCAG 2.2, Recommendation dated 12 December 2024, SC 4.1.3 — accessed 2026-12-07.
