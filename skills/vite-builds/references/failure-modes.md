# Failure modes and recovery

Diagnostics for `vite-builds`. Load when a build fails, produces the wrong artifact, or regresses after an upgrade.

## Diagnose in order

1. **Version.** Vite major, Rolldown vs Rollup, plugin versions, Node version.
2. **Resolved config.** What the project actually merged: framework defaults, conditional branches, CLI flags.
3. **Entry model.** HTML, `input`, `build.lib`, `build.ssr`, workers.
4. **Chunk graph.** Which modules landed in which chunk, and why.
5. **Emitted assets.** The actual file list and manifest.
6. **Runtime.** Load, import, render or execute the artifact.

Do not skip to plugins or cache clearing. Most "mysterious" build failures are a version or config mismatch visible in the first two steps.

## Symptom table

### Build fails with an unknown option

- A guide from Vite ≤7 used a Rollup option name that no longer applies.
- On Vite 8, use `build.rolldownOptions`; `build.rollupOptions` is a deprecated alias.
- Confirm against the Rolldown reference for the installed version, not a blog post.

### Build succeeds but the app is blank

- Check the browser console in the built artifact: a syntax error means the target is too low or a plugin emitted untranspiled code.
- A 404 on a chunk usually means `base` is wrong or the deploy did not upload all files.
- A `vite:preloadError` after redeploy means old HTML referenced deleted chunks; serve HTML with `Cache-Control: no-cache` and handle the event.

### Library import returns `undefined`

- Entry exports were dropped by chunking. Check `preserveEntrySignatures`, `formats` and `fileName`.
- `external`/`globals` mismatch: a peer is bundled or expected as a global that is not provided.
- `package.json` `exports` points at the wrong file or format.
- Test with a real consumer import, not the build log.

### Bundle suddenly larger

- A dependency moved from dynamic to static import, or was duplicated.
- Minification was disabled, a sourcemap became inline, or an asset crossed the inline threshold.
- A plugin started injecting code.
- Compare the chunk table and manifest against the last known-good build; do not guess.

### Duplicate framework copy

- Linked packages or a monorepo hoist produced two copies.
- Fix with `resolve.dedupe` or by aligning peer ranges; splitting chunks does not remove the duplicate.

### SSR build leaks client code

- `build.ssr` not set, or the SSR entry imports the client entry.
- A browser-only dependency needs `ssr.external`/`noExternal` tuning or a guarded import.
- Dev works because `ssrLoadModule` transforms on demand; always test the built entry.

### Sourcemaps point at the wrong place

- Maps and artifact are from different builds, or maps were post-processed.
- Regenerate from a clean build; keep the map next to its artifact; upload hidden maps privately.

### Assets missing after deploy

- `publicDir` files are not hashed; confirm they were copied.
- Imported assets require the full `dist` upload and correct `base`.
- Runtime-built URLs (`new URL(variable, import.meta.url)`) are not statically analyzable and will not be rewritten.

### Upgrade regression

- Bisect Vite and then plugins, keeping the lockfile for each step.
- Read the migration guide for the major (Vite publishes one per major).
- Re-run the artifact checks, not only the build.

## Unsafe shortcuts to refuse

- Raising `chunkSizeWarningLimit` to hide an oversized chunk.
- Publishing public sourcemaps for private code to "debug faster".
- Putting a secret in a `VITE_` variable because it is convenient.
- Deleting a shared cache or `node_modules` as the first response.
- Claiming a bundle is smaller or faster without a recorded before/after.

## Reporting blocked or unverified work

State `blocked` or `unverified`, give the missing evidence (version output, failing artifact, browser, consumer project), and name the smallest next check. Do not present a guess as a measurement.
