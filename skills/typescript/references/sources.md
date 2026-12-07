# TypeScript sources and version evidence

## When to load this reference

Load this when recording where a TypeScript claim came from, checking a compiler or option version, or deciding whether a statement is stable documentation or version-dependent behaviour.

## Primary sources

| Source | URL | What it supports | Version/date |
|---|---|---|---|
| TypeScript Handbook | https://www.typescriptlang.org/docs/handbook/intro.html | Type system, narrowing, generics, type manipulation, modules, declaration files | Site last updated 2026-12-04; accessed 2026-12-07 |
| Everyday Types | https://www.typescriptlang.org/docs/handbook/2/everyday-types.html | Unions, optional properties, `any`/`unknown`, type assertions | Accessed 2026-12-07 |
| Narrowing | https://www.typescriptlang.org/docs/handbook/2/narrowing.html | Type guards, predicates, assertion functions, exhaustiveness | Accessed 2026-12-07 |
| Creating Types from Types | https://www.typescriptlang.org/docs/handbook/2/types-from-types.html | Generics, `keyof`, indexed access, conditional, mapped and template-literal types | Accessed 2026-12-07 |
| Utility Types | https://www.typescriptlang.org/docs/handbook/utility-types.html | `Partial`, `Required`, `Pick`, `Omit`, `Record`, `Exclude`, `Extract`, `NonNullable`, `ReturnType`, `Parameters`, `Awaited` | Accessed 2026-12-07 |
| TSConfig Reference | https://www.typescriptlang.org/tsconfig/ | `strict`, `module`, `moduleResolution`, `target`, `lib`, `declaration`, `verbatimModuleSyntax`, `isolatedModules`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `erasableSyntaxOnly` | Accessed 2026-12-07 |
| `tsc` CLI options | https://www.typescriptlang.org/docs/handbook/compiler-options.html | `--noEmit`, `--showConfig`, `-b`, `--extendedDiagnostics` | Accessed 2026-12-07 |
| Module theory | https://www.typescriptlang.org/docs/handbook/modules/theory.html | What the compiler resolves and what the runtime resolves | Accessed 2026-12-07 |
| Module reference | https://www.typescriptlang.org/docs/handbook/modules/reference.html | `module`/`moduleResolution` behaviour and `exports` conditions | Accessed 2026-12-07 |
| Choosing compiler options | https://www.typescriptlang.org/docs/handbook/modules/guides/choosing-compiler-options.html | Matching compiler options to bundler, Node or preserved ESM output | Accessed 2026-12-07 |
| Declaration files | https://www.typescriptlang.org/docs/handbook/declaration-files/introduction.html | Authoring, publishing and consuming `.d.ts` files | Accessed 2026-12-07 |
| Project references | https://www.typescriptlang.org/docs/handbook/project-references.html | `composite`, `references`, `tsc -b` | Accessed 2026-12-07 |
| TypeScript 6.0 release notes | https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html | Default changes, deprecations, preparation for 7.0 | Accessed 2026-12-07 |
| TypeScript 5.8 release notes | https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html | `erasableSyntaxOnly`, type-stripping constraints | Site last updated 2026-12-04; accessed 2026-12-07 |
| TypeScript 5.4 release notes | https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-4.html | `NoInfer`, preserved narrowing in closures | Accessed 2026-12-07 |
| TypeScript 5.0 release notes | https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html | `const` type parameters, decorators and module changes | Accessed 2026-12-07 |
| TypeScript 4.9 release notes | https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html | `satisfies` | Accessed 2026-12-07 |
| npm package metadata | https://registry.npmjs.org/typescript/latest | Distribution tag and published version | `latest` reported 7.0.2 on 2026-12-07 |
| ECMAScript specification | https://tc39.es/ecma262/ | Runtime semantics that types cannot enforce | Living standard; accessed 2026-12-07 |
| MDN Web Docs | https://developer.mozilla.org/en-US/docs/Web/JavaScript | Runtime behaviour behind a type | Accessed 2026-12-07 |

## Version policy

- The project's installed compiler is the authority for what it accepts. `pnpm exec tsc --version` and `node -p "require('typescript/package.json').version"` are the evidence.
- The npm `latest` tag is not evidence of a project's version. It is recorded only so a reader can see what "current" meant on the access date.
- TypeScript 6.0 is documented as a transition release: it changed defaults and deprecated or removed legacy options, and its notes state that 7.0 does not support the deprecated options. Do not infer 7.x option behaviour from a 5.x or 6.x tutorial.
- The handbook's "What's New" navigation listed 6.0 as the newest release-note page when checked; the npm registry already reported 7.0.2. When official documentation lags a release, prefer the installed compiler's behaviour, its `--help`/`--showConfig` output, and the release notes that explicitly cover the transition.
- A framework, schema library or type-testing tool has its own version. Read its installed documentation; do not generalize its API from a blog post.

## Claims that need project evidence

These cannot be settled from documentation alone:

- the effective options after `extends`, workspace defaults and CLI overrides;
- whether a diagnostic is caused by the project code or a dependency's declarations;
- whether an editor is using the same compiler as CI;
- whether a consumer can resolve the package under its real module mode;
- whether runtime validation rejects the payloads the service actually receives;
- whether a type simplification improved compiler time.

Collect the command, output and environment for each. If the evidence is unavailable, mark the conclusion conditional.

## Not used as authority

- Community type-challenge repositories and social posts: practice material only, never bundled or cited as project guidance.
- Benchmark claims from third parties: not reproduced here. Measure the project's own `tsc --extendedDiagnostics` before and after a type change.
- Undated tutorials: they may describe defaults from an older major. Verify the option and compiler version first.

## Repository evidence

- `.build/research/typescript-legacy.md` — v1.2.0 TypeScript build and consumer contract. Read 2026-12-07. Only the still-accurate strictness, module, declaration, build/check separation, consumer-fixture and `dist`-only principles were carried forward; repository-specific paths and release commands were not.
