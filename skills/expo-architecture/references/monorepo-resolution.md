# Monorepo resolution

## When to load this reference

Load when an Expo app lives in a workspace and Metro cannot resolve a package, React or React Native is duplicated, a native module is linked twice, or EAS builds from the wrong project root.

## What Expo handles automatically

Expo's Metro config has built-in monorepo support for Bun, npm, pnpm and Yarn workspaces. From SDK 52, manual `watchFolders`, `resolver.nodeModulesPath`, `resolver.extraNodeModules` and `resolver.disableHierarchicalLookup` changes should be removed from `metro.config.js` when using `expo/metro-config`.

From SDK 54, isolated dependencies are supported; not every React Native library is compatible. From SDK 55, `experiments.autolinkingModuleResolution` is documented as enabled automatically for apps in monorepos, aligning Metro's resolution with native autolinking.

## Diagnosis order

1. **Confirm the workspace layout.** Root `package.json` `workspaces` or `pnpm-workspace.yaml`, app location, shared packages.
2. **Confirm one React and one React Native.** Use `npm why`, `yarn why`, `pnpm why --depth=10` or `bun pm why`. Duplicate React breaks hooks; duplicate React Native is unsupported.
3. **Check native duplication.** A native module may exist only once in a build. Compare Metro resolution with native autolinking.
4. **Check the install strategy.** Isolated installs are stricter; a package may rely on a transitive dependency it never declared.
5. **Check TypeScript paths.** `tsconfig` paths must agree with Metro resolution, or the editor and bundler disagree.
6. **Check the EAS project root.** The app directory, not the repository root, must contain the project `package.json` and app config unless the build is configured otherwise.

## Fixes, from least to most invasive

| Fix | When appropriate |
|---|---|
| Declare the missing dependency in the app/package that imports it | Isolated install exposed an undeclared dependency |
| Align React/React Native versions across workspaces | Duplicate major or patch versions |
| Use a workspace protocol (`workspace:*`) for internal packages | The app must use the local package, not a published same-name package |
| Add a resolution/override for a peer dependency | A third-party peer range lags the project's React version |
| Switch pnpm `nodeLinker` to `hoisted` | A library is incompatible with isolated installs; record it as debt |
| Add or adjust Metro resolution | A genuine non-standard layout, not a substitute for declaring dependencies |

Never fix resolution by copying `node_modules` into the app or by committing a second lockfile.

## Verification

```bash
pnpm why react react-native
pnpm install --frozen-lockfile
npx expo start --clear
npx expo-doctor
npx expo export --platform all
```

Then build a development client and confirm the shared package, native module and deep link still work. A clean install plus export is the minimum; a native build is the proof.

## Sources

- Expo, *Work with monorepos* (modified 2026-11-17): automatic Metro support, isolated dependencies, duplicate native packages, autolinking resolution. Accessed 2026-12-08.
- Expo, *Expo CLI* (modified 2026-12-01): cache clearing and install commands. Accessed 2026-12-08.
- Expo, *Expo SDK reference* (v58.0.0, modified 2026-09-17): SDK/React Native pairing. Accessed 2026-12-08.
