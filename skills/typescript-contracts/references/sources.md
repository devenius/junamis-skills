# TypeScript contract sources

## When to load this reference

Load when you need the exact source, version or date behind a boundary claim, or when adding a new schema library or contract format to the skill.

## Primary sources checked

| Source | Version / date | Used for |
|---|---|---|
| TypeScript Handbook, “Narrowing” — https://www.typescriptlang.org/docs/handbook/2/narrowing.html | Last updated 2026-12-04; checked 2026-12-07 | `unknown` narrowing, type predicates, assertion functions, exhaustiveness with `never` |
| TypeScript 6.0 release notes — https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html | Checked 2026-12-07; docs list 6.0 as current stable | Compiler defaults and deprecations that affect setup; not runtime validation semantics |
| TypeScript TSConfig reference — https://www.typescriptlang.org/tsconfig/ | Checked 2026-12-07 | `strict`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax` and related flags |
| Node.js “Modules: Packages” — https://nodejs.org/api/packages.html | Node.js v26.14.0; checked 2026-12-07 | `type`, `exports`, `imports`, conditional exports for shipped contracts |
| Zod documentation — https://zod.dev/ | Zod 4.6; checked 2026-12-07 | TypeScript-first schema validation and static inference |
| Valibot documentation — https://valibot.dev/guides/introduction/ | Checked 2026-12-07; installed version must be read from the project | Modular schema validation, inference and parse/safeParse concepts |
| MDN `JSON.stringify()` — https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify | Last modified 2026-10-26; checked 2026-12-07 | Omission of `undefined`, array `null`, `BigInt` error, date strings, cycles |
| MDN `structuredClone()` — https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone | Last modified 2026-10-26; checked 2026-12-07 | Rich clone semantics and cycle support, distinct from JSON |
| OWASP Mass Assignment Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html | Checked 2026-12-07 | DTOs and field allowlists; blocklists are insufficient |
| OWASP Prototype Pollution Prevention Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Prototype_Pollution_Prevention_Cheat_Sheet.html | Checked 2026-12-07 | Null-prototype objects, dangerous keys, defense in depth |

## Version rules

- Read the compiler version from the project: `pnpm exec tsc --version` or `./node_modules/.bin/tsc -v`.
- Read the schema library version from `package.json`/the lockfile; do not assume a major version from documentation.
- Library APIs differ between majors. Verify the installed major before using an example; the skill deliberately shows a library-neutral parse skeleton.
- TypeScript 6.0 changed several defaults (including `strict`, `module`, `target`, `types`, `rootDir`). A project on 5.x needs explicit options; a 6.x project should still not rely on defaults without checking. TypeScript 7 is a separate native-port release; deprecated 6.0 options are documented as removed there, so do not build new configuration on them.
- Framework request parsing, error handling and body-size defaults change by major version. Confirm them in the installed framework rather than assuming.

## What was not verified

- No schema library was installed or benchmarked for this revision. Selection criteria are qualitative; measure bundle size and parse cost in the real project.
- No live upstream service was exercised. Contract-test guidance describes the required evidence, not a recorded pass.
- OWASP pages are undated web documents; the access date is recorded instead of a document version.
