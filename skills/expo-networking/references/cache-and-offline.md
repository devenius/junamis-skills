# Cache and offline

## When to load this reference

Load when choosing freshness, persistence or invalidation for a data type, implementing offline reads or durable mutations, handling captive portals, or resuming realtime after reconnect.

## Policy worksheet

For each data type answer:

1. How stale may it be before the user is misled?
2. Must it survive an app restart? For how long?
3. Is it scoped to a user, tenant, organization or public catalog?
4. What event invalidates it: mutation, publish, logout, account switch, version change?
5. Is it sensitive enough to require encryption or to forbid persistence?
6. What should the UI show while offline: cached value with age, empty state, or blocking error?

## Default policy table

| Data | Freshness | Persistence | Scope | Invalidate on |
|---|---|---|---|---|
| Public catalog/content | Minutes to hours; background refresh | Bounded disk | Public/version | Publish/version change |
| Profile/settings | Minutes | Per-user disk | User | Profile mutation, logout |
| Orders/balances | Seconds to minutes or network-first | Only if explicitly needed and protected | User/tenant | Mutation, login, account switch |
| Messages | Live + short replay | Cursor/limited window | Conversation/tenant | Reconnect, send, read receipt |
| Media | Content-addressed, long-lived | Disk with eviction | URL/hash | URL change, cache budget |
| Auth/session | Not cached as query data | Secure storage | Device/user | Logout, refresh failure |

Do not apply one global stale time. Financial and catalog data have different harm and different invalidation.

## Offline detection

`expo-network` reports `isConnected` and `isInternetReachable`, but they are hints:

- `isConnected` can be true on a captive portal with no working internet.
- On iOS, `isInternetReachable` mirrors `isConnected`, so it does not independently prove reachability.
- On Android it depends on the active network's validated internet capability.

Use connectivity to decide when to *try*, and an actual request/health check to decide whether the backend is reachable. On failure, show cached data with its age and an explicit offline/limited state rather than a generic error.

## Durable mutations

```text
enqueue mutation
  → persist {id, idempotencyKey, entity, payload, createdAt}
  → show pending state
  → attempt when reachable
  → success: mark done, invalidate affected queries
  → permanent failure: mark failed, keep payload for retry/export
  → transient failure: backoff, retry with same idempotency key
```

- Persist **before** acknowledging success.
- Attach an idempotency key generated once per logical mutation.
- Define ordering per entity; unrelated entities may proceed independently.
- Deduplicate on replay, including after app kill.
- Reconcile optimistic updates on both success and rejection.
- Provide a user-visible pending/failed list and a way to discard or retry.
- Never queue an irreversible action (payment, delete, transfer) without explicit server idempotency and user confirmation.

## Realtime resume

- Reconnect with bounded backoff and jitter; stop on auth failure.
- Resubscribe to channels/topics after reconnect.
- Resume from the last cursor/sequence when the protocol supports it; otherwise refetch the current state.
- Deduplicate messages and handle out-of-order delivery.
- Bound the in-memory buffer and persist only what the product needs.
- Test background/foreground transitions and network handoff.

## Cache budget and reset

- Set a maximum disk and memory footprint; evict least-recently-used or expired entries.
- Separate images/media from structured data so one cannot starve the other.
- Version the persisted schema and discard incompatible data after an app update.
- Provide a support/debug reset path that clears caches without deleting credentials unless intended.
- Clear sensitive caches on logout/account switch and on refresh-token invalidation.

## Test scenarios

- Cold start offline with a warm cache: cached data plus age, no crash.
- Captive portal: `isConnected` true but request fails; fallback works.
- App killed after enqueue but before send: mutation appears pending and later sends once.
- Duplicate replay after reconnect: server sees one logical mutation.
- Logout then login as another user: no prior-user cache is visible.
- Storage full/corrupt: app recovers with a reset path.

## Sources

- Expo, *Network* (SDK 58; `expo-network` ~58.0.6; `isConnected` versus `isInternetReachable`), https://docs.expo.dev/versions/latest/sdk/network/ — accessed 2026-12-08.
- React Native, *Networking* (RN 0.88; fetch, WebSocket and platform limits; updated 2026-11-12), https://reactnative.dev/docs/network — accessed 2026-12-08.
- TanStack, *Query overview* (caching, deduplication and background updates), https://tanstack.com/query/latest/docs/framework/react/overview — accessed 2026-12-08.
- Expo, *FileSystem* (SDK 58; cache versus document directories), https://docs.expo.dev/versions/latest/sdk/filesystem/ — accessed 2026-12-08.
