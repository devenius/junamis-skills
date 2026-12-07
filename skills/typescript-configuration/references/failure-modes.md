# TypeScript configuration failure modes

## When to load this reference

Load when a type-check passes but a consumer fails, declarations resolve incorrectly, a build is stale or slow, or ESM and CommonJS outputs disagree.

## Symptom → layer → diagnosis → fix

### “Cannot find module” only in CI or the editor

**Layer:** compiler version, config selection or generated files.

**Diagnose.**

```bash
pnpm exec tsc --version
pnpm exec tsc -p tsconfig.json --noEmit --traceResolution
```

Compare the compiler version and the config path used by CI and the editor. Check that generated files and workspace links exist. `--traceResolution` reports the exact paths tried.

**Fix.** Pin the compiler, make CI run the same config, generate required artifacts before checking. Do not add `paths` to paper over a missing workspace link.

### Declarations exist but the consumer sees `any` or cannot resolve a subpath

**Layer:** package `types`/`exports` versus emitted paths.

**Diagnose.** Pack the artifact and inspect it; do not inspect `dist/` alone.

```bash
pnpm pack
npm pack --dry-run
tar -tf <tarball>
```

**Fix.** Align `rootDir`/`outDir` with `exports`; add the missing `types` condition; ensure every public subpath is listed. Re-run the consumer fixture against the installed tarball.

### Output lands under `dist/src/`

**Layer:** `rootDir`.

**Fix.** Set `"rootDir": "src"` explicitly and rebuild clean. TypeScript 6.0 defaults `rootDir` to the config directory; relying on inference from 5.x changes the output layout.

### Path alias works in `tsc`, crashes at runtime

**Layer:** `paths` versus the runtime resolver.

**Diagnose.** Compare the emitted JavaScript specifier with the runtime's resolution. `paths` does not rewrite emit.

**Fix.** Add the same alias to the bundler/runtime, use package `imports`, or remove aliases from published code. Libraries should not ship `paths`-only imports.

### `moduleResolution: "bundler"` library fails for Node consumers

**Layer:** resolution mode.

**Diagnose.** Compile the packed artifact under `module: "nodenext"`. Look for extensionless relative imports in declarations.

**Fix.** Use `nodenext` for the published build, or bundle and test declarations under `nodenext`. A Node consumer cannot resolve what only a bundler accepts.

### ESM and CJS outputs have different class identity or state

**Layer:** dual-package hazard.

**Diagnose.** Import the same export through both modes in one process and compare identity; check whether each output loads a separate module instance.

**Fix.** Prefer one implementation with thin format wrappers, or publish ESM-only with a documented stance. Test both modes if both are claimed. A single `tsc` compilation does not check both outputs.

### Project reference reuses stale output

**Layer:** build graph or build info.

**Diagnose.**

```bash
pnpm exec tsc -b --dry
pnpm exec tsc -b --verbose
```

**Fix.** Correct the reference order, remove cycles, clear build info in CI, or run `tsc -b --clean` for outputs you own. `--force` is a diagnostic, not a routine fix.

### Build is slow but the code is small

**Layer:** program size or library checking.

**Diagnose.** Run `tsc --extendedDiagnostics` and compare file/type counts and check time. Look for an over-broad `include`, a broad `types` list, duplicated lib checks or a large generated file.

**Fix.** Narrow `include` and `types`, split test and build configs, use `incremental`, and measure `skipLibCheck` as a trade-off. Do not disable checks globally without recording the exception.

### `types` change hides `process`, `describe` or framework globals

**Layer:** global type acquisition.

**Diagnose.** Read the effective `types` array and the installed `@types` packages. TypeScript 6.0 defaults `types` to `[]`.

**Fix.** Add the narrow list the project needs (`["node"]`, the test runner, the framework) instead of `["*"]` unless there is a measured reason.

### `exactOptionalPropertyTypes` breaks object construction

**Layer:** optional-property semantics.

**Diagnose.** Find assignments of `undefined` to optional properties and distinguish “absent” from “present but undefined”.

**Fix.** Add `| undefined` where the value may be present, omit the property where absence is intended, or model the state as a discriminated union.

### `verbatimModuleSyntax` rejects a mixed import

**Layer:** module syntax and emit.

**Diagnose.** Look for value imports used only as types, or `export =` in an ESM file.

**Fix.** Split type-only imports, use `import type`, and align the emitter's module kind with the compiler's. Do not disable the flag if the emitter relies on per-file semantics.

### Publishing source or secrets

**Layer:** `files`, `exports` or `prepack`.

**Diagnose.** `npm pack --dry-run` and the actual tarball file list. Search for `src/`, tests, `.env`, credentials and unexpected source maps.

**Fix.** Narrow `files`, add a pack assertion in CI, and review source-map content. Do not rely on `.npmignore` alone when `files` is present.

## Reporting blocked work

State which compiler version, config and consumer mode were exercised, and which were not. If the package cannot be packed or installed in a clean fixture, the public contract is `unverified`, regardless of a green workspace type-check. Report the missing artifact or access rather than inferring success.

## Sources

- TypeScript TSConfig reference, checked 2026-12-07.
- TypeScript 6.0 release notes, checked 2026-12-07.
- TypeScript Modules Reference, checked 2026-12-07.
- TypeScript “Project References”, checked 2026-12-07.
- Node.js v26.14.0 “Modules: Packages”, checked 2026-12-07.
