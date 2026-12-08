# Failure modes

## When to load this reference

Load when a native path fails on a device, a config change appears not to apply, a link or notification does not reach its route, or a secret may be exposed.

## Diagnostic table

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| `Native module cannot be null` or "unavailable" | Module not in Expo Go or client built before install | Binary identity, module presence, install source | Build/reinstall a development client containing the module |
| Worked yesterday, crashes today | Stale client or JS/native mismatch | Commit, SDK, dev-client and native change history | Match binary to JS; rebuild after native/config change |
| Permission prompt never appears on Android | Permission not declared, channel missing for notifications, or feature not reached | Merged manifest, API level, channel creation before request | Declare correctly; create channel before token; request just in time |
| iOS prompt crashes | Missing/incorrect usage string | Generated `Info.plist` key | Add the purpose string through the plugin/config; rebuild |
| Feature blank after denial | No rationale or recovery path | Permission status and UI branch | Explain, degrade, offer settings; test permanent denial |
| Config plugin change ignored | Prebuild not run, wrong project root, plugin order or stale build | `expo config` output, generated native diff, build log | Re-run prebuild, fix order/root, rebuild |
| Duplicate classes / Gradle failure | Conflicting native dependency versions | Dependency tree and library compatibility notes | Align versions or remove the duplicate library |
| Link opens app but no route | Cold-start URL dropped, path unvalidated, auth gate redirected | Initial URL log (redacted), router readiness, linking config | Queue URL until ready; validate and map route; clear after use |
| Universal link opens browser | Associated domains/asset links missing or unverified | Entitlement, AASA/asset-links response, clean-install state | Fix domain verification; reinstall and retest |
| Notification tap lost | Only foreground handler registered, or payload not routed | Handler coverage across app states | Add response listener and cold-start handling; route once |
| Token registration fails | No project ID, offline, missing credentials, permission denied | Error code, permission, project ID presence | Fix config/credentials; handle retry and denial |
| Secret visible in bundle | Key in JS or `EXPO_PUBLIC_*` | Bundle/config scan | Treat as disclosed, rotate, move server-side |

## Triage order

1. **Pin the binary.** SDK, app version/build, dev-client version, commit, device and OS. Do not debug a binary you cannot identify.
2. **Confirm the config is in the binary.** Inspect resolved config and, after prebuild, the generated manifest/plist/entitlements.
3. **Confirm the runtime path.** Expo Go versus development build; simulator versus device; foreground versus background versus terminated.
4. **Reproduce with clean state.** Reinstall, reset permission, clear app data/keychain, and use a test account.
5. **Reduce the surface.** Disable plugins/modules one at a time, or test the module in a minimal screen, to separate config from application logic.
6. **Capture evidence safely.** Redact tokens, URLs with secrets, notification bodies and personal data from logs/screenshots.

## Security escalation

- A deep link such as `myapp://auth?token=...` that logs or auto-authenticates is a vulnerability. Stop, treat the token as compromised, remove it from URLs/logs, require a server-side code exchange or verified universal link, and involve `mobile-security` (planned) and `security-secrets`.
- A key in `EXPO_PUBLIC_*` or JS is public. Rotate first, then move the call behind a server/proxy.
- An exported Android activity/service or permissive iOS URL handler that accepts unvalidated input needs restricting and review.
- Notification content on a lock screen can expose PII; reduce the payload and let the app fetch details after authentication.

## Reporting blocked or unverified work

State exactly:

- the claim that failed and the environment (device, OS, binary, commit);
- the config/manifest entries observed, without secrets;
- whether a build or device action is required and who must run it;
- what was verified by inspection versus observation;
- the residual risk and the next safe step.

Never write "fixed" when the fix requires a rebuild or device test that has not been observed.

## Sources

- Expo, *Development builds* (updated 2026-11-02; rebuild triggers), https://docs.expo.dev/develop/development-builds/introduction/ — accessed 2026-12-08.
- Expo, *Config plugins* (updated 2026-09-17; prebuild and mods), https://docs.expo.dev/config-plugins/introduction/ — accessed 2026-12-08.
- Expo, *Notifications* (SDK 58; handlers, channels and tap behaviour), https://docs.expo.dev/versions/latest/sdk/notifications/ — accessed 2026-12-08.
- Expo, *Linking into your app* (updated 2026-07-17; cold/warm URL handling), https://docs.expo.dev/linking/into-your-app/ — accessed 2026-12-08.
