# Sources

Checked on **2026-12-08**. Versions are orientation points; the project's manifest
and dependency versions are authoritative.

| Topic | Source | Version / fact | Checked |
|---|---|---|---|
| Permissions | https://developer.android.com/training/permissions/requesting | Runtime request APIs and denial handling | 2026-12-08 |
| Background work | https://developer.android.com/topic/libraries/architecture/workmanager | WorkManager guarantees, constraints, unique work | 2026-12-08 |
| Notifications | https://developer.android.com/develop/ui/views/notifications | Channels, runtime POST_NOTIFICATIONS, foreground notifications | 2026-12-08 |
| Foreground services | https://developer.android.com/develop/background-work/services/fgs | Service types, permissions, notification requirement | 2026-12-08 |
| App Links | https://developer.android.com/training/app-links | `autoVerify`, asset links, verified vs custom schemes | 2026-12-08 |
| Storage | https://developer.android.com/training/data-storage | Scoped storage, DataStore, SAF, MediaStore | 2026-12-08 |
| Play target API | https://developer.android.com/google/play/requirements/target-sdk | API 36+ required now, API 37 from 2027-08-31 | 2026-12-08 |
| Android platform | https://developer.android.com/about/versions/17 | Android 17 = API 37 | 2026-12-08 |
| AndroidX stable versions | https://developer.android.com/jetpack/androidx/versions/stable-channel | WorkManager 2.12.0; DataStore 1.3.0; Room 2.8.5 | 2026-12-08 |

## Caveats

- Permission and background restrictions change with `targetSdk` and with each
  Android release. Always state the API level you tested.
- Play policy pages change frequently and are policy, not API. Re-check before
  submission.
- WorkManager's minimum periodic interval, foreground-service types and
  notification behavior are version-dependent; confirm in the installed
  library's release notes.
- Examples are illustrative and may need adjustment for the project's Kotlin,
  Compose and library versions.
