---
name: typescript-configuration
description: "Make the TypeScript compiler contract deliberate: choose strictness, module resolution, target/lib, declaration output and project references that match the real runtime and the published package. Use when enabling strict flags, fixing NodeNext or bundler resolution, shipping declarations, setting up tsc -b, or proving that a packed artifact type-checks for consumers."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: typescript
  category: languages
  kind: capability
---

# TypeScript configuration

## Purpose and activation

This skill owns the compiler and build contract: which files are checked, how strictly, how specifiers resolve, what is emitted, how declarations describe the public API, and how multiple projects build in order. It turns "it compiles in my editor" into "a consumer can install, import and type-check the artifact".

Activate it when:

- `strict` or a stricter flag must be adopted without a flag-day rewrite.
- A monorepo rebuilds everything, or project references and `tsc -b` need to be set up.
- Declarations resolve inside the repository but not for a consumer using `NodeNext` or `bundler`.
- `tsc --noEmit` passes while the published package is missing subpath types or ships source.
- A package targets ESM and CommonJS and the compiler emits the wrong shape.
- `target`, `lib`, `types` or `moduleResolution` no longer matches the supported runtime.

The outcome is a named consumer contract, a compiler version pinned by the project, one change at a time tied to a defect, and a packed-artifact consumer test.

## When not to use

- Designing unions, generics or inference belongs to `typescript-type-system`.
- Runtime validation, DTOs and serialization belong to `typescript-contracts`.
- The package `exports` map, dual-package strategy and dependency resolution belong to `nodejs-packaging`; this skill owns the TypeScript side and the consumer type test.
- Lockfile, workspace and registry behaviour belongs to `package-managers-javascript` (planned).
- Bundler dev-server or asset configuration belongs to the detected bundler skill.
- Build orchestration beyond `tsc -b` belongs to `monorepo-builds` (planned) or the project's build tool.

## Project discovery

Record these before changing a flag:

1. **Compiler.** Run the project's compiler, not the editor's: `pnpm exec tsc --version`. Read the pinned dependency and the lockfile entry.
2. **Every config.** List root, package, build, test, fixture and solution configs; read what each extends and which one CI runs.
3. **Package contract.** Read `package.json` `type`, `main`, `types`, `exports`, `files` and the build scripts.
4. **Runtime and consumers.** Node version(s), browser matrix, bundler, test runner, and whether consumers use `import`, `require`, `NodeNext`, `bundler` or a mix.
5. **Artifact shape.** Is this an application, a published library, or both? Are internal packages built or consumed from source?
6. **Baseline.** Run the exact type-check and build commands and record the current error count and emitted files before editing.
7. **Acceptance criteria.** Which consumer modes must type-check, which files may ship, and which flags are non-negotiable.

```bash
pnpm exec tsc --version
find . -name 'tsconfig*.json' -not -path '*/node_modules/*' -maxdepth 4
node -p "JSON.stringify({type:require('./package.json').type,main:require('./package.json').main,types:require('./package.json').types,exports:require('./package.json').exports,files:require('./package.json').files},null,2)"
pnpm exec tsc -p tsconfig.json --noEmit
```

## Workflow

1. **Write the consumer contract.** One paragraph: who installs or runs the output, with which module mode, on which runtime, and which public entry points exist. A config change without this is guesswork.
2. **Reproduce with the real compiler and config.** Diagnose from `tsc` output, not editor squiggles. If the error disappears under a different compiler, that mismatch is the first finding.
3. **Change one layer at a time.** Separate type checking, emit, resolution and build graph. For strictness, start with leaf modules, fix them, then ratchet the boundary outward.
4. **Separate check from emit where useful.** A no-emit config gives fast feedback; a build config adds declarations and output. Extend a shared base instead of duplicating options.
5. **Match resolution to the host.** `nodenext` for Node output, `bundler` when a bundler owns resolution. Do not use `bundler` for a published library unless the declarations are also proven under a Node consumer.
6. **Make the declaration entry explicit.** Align `rootDir`, `outDir`, `declaration`, the package `types`/`exports` paths and the actual packed file list.
7. **Build the graph with `tsc -b`.** Use `composite` and `references` for real project boundaries, not as a workaround for one large program.
8. **Test the packed artifact.** Pack, install into a clean fixture, and compile a consumer file under the consumer's mode. This is the only convincing test of the public shape.
9. **Report.** Compiler version, config diff, errors resolved, artifact inspection result, consumer modes tested and any mode still untested.

### A conservative Node library base

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "useUnknownInCatchVariables": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "module": "nodenext",
    "target": "es2022",
    "lib": ["es2022"],
    "types": ["node"],
    "skipLibCheck": true
  }
}
```

`skipLibCheck` is a speed trade-off, not a correctness guarantee. Keep it only with a documented reason and a periodic full check. On TypeScript 6.0, `strict`, `module`, `target`, `types`, `rootDir` and `noUncheckedSideEffectImports` have new defaults; a 5.x project must set them explicitly, and a 6.x project should still state the ones its consumers depend on.

### Build and consumer configs

```json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "rootDir": "src",
    "outDir": "dist",
    "noEmit": false
  },
  "include": ["src/**/*.ts"],
  "exclude": ["dist", "node_modules", "test"]
}
```

```json
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": false
  },
  "include": ["consumer.ts"]
}
```

The consumer imports only the installed package name and its exported subpaths. It never imports `src/`, and it runs after packing and installing, not against the workspace symlink.

### Project references

```json
{
  "files": [],
  "references": [{ "path": "./packages/core" }, { "path": "./packages/api" }]
}
```

Each referenced project sets `composite: true` and `declaration: true`; `tsc -b` builds dependencies in order and treats emitted errors as fatal for the build. Use `tsc -b --dry` to inspect the plan and `tsc -b --clean` only for generated output you own.

### Decision points

| Decision | Choose when | Trade-off |
|---|---|---|
| `nodenext` vs `bundler` | Output runs in Node vs a bundler owns resolution | `bundler` permits extensionless specifiers that Node rejects |
| `strict` now vs staged | Small codebase vs large legacy tree | Staged adoption needs a ratchet, not a permanent exclude list |
| `noUncheckedIndexedAccess` | Indexed access is common and can be absent | Many real fixes; catches undefined reads |
| `exactOptionalPropertyTypes` | Absent and `undefined` differ in the domain | Requires explicit `\| undefined` where the value may be present |
| `paths` vs workspace packages | Bundler-only convenience vs real package resolution | `paths` does not affect emit and breaks published consumers |
| One implementation vs dual emit | ESM-only is acceptable | Dual emit leaves one output unchecked per single compilation |
| `isolatedDeclarations` vs ordinary emit | Declaration emit must be per-file and fast | Requires explicit types on exported APIs |

## Correctness, safety and operations

- **Correctness.** `target` changes emit; `lib` changes available type declarations. Neither polyfills the runtime. Confirm the actual runtime API exists. `types` controls global declarations; an empty or narrow list can hide `process`, `describe` or `Bun` until CI fails.
- **Security.** Never disable a check on an authorization or parsing module to make the build pass. Never publish `src`, tests, `.env` files, source maps with embedded secrets, or an over-broad `files` glob. Inspect the tarball, not just the config.
- **Performance.** Use `incremental`/`tsBuildInfoFile` and narrow `include`. Read `--extendedDiagnostics` before guessing. A `skipLibCheck` change must be measured against a clean and an incremental build.
- **Maintainability.** One shared base, one build config, one consumer fixture. Name configs by role (`tsconfig.check.json`, `tsconfig.build.json`), and keep package-specific paths out of shared guidance.
- **Operations.** `tsc -b` acts as if `noEmitOnError` is on, so a failed dependency stops the graph. Cache build info keyed to the lockfile and config, and rebuild from clean when the cache is suspect. Fail the pipeline on declaration errors before publish.
- **Version-dependent.** TypeScript 6.0 deprecates or removes `baseUrl`, `moduleResolution: node10`, `target: es5`, `amd`/`umd`/`system` module values, `outFile` and `esModuleInterop: false`; `ignoreDeprecations: "6.0"` only postpones migration, and the 7.0 native port is documented to remove them. Check the installed minor before using a flag or a default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Editor/CI compiler mismatch | Errors differ between editor and pipeline | Pin the compiler in the workspace; run it in CI |
| Declaration path mismatch | `dist/index.d.ts` exists but the package points elsewhere, or output lands under `dist/src/` | Align `rootDir`/`outDir` with `types`/`exports`; inspect the tarball |
| Path alias works only in `tsc` | Runtime cannot resolve the import | Add the runtime resolver or remove aliases from published code |
| `bundler` on a library | Node consumers cannot follow declarations | Compile and test the packed artifact under `nodenext` |
| Dual-package hazard | ESM and CJS expose different class identities or state | Single implementation with wrappers, or an ESM-only stance; test both |
| Stale project-reference build | Old output reused after a dependency change | Fix the graph; `tsc -b --clean` or clear build info in CI |
| Over-broad `include` or `files` | Tests or source are emitted or published | Split configs by role; narrow `files`; assert the packed allowlist in CI |
| `skipLibCheck` hides a break | Consumer fails on a dependency's types | Run a periodic full check; record the exception |

Report blocked or unverified work explicitly: which consumer mode was not compiled, which artifact was not packed, and what access is missing. Never claim a check passed that was not run.

## Verification and completion criteria

```bash
pnpm exec tsc -p tsconfig.json --noEmit
pnpm exec tsc -b
pnpm pack
npm pack --dry-run
pnpm exec tsc -p test/consumer/tsconfig.json
```

`npm pack --dry-run` lists the would-be tarball; confirm the entry, every public subpath, declarations and only intended files. Then install the actual tarball into a clean fixture and compile the consumer there.

Complete when:

1. The consumer contract is written and names every module mode that must work.
2. Each config change is tied to a defect, a consumer mode or a measured build problem.
3. The pinned compiler runs the chosen config and the baseline error count is recorded.
4. The packed artifact is installed into a clean fixture and type-checks under the consumer's resolution mode.
5. Strictness changes are ratcheted or reversible, with an owner for remaining exceptions; no safety check is disabled merely to make the build pass, and untested modes or unverified artifact claims are listed as such.

## Related first-party skills

The TypeScript family and its three children are ready; adjacent framework and testing skills may still be planned. Apply this skill's method and record the gap when a named related skill is unavailable.

- `typescript` — parent. Load when type design, runtime contracts and build all need coordination.
- `typescript-type-system` — sibling. Load when stricter flags expose modelling errors that need redesign.
- `typescript-contracts` — sibling. Load when declaration types must match runtime-validated payloads.
- `javascript`, `javascript-language`, `nodejs` — runtime semantics behind `module`/`target` choices.
- `nodejs-packaging` — `exports`, dual ESM/CJS strategy and dependency resolution; `package-managers-javascript` (planned) — workspaces and lockfiles.
- `monorepo-builds` (planned) — build orchestration beyond `tsc -b`; `devops-ci-cd` (planned) — caching and pipeline ordering; `software-engineering` — staged migration and review discipline.
- `security-secrets` (planned) — when published files or source maps could expose secrets.

Load only what the task needs; this capability does not require the whole family.

## External recommendations

None. The TypeScript `tsconfig` reference, module reference and release notes are authoritative; the installed compiler and the packed artifact decide. Do not bundle a third-party "TS config" skill.

## Sources

- TypeScript TSConfig reference — https://www.typescriptlang.org/tsconfig/, checked 2026-12-07: flag semantics, defaults, `module`, `moduleResolution`, declaration and project options.
- TypeScript 6.0 release notes — https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html, checked 2026-12-07: new defaults, deprecations and the 7.0 transition.
- TypeScript Modules Reference and “Choosing Compiler Options” — https://www.typescriptlang.org/docs/handbook/modules/reference.html and https://www.typescriptlang.org/docs/handbook/modules/guides/choosing-compiler-options.html, the latter last updated 2026-12-04; checked 2026-12-07: resolution modes, format detection, app/library settings and dual-emit caveats.
- TypeScript “Project References” — https://www.typescriptlang.org/docs/handbook/project-references.html, last updated 2026-12-04; checked 2026-12-07: `composite`, `tsc -b`, build ordering and caveats.
- Node.js v26.14.0 “Modules: Packages” — https://nodejs.org/api/packages.html, checked 2026-12-07: `type`, `exports`, `imports`, conditions and encapsulation.
- Repository guidance `docs/authoring.md`, `docs/composition.md`, and `.build/research/typescript-legacy.md` (v1.2.0 runbook), read 2026-12-07: required sections and preserved strictness/declaration/consumer-fixture rules.

Record the exact compiler version and every command run when applying this skill.

## Reference map

| File | Load when |
|---|---|
| [Implementation](references/implementation.md) | You need the flag migration table, resolution decision tree, project-reference layout or consumer-fixture recipe. |
| [Failure modes](references/failure-modes.md) | A declaration, resolution, stale-build or dual-package symptom needs diagnosis and a safe fix. |
| [Sources](references/sources.md) | You need the full source list, versions, dates and what was actually verified. |
