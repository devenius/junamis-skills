# Sources

All sources checked on **2026-12-08** unless noted. Versions are orientation
points for that date; the project's own build files are authoritative.

| Topic | Source | Version / fact recorded | Checked |
|---|---|---|---|
| Android platform and API levels | https://developer.android.com/about/versions/17 | Android 17 = API 37; stable 2026-06-16; QPR1 (37.1) 2026-09-15; QPR2 (37.2) 2026-11-10 | 2026-12-08 |
| Play target API requirement | https://developer.android.com/google/play/requirements/target-sdk | New apps/updates: API 36+ from 2026-08-31 (extension to 2026-11-01); API 37 from 2027-08-31; existing apps API 35+ for availability | 2026-12-08 |
| AGP release notes | https://developer.android.com/build/releases/gradle-plugin | AGP 9.5.0 (October 2026), latest stable 9.5.3; Gradle 9.6.0, JDK 17, Build Tools 36.0.0, max API 37 | 2026-12-08 |
| AGP/Studio compatibility | https://developer.android.com/build/releases/about-agp | AGP 9.5 ↔ Android Studio Rabbit 2 (2026.2.2); compatibility table | 2026-12-08 |
| Kotlin releases | https://kotlinlang.org/docs/releases.html | Kotlin 2.5.0 released 2026-12-02; 2.4.21 previous; 2.4 support ends 2027-12-03 | 2026-12-08 |
| Compose BOM | https://developer.android.com/develop/ui/compose/bom | Compose BOM 2026.11.01 | 2026-12-08 |
| Compose release notes | https://developer.android.com/jetpack/androidx/releases/compose | Compose core 1.13.1 (2026-12-02); Material3 1.5.0 | 2026-12-08 |
| AndroidX stable versions | https://developer.android.com/jetpack/androidx/versions/stable-channel | Lifecycle 2.11.1; Navigation3 1.2.2; WorkManager 2.12.0; Room 2.8.5; DataStore 1.3.0 | 2026-12-08 |
| kotlinx.coroutines | https://github.com/Kotlin/kotlinx.coroutines/releases | 1.11.0 (published 2026-05-08) | 2026-12-08 |

## Version caveats

- Android SDK, AndroidX, Compose, Kotlin and AGP release independently. A
  combination that is individually current can still be incompatible.
- Minor SDK levels (36.1, 37.1, 37.2) cannot be targeted; `targetSdk` stays an
  integer major level, while `compileSdk` may name a minor level.
- Compose BOM versions name a year, month and sequence, not semantic versions.
  Read the BOM mapping page rather than inferring library versions.
- This table was assembled from search results and opened pages; if a URL moves,
  the Android Developers site search and the project lockfiles remain the
  fallback.
