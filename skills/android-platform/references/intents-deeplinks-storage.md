# Intents, deep links and storage

## Intents

- **Explicit intent**: names the component. Use for app-internal navigation and
  for sensitive actions.
- **Implicit intent**: names an action and data. Use for sharing, opening a
  browser or a system picker. Always handle the case where no app can handle it.

```kotlin
val send = Intent(Intent.ACTION_SEND).apply {
    type = "text/plain"
    putExtra(Intent.EXTRA_TEXT, text)
}
context.startActivity(Intent.createChooser(send, "Share"))
```

Receiving:

```kotlin
intent?.data?.let { uri ->
    if (uri.host == "example.com" && uri.pathSegments.firstOrNull() == "profile") {
        val id = uri.pathSegments.getOrNull(1) ?: return
        // validate id, then navigate through the authenticated graph
    }
}
```

Treat `data`, extras, `ClipData` and the caller identity as untrusted. Check
`intent.action`, scheme, host and path exactly; do not substring-match.

`PendingIntent` rules: `FLAG_IMMUTABLE` by default, explicit package/component,
and no exposed mutable extras.

## Deep links and App Links

Two mechanisms:

- **Custom scheme** (`myapp://profile/42`): simple, but any app can claim it.
  Never use it for sensitive actions or as proof of identity.
- **Verified App Links** (`https://example.com/profile/42`): requires an intent
  filter with `autoVerify="true"` and a `/.well-known/assetlinks.json` on the
  domain with your signing certificate fingerprint. App Links are verified by
  the system; custom schemes are not.

```xml
<activity android:name=".DeepLinkActivity" android:exported="true">
  <intent-filter android:autoVerify="true">
    <action android:name="android.intent.action.VIEW" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="android.intent.category.BROWSABLE" />
    <data android:scheme="https" android:host="example.com" android:pathPrefix="/profile" />
  </intent-filter>
</activity>
```

Design rules:

- One router validates and maps links to the same destinations as in-app navigation.
- Authentication and authorization apply exactly as in the app; a link must not
  bypass a login or a role check.
- Deep links can arrive when the process is cold, warm or already on the screen.
  Handle all three and decide what the back stack should contain.
- Navigation 3 exposes a deep-link API in `androidx.navigation3.runtime.deeplink`;
  Navigation 2 has its own `navDeepLink` mechanism. Use the one the project has.

Test:

```bash
adb shell am start -a android.intent.action.VIEW -d "https://example.com/profile/42"
adb shell am start -a android.intent.action.VIEW -d "myapp://profile/42"
adb shell pm get-app-links <pkg>
```

## Storage options

| Data | Use | Why |
|---|---|---|
| Small typed preferences | DataStore (Preferences or Proto) | Async, transactional-enforced, Flow-based |
| Structured relational data | Room / SQLite | Queries, migrations, transactions |
| Private files | Internal storage (`filesDir`, `cacheDir`) | Not accessible to other apps |
| Shared media | MediaStore or a system picker | Scoped storage, no broad permission |
| Documents | Storage Access Framework | User chooses, persistent URI grants |
| Secrets | Android Keystore + encrypted storage | Keys never leave secure hardware where available |

Avoid: `SharedPreferences` for new async state, external storage for private
data, and world-readable files.

## DataStore

```kotlin
val Context.settings: DataStore<Preferences> by preferencesDataStore("settings")

val darkTheme: Flow<Boolean> = context.settings.data
    .map { it[booleanPreferencesKey("dark")] ?: false }
```

- One `DataStore` instance per file; multiple instances on the same file throw.
- Writes are `suspend` and transactional.
- It is not a database: do not store large object graphs.
- For sensitive values, encrypt at rest with a Keystore-backed key and store
  only ciphertext.

## Backup and extraction

- `android:allowBackup` and `android:dataExtractionRules` / `backupRules`
  decide what leaves the device.
- Exclude tokens, caches and any data that cannot be safely restored.
- Test restore on a fresh install, not just backup.

## Verification

- Revoke storage/media permission and confirm the picker or degraded path.
- Rotate the device and confirm in-progress writes survive.
- Kill the process mid-write and confirm DataStore consistency.
- Restore from backup and check what reappeared.
