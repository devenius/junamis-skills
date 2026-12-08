# Lifecycle, auth and reconnect

## Authentication at connect vs per message

Browsers cannot set arbitrary headers on the WebSocket handshake. The realistic options:

| Option | How | Tradeoff |
|---|---|---|
| Cookie | Browser sends it automatically | Cross-site hijack risk; needs Origin checks and SameSite |
| Short-lived ticket in URL | HTTP endpoint mints a signed, single-use, short-TTL ticket | Can still appear in logs; keep it short and single-use |
| Subprotocol | Encode a token as a subprotocol string | Visible in the handshake, awkward, still a token |
| First message | Connect, then send `{type:"auth", token}` before anything else | Keeps token out of the URL; server must gate all data until auth succeeds |

Recommendations:

- Prefer a first-message token or a short-lived ticket over a long-lived JWT in the query string.
- Validate `Origin` against an exact allowlist regardless.
- Close with `1008` on auth failure and enforce a timeout for unauthenticated connections.
- Reauthorize: revalidate the session periodically and on every privileged action. On logout, password change, role removal or token expiry, close all of that session's connections.
- Keep a session → connection index so revocation is immediate, not eventual.

## Heartbeat

- **Server-initiated ping/pong** is the protocol-native liveness check. The browser API does not expose ping, but the server can send ping frames and the browser stack replies with pong automatically.
- **Application-level ping** (`{type:"ping"}` / `{type:"pong"}`) works everywhere and lets the client participate, at the cost of extra messages.
- Track `lastSeen`; terminate when it exceeds an interval (for example two missed heartbeats).
- The heartbeat also keeps proxies and load balancers from reaping an idle connection, so its interval must be below the shortest idle timeout in the path.

## Close codes

| Code | Meaning | Sendable |
|---|---|---|
| 1000 | Normal closure | Yes |
| 1001 | Going away | Yes |
| 1002 | Protocol error | Yes |
| 1003 | Unsupported data | Yes |
| 1007 | Invalid payload (for example non-UTF-8) | Yes |
| 1008 | Policy violation (auth, rate limit) | Yes |
| 1009 | Message too big | Yes |
| 1011 | Internal error | Yes |
| 1012 | Service restart | Yes |
| 1013 | Try again later | Yes |
| 1014 | Bad gateway | Yes |
| 1005 | No status received | Reserved, never sent |
| 1006 | Abnormal closure | Reserved, never sent |
| 1015 | TLS handshake failure | Reserved, never sent |
| 3000–4999 | Application / library / private | Yes |

Use `1012`/`1013` during deploys so clients can distinguish "come back" from "stop".

## Reconnect policy

- Exponential backoff with **full jitter**: `delay = random(0, min(cap, base * 2^attempt))`.
- Cap the delay (for example 30s) and reset on a successful, stable connection.
- Distinguish retryable closes (`1001`, `1006`, `1012`, `1013`, network loss) from terminal ones (`1008`, auth failure) that should trigger re-auth, not a hot retry loop.
- Reconnect on `online` events and when a background tab becomes visible; mobile clients lose sockets when suspended.
- Do not open a new socket before the old one is closed; guard against duplicate handlers.
- Share one connection across tabs where possible (for example via a worker or a broadcast channel) to conserve resources.

## Resume

A reconnect is only seamless if the client can tell the server where it stopped.

- Assign a monotonic sequence per room or entity.
- Keep a bounded replay buffer or durable log.
- On connect, the client sends its last cursor; the server replays after it or sends a snapshot when the cursor is too old.
- The client detects a gap (sequence jump) and requests a snapshot instead of applying an inconsistent delta.
- Apply events idempotently so a replay overlapping live delivery does not double-apply.

## Teardown

Remove listeners, clear timers, unsubscribe from rooms, decrement presence and release buffers on close. A reconnect path that leaks the previous socket's handlers is a common cause of duplicate messages and growing memory.
