# Data exposure and links

## When to load this reference

Load for logs, screenshots, notifications, clipboard, deep links, intents, WebView bridges or certificate handling.

## 1. Logs and crash reports

- Never log headers, bodies, tokens, cookies, or full URLs with query parameters on auth endpoints.
- Redact centrally in the HTTP client and the logger, not at each call site.
- Check crash breadcrumbs and analytics properties for the same fields.
- Test the redaction on a failing request, not only a successful one.
- Use non-production accounts for debugging; a debug build is still not a safe place for live tokens.

## 2. Screenshots and app switcher

- The OS snapshots the screen when the app is backgrounded. On sensitive screens, cover the content (blur/overlay) before resigning active.
- Screen recording and screenshots may be blocked on sensitive screens if the product requires it (iOS can detect screen capture; Android has `FLAG_SECURE`).
- Keyboard suggestions and autocorrect can expose sensitive input; disable for password/PIN fields.
- Clipboard: clear sensitive values after use where the platform allows.

## 3. Notifications

- Lock-screen notifications should not show OTPs, message bodies or account identifiers unless the user opted in.
- Redact on the lock screen; show detail only after unlock.

## 4. Deep links and intents

Treat every link and intent as untrusted input.

- Validate scheme, host and path against an allowlist.
- Do not perform a privileged action from a link alone: require an authenticated session and, for sensitive actions (pay, delete, transfer), an explicit confirmation.
- Prefer verified universal links (iOS) / app links (Android) over custom schemes for sensitive flows; custom schemes can be claimed by other apps.
- Validate and bound all parameters (IDs, redirect URLs, numeric ranges). Avoid open redirects.
- Handle malformed, expired and replayed links.
- For Android exported components, check the intent extras and the caller where relevant.

## 5. WebView and bridges

- Load only trusted origins; validate navigation and block unexpected external navigation.
- If injecting a JS bridge, expose the minimum API, validate arguments and don't expose native secrets into JS.
- Don't enable debugging in release; keep file access restricted.
- Clear cookies and storage on logout.

## 6. Certificate handling

- Keep platform trust and ATS/network-security-config defaults on.
- Never disable TLS validation to "fix" a local error; fix the certificate chain or the clock.
- Pinning trade-offs:
  - Benefit: blocks an attacker with a rogue CA or interception malware.
  - Cost: a rotated or expired pin bricks the app; backup pins, a rotation plan and a remote off-switch are prerequisites.
  - Pin the SPKI (public key), not the leaf certificate, and include a backup pin.
- If unsure, platform trust plus a short token lifetime is the safer default.

## 7. Backups

- iOS: choose Keychain accessibility `ThisDeviceOnly` for tokens; exclude sensitive files from backup where possible.
- Android: `android:allowBackup` and `dataExtractionRules` / `fullBackupContent` decide what is backed up. Exclude secret databases or encrypt them with a non-backed-up key.

## 8. Device integrity

Jailbreak/root detection is a signal that can raise risk scoring or disable certain local features; it is not a guarantee and must not replace server-side controls. Avoid hiding a real vulnerability behind "the device is rooted" messaging.

## 9. Verification checklist

- [ ] Grep logs and crash artifacts for tokens/PII on a failing request.
- [ ] Background the app on a sensitive screen and inspect the switcher snapshot.
- [ ] Trigger a lock-screen notification and inspect it.
- [ ] Open malformed, expired, unauthorized and replayed deep links.
- [ ] Confirm the WebView cannot navigate to an arbitrary origin or reach a privileged bridge.
- [ ] Confirm pinning (if any) has a backup pin and a rotation plan.
- [ ] Inspect the backup contents on a test device.
