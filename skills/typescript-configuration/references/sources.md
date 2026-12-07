# TypeScript configuration sources

## When to load this reference

Load when you need the exact source, version or date behind a compiler-option claim, or when revisiting advice for a newer TypeScript or Node release.

## Primary sources checked

| Source | Version / date | Used for |
|---|---|---|
| TypeScript TSConfig reference — https://www.typescriptlang.org/tsconfig/ | Checked 2026-12-07; docs cover TypeScript 6.0 | Flag semantics, defaults, `module`, `moduleResolution`, declaration and project options |
| TypeScript 6.0 release notes — https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html | Checked 2026-12-07 | New defaults (`strict`, `module`, `target`, `types`, `rootDir`, `noUncheckedSideEffectImports`), deprecations and the 7.0 transition |
| TypeScript Modules Reference — https://www.typescriptlang.org/docs/handbook/modules/reference.html | Checked 2026-12-07 | `node16`/`node18`/`node20`/`nodenext`, `bundler`, `preserve`, format detection, `exports` matching, extension substitution |
| TypeScript “Choosing Compiler Options” — https://www.typescriptlang.org/docs/handbook/modules/guides/choosing-compiler-options.html | Last updated 2026-12-04; checked 2026-12-07 | App versus library settings, bundler caveats, dual-emit limitations |
| TypeScript “Project References” — https://www.typescriptlang.org/docs/handbook/project-references.html | Last updated 2026-12-04; checked 2026-12-07 | `composite`, `tsc -b`, build ordering, solution config, caveats |
| Node.js “Modules: Packages” — https://nodejs.org/api/packages.html | Node.js v26.14.0; checked 2026-12-07 | `type`, `exports`, `imports`, conditions, encapsulation, dual-package background |
| `.build/research/typescript-legacy.md` — repository research note | v1.2.0 runbook; read 2026-12-07 | Preserved strict flags, NodeNext, separate check/build configs, declaration entry and consumer fixture |

## Specific claims and their basis

- **TypeScript 6.0 defaults.** The 6.0 release notes list `strict: true`, `module: esnext`, a current-year `target` (currently `es2025`), `types: []`, `rootDir: "."` and `noUncheckedSideEffectImports: true`. Verify these against the installed compiler before applying; 5.x projects have different defaults.
- **Deprecations.** The same notes list `baseUrl`, `moduleResolution: node10`, `target: es5`, `downlevelIteration`, `amd`/`umd`/`systemjs`/`none` module values, `outFile` (removed), `esModuleInterop: false`, `allowSyntheticDefaultImports: false`, `alwaysStrict: false`, legacy `module` namespace syntax, `asserts` import syntax and `no-default-lib`. `ignoreDeprecations: "6.0"` postpones the error; 7.0 is documented as removing the options.
- **Node modes.** The Modules Reference states that `node16`, `node18`, `node20` and `nodenext` are the appropriate `module` modes for code that runs in Node, that `nodenext` follows current Node behavior, and that `node18`/`node20` pin fixed behavior. `module: nodenext` implies `moduleResolution: nodenext`, `target: esnext` and `esModuleInterop`.
- **Bundler mode.** The reference states `bundler` supports `exports`/`imports` but does not require extensions, and that `module: preserve` implies `moduleResolution: bundler`. It also warns that `bundler` resolution can allow specifiers Node cannot use.
- **Paths.** The reference states `paths` does not affect emit and should not be used for published libraries or monorepo packages; prefer workspace links or package `imports`.
- **Project references.** The Project References page states referenced projects need `composite`, `composite` implies `declaration` and a default `rootDir`, and `tsc -b` builds in dependency order and behaves as if `noEmitOnError` is on.
- **`rootDir` change.** The 6.0 notes state that `rootDir` now defaults to the config directory and that projects with deeper source trees must set it explicitly to avoid `dist/src/...`.
- **Node package resolution.** Node v26 documentation defines `type`, `exports`, `imports`, conditional order, subpath encapsulation and the `types` community condition.

## Version rules

- Read the compiler version with `pnpm exec tsc --version` or `./node_modules/.bin/tsc -v`; read the language version from the lockfile.
- Read the Node version from `engines`, CI and the deployed runtime. Do not assume the documentation's latest version is the project's version.
- A flag's availability and default are version-dependent. Check the installed minor and the release notes before using `node20`, `preserve`, `isolatedDeclarations`, `erasableSyntaxOnly` or a 6.0 default.
- Do not make claims about native-port (`7.x`) timing or behavior beyond what the 6.0 notes state.

## What was not verified

- No project was compiled for this revision; the commands in the skill are the required evidence, not recorded passes.
- No package was packed or installed into a fixture. Consumer-test guidance describes the procedure and acceptance criteria; it is not a claim that a specific package passes.
- TypeScript 7 native-port behavior was not exercised. Advice is limited to the documented 6.0 deprecation path.
