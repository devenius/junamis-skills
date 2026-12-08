# Services, providers and security

## Services

**Started service** (`startService`/`startForegroundService`): runs until
stopped; not tied to a caller. Use a foreground service when it is user-visible
and long-running, and WorkManager when it is deferrable.

**Bound service** (`bindService`): a client-service contract with a lifecycle
tied to bindings. Use for in-process or IPC calls that need a live connection.

**IntentService** is legacy; use WorkManager or a coroutine.

Rules:

- Do real work off the main thread; a service still has a main thread.
- Return `START_STICKY`/`START_NOT_STICKY` deliberately; restart semantics
  differ.
- Declare foreground-service types and permissions.
- Guard exported services with a signature permission or keep them private.

## Broadcast receivers

- Manifest-declared receivers can run when the app is not running; keep them
  short and hand off to WorkManager.
- Many implicit broadcasts are restricted on modern Android; use manifest
  registration only for the ones still allowed, and runtime registration otherwise.
- `exported` must be explicit. A receiver that trusts an unprotected broadcast
  can be driven by any app.
- `LocalBroadcastManager` is legacy; in-process events belong in Flow/state.

## Content providers

Providers expose structured data through a `ContentResolver` across processes.
Most apps only consume providers (MediaStore, contacts, Files) by way of
libraries. Writing one is justified for sharing with other apps or hosting
file-based data (as `FileProvider`).

If you write one:

- implement `query`, `insert`, `update`, `delete` with strict input validation;
- use `UriMatcher` and whitelist paths;
- set `android:exported` deliberately and add `android:readPermission` /
  `android:writePermission` (usually a signature permission);
- never concatenate a URI segment into SQL;
- return only the columns the caller needs.

```xml
<provider
    android:name="androidx.core.content.FileProvider"
    android:authorities="${applicationId}.files"
    android:exported="false"
    android:grantUriPermissions="true">
    <meta-data android:name="android.support.FILE_PROVIDER_PATHS"
        android:resource="@xml/file_paths" />
</provider>
```

Scope `file_paths.xml` narrowly and grant per-URI permissions with
`FLAG_GRANT_READ_URI_PERMISSION`.

## Security checklist for IPC

- [ ] Every component has an explicit `exported`.
- [ ] Exported components are necessary and protected where they expose data.
- [ ] Incoming intents, URIs, clips and extras are validated.
- [ ] `PendingIntent`s are immutable unless mutability is required.
- [ ] No sensitive data in logs, notifications or process-shared files.
- [ ] Network uses TLS with a sane certificate policy; no custom trust-all manager.
- [ ] `networkSecurityConfig` restricts cleartext to the minimum, ideally none.
- [ ] Secrets use the Keystore, not hard-coded strings or `BuildConfig`.
- [ ] Backup rules exclude secrets and caches.
- [ ] Screens with sensitive data consider `FLAG_SECURE`.

## Common vulnerabilities

| Issue | Consequence | Fix |
|---|---|---|
| Exported provider without permission | Any app reads/writes app data | `exported=false` or signature permission |
| Unvalidated deep link | Path traversal, unauthorized screen, injection | Whitelist host/path, validate, re-check auth |
| Mutable `PendingIntent` | Intent redirection | `FLAG_IMMUTABLE`, explicit component |
| Cleartext HTTP | Interception | TLS, `networkSecurityConfig` |
| Trust-all TLS | MITM | Remove; use the platform trust store |
| Secret in `BuildConfig`/repo | Key extraction | Server-side call, rotate, Keystore |
| Logging tokens/PII | Leak via logcat/bug reports | Redact; disable debug logging in release |

## Testing IPC

```bash
adb shell dumpsys package <pkg> | sed -n '/Providers/,/Services/p'
adb shell content query --uri content://<authority>/<path>
adb shell am broadcast -a <action> -n <pkg>/<receiver>
```

Use a second test app or `adb` to act as an untrusted caller. Confirm that the
provider rejects it when it should.

## Reporting

When a security issue is inherent to a requested feature, explain the risk, offer
the safe design, and implement the safe version. Do not silently weaken the
manifest to make a feature work.
