# Retries and observability

## When to load this reference

Load when setting retry policy, timeouts, cancellation or backoff; diagnosing a retry storm or hung request; or adding request, cache and queue telemetry without leaking secrets.

## Error classification

Normalize every failure into a small set before deciding what to do:

| Class | Examples | Retry | UI |
|---|---|---|---|
| Offline/unreachable | DNS failure, connection refused, captive portal | Only when connectivity returns or via queue | Cached/limited state |
| Timeout | Request exceeded deadline | Yes, bounded | Retry affordance |
| Transient server | 408, 425, 429, 500, 502, 503, 504 | Yes if idempotent or idempotency key present | Pending + retry |
| Auth transient | Refresh timeout/network failure | Retry refresh, keep session | Session retained |
| Auth invalid | Refresh rejected/revoked | No | Sign in again |
| Forbidden | 403 | No | Explain permission |
| Validation/conflict | 400, 409, 422 | No | Show field/conflict resolution |
| Programmer error | Invalid response shape, parse failure | No | Error boundary/report |

Do not map every failure to "Something went wrong"; the retry decision depends on the class.

## Backoff policy

- Exponential delay with full jitter; cap the delay and the number of attempts.
- Honour `Retry-After` when present, within the cap.
- Set a total deadline per logical operation, not only per attempt.
- Retry only idempotent requests or requests carrying an idempotency key.
- Use a global budget or circuit breaker per host so a reconnect does not start every query at once.
- Pause retries when the app is backgrounded; resume deliberately on foreground/reconnect.
- Never retry a write that the server may have applied unless idempotency is guaranteed.

Exact caps are a product decision. Choose them from the request's user-visible deadline and the server's rate limits; do not copy an arbitrary number and call it safe.

## Timeouts and cancellation

- Give every request a deadline; a hung request should not own a spinner forever.
- Use `AbortController` and abort on navigation/unmount when the result is no longer needed.
- Distinguish user cancellation from failure; do not log or alert on expected aborts.
- Cancel dependent requests when the auth/session changes.
- Ensure retries and queued mutations stop when the user logs out or the account switches.

## Realtime and reconnect storms

- Add jitter to reconnect delays; cap attempts and back off to a slow probe.
- Do not refetch every query on a single connectivity event; stagger or prioritize visible data.
- Coalesce duplicate invalidations and ignore stale responses from a previous session.
- Stop reconnect loops on 401/403 and route to the auth flow.

## Observability fields

Log or emit:

- method and host (not full URLs with query secrets);
- status class and normalized error class;
- duration, attempt number, retry delay and final outcome;
- cache hit/miss and age of served data;
- queue depth, oldest pending mutation age and replay outcome;
- app version/build, runtime/channel and environment;
- correlation/request id that the server also records.

Never emit:

- authorization headers, cookies, refresh/access tokens;
- passwords, one-time codes, payment data;
- full response bodies or URLs containing personal data;
- raw notification payloads or deep-link query strings with sensitive values.

## Redaction and retention

- Redact at the emitter, before the value reaches the logger, crash reporter or analytics SDK.
- Use an allowlist of fields rather than a denylist of secrets.
- Test with a synthetic canary and assert it is absent from every downstream store.
- Set retention and access control on client logs and artifacts; support deletion.
- Treat a leaked token as compromised: revoke/rotate first, then clean the artifact.

## Test scenarios

- Timeout then success: one retry, correct delay class, no duplicate write.
- 429 with `Retry-After`: wait respected, no storm.
- Offline to online: queued work sends once, visible data refreshes.
- 401 during refresh: single-flight, one replay, clean logout on invalid refresh.
- Background/foreground: retries pause and resume without a burst.
- Redaction canary: no token or PII in logs, crashes or analytics.

## Sources

- React Native, *Networking* (RN 0.88; fetch limits and WebSocket; updated 2026-11-12), https://reactnative.dev/docs/network — accessed 2026-12-08.
- Expo, *Expo SDK reference: `expo/fetch`* (v58.0.0; WinterCG fetch and streams), https://docs.expo.dev/versions/latest/sdk/expo/ — accessed 2026-12-08.
- TanStack, *Query overview* (deduplication and background synchronization), https://tanstack.com/query/latest/docs/framework/react/overview — accessed 2026-12-08.
- OWASP, *Logging Cheat Sheet* (values that must not enter logs), https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-08.
