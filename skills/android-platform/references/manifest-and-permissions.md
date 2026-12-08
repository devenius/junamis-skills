# Manifest and permissions

## The merged manifest is the truth

Libraries contribute components and permissions. Inspect the merge for the
variant you ship:

```bash
./gradlew :app:processDebugMainManifest
# app/build/intermediates/merged_manifests/debug/AndroidManifest.xml
```

Look for unexpected `uses-permission` entries from analytics, ads, maps or push
SDKs. Every permission must be justified by a feature, or removed with a
`tools:node="remove"` and a comment explaining why.

## Component declaration

```xml
<activity
    android:name=".profile.ProfileActivity"
    android:exported="true">
    <intent-filter android:autoVerify="true">
        <action android:name="android.intent.action.VIEW" />
        <category android:name="android.intent.category.DEFAULT" />
        <category android:name="android.intent.category.BROWSABLE" />
        <data android:scheme="https" android:host="example.com" android:pathPrefix="/profile" />
    </intent-filter>
</activity>
```

- `exported` is required when an intent filter exists on recent API levels.
  Set it deliberately: `true` only for entry points other apps or the system use.
- `enabled`, `permission` and `android:directBootAware` change when and how a
  component can run.
- `android:grantUriPermissions` and `FileProvider` need careful path scoping.

## Permission model

```xml
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.CAMERA" />
```

Runtime request (Compose shown; the Activity APIs are the same idea):

```kotlin
val launcher = rememberLauncherForActivityResult(
    ActivityResultContracts.RequestPermission()
) { granted -> /* update state, never assume */ }

launcher.launch(Manifest.permission.CAMERA)
```

For multiple or partial access, use `RequestMultiplePermissions` or
`RequestPermission` on a granular media permission.

### Four outcomes, four behaviors

| Outcome | Signal | Behavior |
|---|---|---|
| Granted | `granted == true` | Do the work. |
| Denied once | `granted == false`, rationale returns true | Explain the value, offer retry or a degraded path. |
| Permanently denied | `granted == false`, rationale returns false after a request | Stop asking; explain and link to app settings. |
| Revoked later | Permission state changes while running | Re-check before use; do not cache "granted" forever. |

Do not request a permission at app launch for no reason. Request at the moment
of use, with a short explanation in the UI first. On API 33+, notifications need
a runtime request; on older levels they do not.

## Special access

Some capabilities use a settings intent rather than a runtime permission:
overlay, exact alarms, battery optimization exemption, all-files access,
manage-external-storage. Each has a Play policy implication. Request only if the
core feature requires it, and explain why in the UI and in the declaration.

## Play policy

- The Data safety form must match what the app collects, shares and stores.
- Sensitive permissions (location, contacts, SMS, call log, camera, microphone,
  photo/video) have specific declaration rules.
- Background location requires a separate request and justification.
- Permissions used only by an SDK still count for the app.
- If a permission is optional, degrade gracefully instead of blocking startup.

Check the current policy page before submitting; policy changes often.

## Verification

```bash
adb shell dumpsys package <pkg> | grep -A30 'requested permissions'
adb shell pm revoke <pkg> android.permission.CAMERA
adb shell am start -n <pkg>/.MainActivity
```

Test grant, deny, permanent deny (two denials on many versions), revoke, and
process restart. Record the API level used.
