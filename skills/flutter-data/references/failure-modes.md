# Data failure modes

Load when diagnosing a data-layer bug or reviewing risky persistence and sync work.

## Async and lifecycle

| Symptom | Cause | Diagnosis | Recovery |
|---|---|---|---|
| Spinner never ends | Future recreated in `build`; error swallowed; no timeout | Log connection states and errors; check where the future is created | Create once; add timeout; surface error |
| `setState() called after dispose` | Await then update without `mounted` check | Stack trace points at the callback | Guard with `mounted`; cancel in `dispose` |
| Old data overwrites new | Overlapping requests complete out of order | Log request ids and completion order | Latest-wins token or cancel the previous |
| Stream stops after navigation | Subscription cancelled elsewhere or controller closed | Check owner and dispose order | One owner; cancel and close exactly once |
| Memory grows per screen | Subscription, controller, timer or client not disposed | DevTools memory view shows retained listeners | Dispose every resource |
| Error crashes later | Unawaited future with no handler | Zone or `FlutterError` log | Await, or attach `catchError` deliberately |

## Networking

| Symptom | Cause | Recovery |
|---|---|---|
| Works on Wi-Fi, fails on cellular | Long call has no timeout or retries once | Set explicit timeouts; retry idempotent calls |
| 401 storm | Parallel refreshes race | Single-flight refresh and retry once |
| Duplicate order | Retry of a non-idempotent POST | Idempotency key; server dedupe |
| Works in debug, fails in release | Cleartext HTTP allowed only in debug config | Use HTTPS; check platform network policy |
| JSON crash on one user | Null, wrong type or new enum | Tolerant parsing with explicit fallbacks |
| Huge payload jank | Decode on UI isolate | `compute`/`Isolate.run`, paginate |
| Secret in logs/crash report | Full request logging | Redact; rotate; remove the logger |

## Persistence

| Symptom | Cause | Recovery |
|---|---|---|
| Data gone after update | Destructive or untested migration | Restore backup; fix migration; test from old fixture |
| `database is locked` | Long transaction or concurrent writers | Shorten transactions; one writer; retry with backoff |
| Duplicate rows | Missing unique constraint | Add constraint; dedupe in a migration |
| SQL injection | String interpolation | Parameterized queries |
| Cache shows another user's data | Key omits account; no logout clear | Scope keys; clear on logout |
| Disk full / corrupt file | Non-atomic write | Write temp then rename; handle errors |
| Works on Android, not iOS | Path or sandbox assumption | `path_provider`; test both |

## Offline sync

| Symptom | Cause | Recovery |
|---|---|---|
| Writes lost | In-memory queue | Persist the outbox |
| Replay duplicates | No idempotency key | Add key; server dedupe |
| Queue stuck forever | Poison message retried without limit | Dead-letter and surface |
| Silent overwrite | Undefined conflict policy | Define and test per entity |
| Sync never resumes | Only listening to connectivity events | Trigger on start, reconnect and manual retry |
| UI lies | Optimistic write shown as confirmed | Distinguish pending, synced and failed |

## Reporting blocked work

When a package, platform, device, credential or server contract is unavailable:

1. State what was attempted and the exact error.
2. Say which behavior is therefore unverified.
3. Offer the smallest safe next step.
4. Never present a compile success as proof that persistence, sync or network behavior works.
