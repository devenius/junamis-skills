# Failure modes

## When to load this reference

Load when a request path fails intermittently, users are logged out unexpectedly, cache data crosses accounts, offline behaviour is wrong, or a secret/URL leaks into logs.

## Diagnostic table

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Every screen refetches on focus | Global refetch-on-focus, no stale policy | Query defaults, focus/AppState listeners | Set per-data stale times; refetch only when needed |
| Several 401s each log the user out | No single-flight refresh | Count refresh calls during parallel requests | Shared refresh promise, one replay, one logout |
| User logged out on flaky network | Refresh network error treated as invalid | Error classification of refresh failure | Retain session on transient; logout only on definitive rejection |
| Generic error on captive portal | `isConnected` trusted as internet | Request/health-check result | Cache fallback, limited-state UI, reachability probe |
| Offline writes disappear | Queue in memory, or success before persistence | Storage write and app-kill test | Persist first, idempotency key, replay |
| Duplicate writes after reconnect | Replay without idempotency | Server records for one logical action | Idempotency key and dedupe on server/client |
| Old account data visible | Shared query keys/persisted cache | Keys and cache after logout/switch | Scope by user/tenant; clear on logout |
| Stale screen after mutation | Optimistic update with no rollback | Rejection path | Roll back and invalidate affected queries |
| App storage grows until crash | Unbounded persisted cache/media | Cache size and eviction | Budgets, eviction, reset path |
| Spinner never ends | No timeout/abort | Pending request age | Deadline, abort on unmount/navigation |
| Retry storm on reconnect | Every query retries at once | Attempt counts after reconnect | Jitter, caps, global budget, prioritize visible data |
| Token/PII in logs | Logging full request or response | Search log payloads with a canary | Redact at emitter, purge retained logs, rotate tokens |
| Secret in bundle | `EXPO_PUBLIC_*` or JS constant | Bundle/config scan | Rotate, move server-side, rebuild |
| Update points at wrong host | OTA changed config but binary expected another | Binary/config compatibility | Keep host mapping compatible or ship a new binary |

## Triage order

1. **Reproduce with a controlled network.** Use the platform network conditioner or a proxy; record latency, loss and offline state.
2. **Inspect the request lifecycle.** Host, auth presence (never the value), timeout, retry count, refresh count and cache decision.
3. **Check account scope.** Which user/tenant was active; whether cache persisted across logout.
4. **Check app lifecycle.** Foreground/background, app kill, reconnect and navigation.
5. **Check the server contract.** Did the write apply? Is replay idempotent? Is the refresh endpoint distinguishable?
6. **Capture redacted evidence.** Correlation id, status class, timings; no tokens, headers or bodies with PII.

## Security escalation

- **Secret in `EXPO_PUBLIC_*` or JS:** public. Stop, rotate, move the call behind a server/proxy, rebuild, and purge artifacts. Do not paste the value into a ticket or scanner output.
- **Token in URL/log:** deep links are not secure and can be hijacked. Remove the token, use a verified universal link plus PKCE/code exchange, redact logs and revoke the exposed token.
- **Client-side authorization:** hiding a button is not access control. Escalate to `authentication-authorization`; the server must enforce the decision.
- **Cache containing personal data:** reduce retention, encrypt or remove persistence, and confirm logout/account-switch clearing.
- **Third-party analytics capturing bodies:** disable capture, add allowlist redaction and review the vendor contract.

## Reporting blocked or unverified work

State the environment, binary, account scope, fault injected and observed result. If a device/network conditioner is unavailable, mark the offline path unverified rather than "works". If the server lacks idempotency, report the contract gap instead of claiming durable offline writes.

## Sources

- Expo, *Network* (SDK 58; connectivity versus reachability), https://docs.expo.dev/versions/latest/sdk/network/ — accessed 2026-12-08.
- React Native, *Networking* (RN 0.88; fetch limitations and WebSocket), https://reactnative.dev/docs/network — accessed 2026-12-08.
- React Native, *Security* (RN 0.88; deep links, secrets and PKCE), https://reactnative.dev/docs/security — accessed 2026-12-08.
- Expo, *Environment variables* (updated 2026-11-24; public variables are inlined in plain text), https://docs.expo.dev/guides/environment-variables/ — accessed 2026-12-08.
