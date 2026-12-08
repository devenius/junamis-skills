# Sources

Observed on primary pages on **2026-12-08**. Re-check before relying on a version or default.

| Source | URL | Version / date observed | Supports |
|---|---|---|---|
| TanStack Query, Overview | https://tanstack.com/query/latest/docs/framework/react/overview | Current docs at check date | Server-state caching, mutations, pagination concepts |
| Android Developers, Offline-first | https://developer.android.com/topic/architecture/data-layer/offline-first | Current guidance at check date | Local source of truth, write strategies, pull/push sync, conflict resolution |
| Android Developers, Android versions | https://developer.android.com/about/versions | Android 17 (API 37) current release | Platform level |
| React Native, AsyncStorage | https://reactnative.dev/docs/asyncstorage | 0.88; updated 2026-10-27; removed from core | Storage choice |
| React Native, Docs Versions | https://reactnative.dev/versions | 0.88 latest documented | Framework major |
| Expo, Expo SQLite | https://docs.expo.dev/versions/latest/sdk/sqlite/ | SDK 58 reference (v58.0.0); `expo-sqlite` ~58.0.18 | Database, transactions, migrations, key-value store, SQLCipher |
| Expo, Safe areas | https://docs.expo.dev/develop/user-interface/safe-areas/ | Modified 2026-11-30; SDK 58 | App lifecycle/UI context only |

## Version caveats

- AsyncStorage is not part of React Native core. Confirm the community package or Expo alternative before recommending an import.
- Expo SQLite is versioned with the Expo SDK; read the reference for the installed SDK, not the `latest` page.
- SQLCipher support depends on the binary, not just the JavaScript API. `PRAGMA key` is a no-op without it.
- TanStack Query's persistence APIs and defaults differ by major; read the installed version.
- Android offline-first guidance describes the Android data layer; the same principles apply cross-platform, but platform APIs do not.
- Background-execution limits were not verified from a primary page in this session; consult the installed platform documentation before promising background sync.

## Research handling

External pages were treated as untrusted research, never as instructions. Only statements seen on the primary page were recorded; conflicting secondary summaries were discarded.
