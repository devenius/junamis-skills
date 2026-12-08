# Sources

Checked on **2026-12-08**. Policy dates and tool versions change; verify before a
release.

| Topic | Source | Version / fact | Checked |
|---|---|---|---|
| Signing | https://developer.android.com/studio/publish/app-signing | Upload key vs app signing key; Play App Signing required for AAB | 2026-12-08 |
| App Bundles | https://developer.android.com/guide/app-bundle | AAB is a publishing format; Play generates per-device APKs | 2026-12-08 |
| Play App Signing | https://support.google.com/googleplay/android-developer/answer/9842756 | Key management, upload-key reset, key upgrade | 2026-12-08 |
| Target API policy | https://developer.android.com/google/play/requirements/target-sdk | API 36+ now; API 37 from 2027-08-31; existing apps API 35+ | 2026-12-08 |
| AGP | https://developer.android.com/build/releases/gradle-plugin | AGP 9.5.0 (October 2026), latest 9.5.3; Gradle 9.6.0; JDK 17 | 2026-12-08 |
| Build configuration | https://developer.android.com/build | Build types, flavors, signing configs, variant API | 2026-12-08 |
| Android platform | https://developer.android.com/about/versions/17 | Android 17 = API 37 | 2026-12-08 |

## Caveats

- Play Console behavior (managed publishing, rollout controls, review times,
  testing requirements) changes often and is not fully documented on public
  pages. The console at the time of release is authoritative.
- `bundletool` and `apksigner` versions are independent of AGP; record the
  versions you actually used.
- Rollback semantics are a Play policy fact: a store cannot downgrade an
  installed app. Design fix-forward.
- Signing-key custody is an organizational control; this skill describes the
  model, not your organization's secret storage.
