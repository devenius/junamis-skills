# Offline testing

Prove offline behavior by injecting faults, not by toggling airplane mode once.

## Fault matrix

| Fault | How to inject | Expected behavior |
|---|---|---|
| No network | Airplane mode, network link conditioner | Reads from cache; writes queued; UI says offline |
| High latency | Proxy delay (e.g. hundreds of ms to seconds) | Loading state; no double submit |
| Packet loss | Proxy/linker with loss | Retries; no duplicates |
| 5xx | Proxy or mock server | Capped backoff; eventually failed state |
| Timeout | Server that never answers | Client timeout; retry class correct |
| 429 + Retry-After | Mock response | Waits; does not hammer |
| Ack but delayed | Server accepts then responds late | No false "sent" before ack; idempotency |
| Captive portal | Join a portal Wi-Fi | Reachability check fails honestly |
| Flaky transition | Toggle during a request | No crash; consistent state |
| Expired session mid-queue | Expire token while queued | Single refresh; no infinite retry |
| Account switch | Logout/login with pending writes | Warn; isolate; no cross-account leak |

## Lifecycle matrix

Combine the fault with the app lifecycle:

- offline start (cold)
- online → offline mid-mutation
- app killed during replay
- reconnect with duplicate delivery
- background → foreground while queued
- upgrade with a pending queue

## Evidence to capture

For each cell record:

- device/emulator, OS version, build
- network condition and how it was produced
- operation IDs enqueued and replayed
- server-side count of created/updated rows (duplicate check)
- queue depth over time
- screenshots or logs of the pending/failed UI
- outcome: pass, fail, or unverified

## Pass criteria

- An offline mutation survives a process kill and syncs **exactly once**.
- A failed mutation is visible and offers retry/discard; input is not lost.
- Reconnect does not exceed the concurrency/backoff budget.
- Logout does not leak the previous account's data.
- The UI never shows "saved" when only memory holds the change.

## Tooling notes

Use whatever the project already has: a proxy, a mock server, the platform network conditioner, or a test double. Do not claim a fault was injected if the tool was not actually used. Emulator airplane mode does not simulate latency or partial loss; say which fault you actually produced.

## What cannot be proven locally

- OS background scheduling under real battery pressure.
- Store review behavior.
- Real carrier transitions between cells/Wi-Fi.

List these as unverified rather than asserting they work.
