# Expo architecture failure modes

## When to load this reference

Load when a structural Expo symptom appears: a native build that disagrees with the JavaScript, a prebuild that changes files, a duplicated dependency, a route that resolves unexpectedly or an upgrade that cannot be attributed.

## Symptom-to-cause table

| Symptom | Likely cause | First check | Recovery |
|---|---|---|---|
| Works in Expo Go, fails in a build | Custom native module or config plugin absent from Expo Go | `expo-dev-client` presence, native dependency list | Create a development build and retest |
| Native build fails after adding a library | Version incompatible with the installed React Native | Library peer range and `expo install --check` | Use the Expo-recommended version or defer the library |
| `ios/`/`android/` reverts after prebuild | Edits made in generated folders | Git status and prebuild config | Move change to app config or plugin, or own native folders |
| Permission or entitlement duplicated | Non-idempotent plugin or two plugins touching one key | `expo config --type introspect`, run prebuild twice | Make plugin conditional or reorder |
| Hooks fail with "invalid hook call" | Duplicate React copies | `pnpm why react` / equivalent | Align versions and resolution |
| Native module linked twice | Duplicate package in workspace | Package-manager `why` and autolinking output | Deduplicate at the root |
| Metro cannot find workspace source | Missing/incorrect monorepo resolution | `metro.config.*`, workspace globs, `tsconfig` paths | Fix resolution centrally, clear cache |
| Update applies but crashes | Runtime version does not reflect native change | `runtimeVersion`, binary native surface | New binary and runtime; do not republish |
| Deep link opens the wrong screen | Ambiguous route or catch-all ordering | Route manifest and link paths | Rename/reorder routes; test cold start |
| Production build uses staging host | Config variant mapping is implicit | Public config output, EAS profile env | Make environment mapping explicit and rebuild |

## Triage sequence

1. Reproduce on the unmodified tree and record the exact command, SDK and mode.
2. Decide whether the failure is JavaScript, config, native code, workspace resolution or release configuration.
3. Inspect resolved config before changing code: `npx expo config --type public` and `--type introspect`.
4. Run `npx expo install --check` and `npx expo-doctor`; do not skip to manual version edits.
5. For native failures, read the first native error, not the last JavaScript stack line.
6. For upgrade failures, reduce to one SDK step and one dependency change.
7. If evidence is missing, report blocked with the smallest missing fact.

## Anti-patterns

- Bumping a native library to "latest" to make a build pass.
- Deleting the lockfile to "reset" a workspace.
- Adding a Metro override before declaring the missing dependency.
- Treating `tsc` success as a native build.
- Publishing an OTA update to compensate for a native regression.
- Editing another contributor's generated native project without ownership.

## Sources

- Expo, *Work with monorepos* (modified 2026-11-17): duplicate dependency consequences and resolution. Accessed 2026-12-08.
- Expo, *Introduction to config plugins* (modified 2026-09-17): prebuild and mod behavior. Accessed 2026-12-08.
- Expo, *Expo CLI* (modified 2026-12-01): install/config/doctor commands. Accessed 2026-12-08.
- Expo, *Runtime versions and updates* (modified 2026-11-02): incompatible-update failure and recovery. Accessed 2026-12-08.
- Expo, *Introduction to development builds* (modified 2026-11-02): Expo Go limits and rebuild triggers. Accessed 2026-12-08.
