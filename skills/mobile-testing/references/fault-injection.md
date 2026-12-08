# Fault injection

## When to load this reference

Load when testing offline behavior, latency, permission changes, process death, or upgrade paths.

## 1. Network faults

| Fault | How to inject | What to assert |
|---|---|---|
| Airplane mode / no network | Device setting; app-level network mock | Clear offline state, no crash, cached data shown |
| Offline at launch | Disable network before cold start | App starts, shows cached or a usable offline screen |
| High latency | Link conditioner (iOS Network Link Conditioner), Android emulator network settings, or a proxy | Loading states, timeouts, no duplicate submits |
| Packet loss | Proxy tool or emulator settings | Retry/backoff, no corrupt state |
| DNS failure / captive portal | Proxy or hosts override | Distinct error message, no infinite spinner |
| 5xx / timeout | Mock server or proxy | User-visible error, retry path, no silent data loss |
| Reconnect mid-mutation | Toggle network during a write | Idempotency: no duplicate order/message |
| Request duplication | Retry with the same idempotency key | Server deduplicates; app shows one result |

Prefer a deterministic app-level hook or a controllable proxy over flaky real network toggling. Always record which method was used.

## 2. Lifecycle and process death

- Background then foreground during a flow.
- Kill the app during an upload or a form submission; relaunch and check recovery.
- Low-memory warning / memory pressure during heavy work.
- Rotate the device mid-screen.
- Change locale, theme and font scale, then relaunch.
- Restore navigation state or intentionally reset to a safe route.

## 3. Permissions

- Grant on first request.
- Deny once, then use the feature.
- Deny permanently ("don't ask again"), then recover via Settings.
- Revoke in Settings while the app is backgrounded, then return.
- Change the permission while a feature screen is open.
- Reset simulator permissions between runs (e.g. `xcrun simctl privacy` on iOS, `adb shell pm reset-permissions` on Android) so runs are independent.

## 4. Push, deep links and auth callbacks

- Cold start (app not running) and warm start (app backgrounded).
- Logged out and logged in.
- Malformed, expired, replayed and unauthorized links.
- Universal/app link verified versus a custom scheme.
- Push tap while another screen is open; push with the app killed.

## 5. Upgrade path

1. Install the previous store build on a clean device.
2. Sign in and create representative state (cart, cached data, an in-flight draft).
3. Upgrade to the candidate build without uninstalling.
4. Verify data and session survived, no migration crash, no duplicate records.
5. Then test a fresh install separately as a control.

## 6. Time, locale and clock

- Fake timers in unit/component tests for expiry and debounce.
- Device clock skew for token expiry and "today" calculations.
- RTL locale and a non-Latin script for layout.

## 7. Reporting

For each fault case: injection method, environment, expected behavior, observed behavior, artifact. Mark which cases were only run in a simulator. Fault tests that capture tokens or PII in artifacts must redact and restrict them.
