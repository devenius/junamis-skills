# Sources

Checked on **2026-12-08**. Versions are orientation points; the project's version
catalog is authoritative.

| Topic | Source | Version / fact | Checked |
|---|---|---|---|
| App architecture | https://developer.android.com/topic/architecture | Recommended UI/domain/data layering and unidirectional data flow | 2026-12-08 |
| ViewModel and lifecycle | https://developer.android.com/topic/libraries/architecture/viewmodel | `ViewModel` lifetime, `viewModelScope`, `SavedStateHandle` | 2026-12-08 |
| UI layer and state holders | https://developer.android.com/topic/architecture/ui-layer/state-production | State holder responsibilities and immutability | 2026-12-08 |
| Hilt | https://developer.android.com/training/dependency-injection/hilt-android | `@HiltAndroidApp`, components, scopes, testing | 2026-12-08 |
| Kotlin | https://kotlinlang.org/docs/releases.html | Kotlin 2.5.0 released 2026-12-02 | 2026-12-08 |
| kotlinx.coroutines | https://github.com/Kotlin/kotlinx.coroutines/releases | 1.11.0, published 2026-05-08 | 2026-12-08 |
| AndroidX stable versions | https://developer.android.com/jetpack/androidx/versions/stable-channel | Lifecycle 2.11.1 (2026-11-18) | 2026-12-08 |

## Caveats

- Lifecycle, Hilt, Koin, Navigation and coroutines release independently of
  Kotlin and AGP. Check the resolved versions, not the newest.
- APIs in `lifecycle-runtime-compose` and `lifecycle-viewmodel-compose` differ
  across minors; `collectAsStateWithLifecycle` availability depends on the
  artifact.
- Koin has no official Android Developers page; its project documentation is the
  primary source when a Koin-specific claim is made.
- Code samples here are illustrative patterns, not compiled against a specific
  project; validate against the project's Kotlin and library versions.
