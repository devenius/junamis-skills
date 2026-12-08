# Sources

Checked on **2026-12-08**. Versions are orientation points; the project's Compose
BOM and Kotlin version are authoritative.

| Topic | Source | Version / fact | Checked |
|---|---|---|---|
| Compose overview | https://developer.android.com/develop/ui/compose | Declarative UI model | 2026-12-08 |
| State and hoisting | https://developer.android.com/develop/ui/compose/state | `remember`, `rememberSaveable`, hoisting | 2026-12-08 |
| Side effects | https://developer.android.com/develop/ui/compose/side-effects | `LaunchedEffect`, `DisposableEffect`, `rememberCoroutineScope`, `snapshotFlow` | 2026-12-08 |
| Compose BOM | https://developer.android.com/develop/ui/compose/bom | BOM 2026.11.01 | 2026-12-08 |
| Compose release notes | https://developer.android.com/jetpack/androidx/releases/compose | Compose 1.13.1 (2026-12-02); Material3 1.5.0 | 2026-12-08 |
| Navigation 3 | https://developer.android.com/guide/navigation/navigation-3 | Back stack as a list of keys; `NavDisplay` | 2026-12-08 |
| Navigation 3 releases | https://developer.android.com/jetpack/androidx/releases/navigation3 | Stable 1.2.2 (2026-12-08) | 2026-12-08 |
| Navigation with Compose | https://developer.android.com/develop/ui/compose/navigation | NavHost, NavController, deep links | 2026-12-08 |
| Adaptive layouts | https://developer.android.com/develop/ui/compose/layouts/adaptive | Window size classes and adaptive patterns | 2026-12-08 |
| Accessibility | https://developer.android.com/develop/ui/compose/accessibility | Semantics, TalkBack, testing | 2026-12-08 |
| Interop | https://developer.android.com/develop/ui/compose/migrate/interoperability-apis | `ComposeView`, `AndroidView` | 2026-12-08 |
| Kotlin | https://kotlinlang.org/docs/releases.html | Kotlin 2.5.0 (2026-12-02) | 2026-12-08 |

## Caveats

- Compose libraries version independently; the BOM is a tested set, not a
  semantic version. Read the BOM mapping page.
- Material 3 component APIs change between minors; check the installed
  `material3` release notes.
- Navigation 3 is newer and evolving faster than Navigation 2; verify the API
  against the installed version instead of copying from a blog.
- Adaptive layout artifacts have moved between `material3-adaptive`,
  `material3-window-size-class` and related packages; read `libs.versions.toml`.
- Accessibility behavior depends on the TalkBack version and the device, not only
  on app code.
