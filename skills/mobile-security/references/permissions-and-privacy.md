# Permissions and privacy

## When to load this reference

Load for permission strategy, platform declarations, or privacy manifest / data-safety work.

## 1. Principle

Request only what a feature uses, at the moment the user reaches that feature, with a short explanation. Every unused permission is attack surface, a rejection risk and a trust cost.

## 2. Permission inventory

Build a table with one row per permission:

| Permission | Feature that needs it | Requested when | If denied | Declared where |
|---|---|---|---|---|
| Camera | Scan receipt | On opening scanner | Manual entry fallback | `NSCameraUsageDescription`; `android.permission.CAMERA` |
| Location (when in use) | Store finder | On tapping "near me" | Search by city | `NSLocationWhenInUseUsageDescription`; `ACCESS_COARSE/FINE_LOCATION` |
| Notifications | Optional alerts | After explaining value | App still usable | `POST_NOTIFICATIONS` request, APNs |

Remove every row whose feature does not exist. Check both the manifest/Info.plist and the runtime request code.

## 3. Request flow

1. Justify in UI before the system prompt (the system prompt can be shown only once in many cases).
2. Request at the point of need.
3. Handle grant, deny, and permanent deny ("don't ask again").
4. On permanent deny, offer a path to Settings and a degraded experience.
5. Re-check at use time; permissions can be revoked in Settings while the app is running or backgrounded.

Missing an iOS usage string can crash or get the app rejected when the permission is requested. Android runtime permissions are grouped and behave differently by OS version; read the installed target's behavior.

## 4. Platform declarations

- **iOS `Info.plist`:** accurate, specific usage descriptions for camera, microphone, photos, contacts, location (when-in-use vs always, with justification), Bluetooth, tracking (ATT), health, and others as used.
- **Android manifest:** `<uses-permission>` only for used features; runtime request for dangerous permissions; special permissions (background location, exact alarms, all-files access) need justification and often policy review.
- **Notifications:** separate from other permissions on modern Android; iOS prompts on request.
- **Tracking / ATT:** required before cross-app tracking on iOS; the description must explain the use.

## 5. Privacy manifests and data safety

**Apple privacy manifest (`PrivacyInfo.xcprivacy`):**

- `NSPrivacyCollectedDataTypes` - what the app collects, whether linked to identity, tracking, purposes.
- `NSPrivacyAccessedAPITypes` - required-reason APIs (user defaults, file timestamps, disk space, system boot time, active keyboard) with approved reason codes.
- `NSPrivacyTracking`, `NSPrivacyTrackingDomains`.
- Third-party SDKs provide their own manifests; Apple maintains a list of commonly used SDKs that must include one. The app developer ships them and gets the rejection if absent.

**Google Play data safety:**

- What data is collected/shared, encrypted in transit, deletable on request, and for which purpose.
- Must match actual SDK behavior, not the intent. Inventory third-party SDKs.

Both are legal declarations as well as technical ones: match the binary, and escalate ambiguous cases to the owner.

## 6. Minimization and retention

- Collect the least data that supports the feature; avoid sensitive fields you do not use.
- Define retention and deletion, and make account deletion available where required.
- Do not put PII or tokens in analytics event properties.
- Get consent where required (ads, tracking, sensitive categories).

## 7. Verification

- Walk each feature, deny every permission, confirm the fallback and the Settings path.
- Revoke a permission in Settings while the app is backgrounded, then return.
- Generate the Xcode privacy report and compare it to the manifest.
- Compare the data-safety form to the SDK inventory.
- Report which declarations changed and which need owner/legal sign-off.
