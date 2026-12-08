---
name: vite-builds
description: "Use for Vite production output work: build targets, Rolldown options, code splitting and chunking, asset and CSS handling, library packaging, SSR and worker builds, sourcemaps, minification and bundle analysis. Activate when a build is slow, oversized, mis-chunked or broken after a Vite or plugin upgrade, or when you must shape a library or SSR artifact. Covers build configuration and output; defers dev-server setup, env exposure and Vitest to sibling skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vite
  category: web-frontend
  kind: capability
---

# Vite production builds

## Purpose and activation

Outcome: a production build whose target, chunk graph, asset emission, sourcemap policy, minification and (for libraries) package surface are each deliberate, reproducible and verified against the actual output rather than assumed.

Activate this skill when:

- `vite build` output is too large, badly chunked, missing assets or broken after an upgrade.
- You must set or justify `build.target`, a Rolldown option, a chunking strategy or an asset inlining threshold.
- You are packaging a library with `build.lib`, deciding formats, externals and the `package.json` contract.
- You are producing an SSR, SSG or Web Worker build and need to split client and server output.
- You must choose a sourcemap and minification policy for production, staging or a debug build.
- You need to analyze what is actually in the bundle before optimizing.

Do not activate for dev-server, proxy or environment-variable questions (`vite-configuration`), for running tests (`vite-testing`), or for generic frontend performance method with no Vite build involvement.

## When not to use

- **Config file structure, plugins, aliases, `server`/`preview`, `.env` and modes.** Use `vite-configuration`.
- **Vitest configuration, environments, mocking or coverage.** Use `vite-testing`.
- **Broad "set up Vite" or framework-scaffolding decisions.** Use the `vite` family entry.
- **Application performance budgets and measurement method.** Use `performance`; this skill only tunes the Vite build.
- **Publishing, versioning or registry metadata.** Use `nodejs-packaging`; this skill stops at the emitted artifact and its `exports`.
- **Deployment, caching headers or CDN invalidation.** Use `devops-deployment`.
- **Framework-specific build plugins.** Use the matching framework skill; this skill owns the Vite layer only.

## Project discovery

Establish these before changing anything. Record evidence, not memory of "current Vite".

| Area | Evidence to collect |
|---|---|
| Vite version | `vite` in `package.json` and the resolved version (`pnpm why vite`). Vite 8 is Rolldown-powered; Vite ≤7 used Rollup. Check for duplicates or a framework-pinned copy. |
| Config | `vite.config.*`, conditional branches, plugins, `build`, `ssr`, `resolve` and `define`. Read the resolved config with `vite build --debug` where possible. |
| Framework | Is this a plain Vite app, a library, or driven by a framework (Vue, React, Svelte, Nuxt, Astro, SvelteKit)? Frameworks may override `build` options. |
| Entry model | HTML entries, multiple pages (`input`), `build.lib`, `build.ssr`, worker entries. |
| Output consumers | Static host, SSR server, npm package, worker runtime. This determines formats and sourcemap policy. |
| Baseline | Current output size, chunk list, warnings, and the command CI runs. Keep this before/after. |
| Acceptance | The observable test: a size budget, a loadable artifact, a consumer import, an SSR render, a sourcemap that resolves a stack. |

If the Vite major or the framework that owns the build cannot be established, stop before quoting option names and defaults.

## Workflow

1. **State the outcome and the artifact.** Name what ships (app bundle, library package, SSR server bundle, worker) and how success is observed.
2. **Discover and baseline.** Run the existing build unchanged; save the output listing, warnings and timing. Do not tune before you have a baseline.
3. **Classify the task.** Size, correctness (missing or duplicate asset), compatibility (target or format), packaging, SSR split, or diagnosis after an upgrade.
4. **Bound the change.** Confirm the task belongs to this capability. Move dev-server, env and test concerns to their sibling skills.
5. **Choose the smallest lever.** Prefer, in order: fix the import or dependency; adjust target; adjust chunking; adjust assets and inlining; only then add a Rolldown option or plugin.
6. **Make one change.** Keep unrelated refactoring out. Preserve existing library formats, externals and SSR entries unless the task is exactly that.
7. **Rebuild and compare.** Diff the chunk list, sizes, emitted assets and warnings against the baseline. Inspect the artifact, not just the exit code.
8. **Verify behavior.** Load the built app, import the library in a consumer, render the SSR entry, or execute the worker. A green build is not proof the artifact works.
9. **Report.** State the artifact, the before/after evidence, what remains unverified and residual risk.

### Choosing the lever

| Symptom | First check | Then |
|---|---|---|
| Large entry chunk | Which dependencies are in it and whether they are needed at startup | Dynamic import, manual chunking via `build.rolldownOptions.output`, or a lighter dependency |
| Duplicated dependency | `resolve.dedupe`, linked packages, multiple lockfiles | Deduplicate at resolution rather than patching output |
| Missing or inlined assets | `assetsInlineLimit`, `publicDir`, asset import form (`?url`, `?raw`, `?worker`) | Adjust the import or the threshold, not both blindly |
| Old browser breaks | `build.target` and the Vite minimum for native ESM | Lower target only as far as Vite still supports; add a legacy strategy if truly required |
| Library consumers break | `build.lib` formats, `external`, `output.globals`, `package.json` `exports` | Align formats and `exports`; test a real import |
| SSR bundles client code | `build.ssr`, `ssr.external`/`noExternal`, entry split | Separate client and server builds; externalize server-only deps |
| Unreadable production stack | `build.sourcemap` policy | Choose `hidden` for private maps uploaded to an error service |

## Correctness, security and operations

**Correctness**

- Vite 8 bundles with Rolldown, so `build.rolldownOptions` is the current option and `build.rollupOptions` is a deprecated alias. Confirm the major before copying option names from older guides.
- Vite overrides `preserveEntrySignatures`: `false` for client builds, `'strict'` for library builds, `'allow-extension'` for SSR. A custom Rolldown config can change that contract; verify exports survive.
- Default `build.target` is `'baseline-widely-available'`, a moving set pinned per major (Chrome/Edge 111, Firefox 114, Safari/iOS 16.4 for the Vite 8 baseline date). Vite only transforms syntax; it does not polyfill.
- Asset imports are hashed and emitted unless under `assetsInlineLimit` (default 4096 bytes). In library mode inlining is forced, which changes what consumers receive.
- `build.cssCodeSplit` defaults to `true` for apps and `false` in library mode. A shared CSS file can silently move between chunks when split settings change.

**Security**

- Sourcemaps can expose original source and comments. For production, prefer `'hidden'` and upload maps only to a trusted error service; never ship public maps for private code without a decision.
- `import.meta.env` values are statically replaced at build time. A secret placed in a `VITE_`-prefixed variable ends up in the bundle; move it to a server boundary. See `security-secrets`.
- In library mode `process.env.*` is not replaced, while `import.meta.env.*` is. Decide deliberately whether consumers may override runtime values.
- Treat third-party build plugins as dependencies: pin them, check the published artifact and license, and review what they inject into output.
- Do not use production credentials or production data to reproduce a build issue. Build with sandbox credentials.

**Performance and operations**

- Optimize what the baseline shows: total transferred size, the largest chunks, and the critical-path preloads. A smaller total with a larger entry can be worse.
- Keep the build reproducible: lockfile committed, plugins pinned, no network fetches at build time.
- Record Vite, plugin and Node versions with the output. A chunk-graph change after an upgrade is expected; confirm it is understood rather than suppressing the warning.
- Raise `chunkSizeWarningLimit` only after deciding the chunk is legitimately large; otherwise it hides the problem.
- Keep build artifacts out of source control and out of the skill directory.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Stale option name | Rolldown rejects a copied Rollup option | Confirm Vite major; translate to `build.rolldownOptions` and the Rolldown reference |
| Broken library exports | Consumer import returns `undefined` | Check `preserveEntrySignatures`, `formats`, `fileName`, `external` and `exports`; test a real import |
| Double-bundled dependency | Same package in several chunks | Fix resolution/dedupe or externalize; re-inspect the bundle |
| Oversized entry | One chunk dominates | Find the import that pulls it in; dynamic import or split; measure again |
| Target too low or too high | Runtime syntax errors, or needless transforms | Set an explicit target only with a browser-support reason; keep Vite's documented minimum in view |
| Missing asset at runtime | 404 after deploy | Check `base`, `publicDir`, asset import form and whether the file was emitted |
| Sourcemap mismatch | Stack points to wrong line | Regenerate maps from the same build; do not mix maps across builds |
| SSR only works in dev | `server` APIs referenced in the SSR bundle | Externalize or guard; split client and server entries |
| Upgrade regression | Build passes, runtime fails | Bisect Vite and plugins; compare output trees; keep the last known-good lockfile |
| Unverified claim | "Bundle is smaller now" without a diff | Report unverified and name the exact comparison to run |

Diagnose in order: version, resolved config, entry model, chunk graph, emitted assets, then runtime behavior. Do not clear caches or add plugins as a first step.

## Verification and completion criteria

Use the project's real commands. Listing a command does not mean it ran.

```bash
pnpm build                     # or the project's build script
ls -la dist && du -sh dist      # output inventory
node -e "import('./dist/lib.js')" # library smoke import (adjust path)
```

Add a task-specific check: load the built app in a browser, render the SSR entry, execute the worker, or compare the manifest before and after. For sourcemaps, trigger a known error in the artifact and confirm the mapped frame names the original file.

Complete when:

1. The Vite major, framework owner and build command are recorded with evidence.
2. The artifact and its consumer are named, and the baseline is captured.
3. Each changed option has a reason and a measured effect, or is reported as unmeasured.
4. Target, formats, externals, asset policy and sourcemap policy are explicit.
5. The artifact was exercised, not only built, or the gap is stated.
6. Warnings are understood, not merely suppressed.
7. Unverified assumptions and residual risk are listed with the next check.

## Related first-party skills

Load only what the task needs.

- `vite` — family entry for broad or mixed Vite work and for choosing among capabilities.
- `vite-configuration` — config structure, plugins, aliases, `server`/`preview`, env and modes.
- `vite-testing` — Vitest, environments, mocking and coverage.
- `javascript` / `typescript` — language and module mechanics behind tree-shaking, formats and declaration output.
- `frontend` and `frontend-*` — generic UI method; this skill owns only the build layer.
- `performance` — budgets and measurement method beyond the bundler.
- `nodejs-packaging` — package metadata, `exports` and publish contract for the library you build.
- `security-secrets` — keeping secrets out of client bundles.
- `devops-deployment` — what happens to the artifact after it is built.

## External recommendations

None. `catalog/external-skills.yaml` has no Vite-specific external skill, and no bundled configuration is offered. Build behavior is version-specific and a copied config would be an unpinned dependency. First-party fallback: this skill, its references and the official Vite and Rolldown documentation.

## Sources

- Vite 8.4 (vite.dev shows 8.4.2; npm snapshot showed 8.4.1), *Build Options*: `build.target`, `rolldownOptions`, `lib`, `ssr`, `minify`, `sourcemap`, `manifest`, `assetsInlineLimit`. https://vite.dev/config/build-options (opened 2026-12-08).
- Vite 8.4, *Building for Production*: browser compatibility, base path, chunking, library mode, multi-page. https://vite.dev/guide/build (opened 2026-12-08).
- Vite 8.4, *Server-Side Rendering*: client/server builds, `--ssr`, `--ssrManifest`, externals, `ssr.target`. https://vite.dev/guide/ssr (opened 2026-12-08).
- Vite 8.4, *Static Asset Handling*: hashing, inlining, `public`, `?url`/`?raw`/`?worker`. https://vite.dev/guide/assets (opened 2026-12-08).
- Vite changelog: Vite 8.0 merged Rolldown. https://github.com/vitejs/vite/blob/main/packages/vite/CHANGELOG.md (opened 2026-12-08).
- Exact versions and caveats: [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Build pipeline and analysis](references/build-pipeline.md) | Choosing targets, minification, sourcemaps, manifest, or analyzing output. |
| [Chunking and assets](references/chunking-and-assets.md) | Splitting chunks, tuning inlining, or diagnosing emitted assets. |
| [Library and SSR builds](references/library-and-ssr.md) | Packaging a library, emitting declarations, or splitting SSR/worker output. |
| [Failure modes](references/failure-modes.md) | A build is broken, oversized, mis-chunked or regressed after upgrade. |
| [Sources](references/sources.md) | Checking which Vite/Rolldown version or page supports a claim. |
