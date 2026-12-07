# TypeScript implementation guide

## When to load this reference

Load this when a TypeScript task spans more than one concern, when the failure class is not yet clear, when planning a JavaScript-to-TypeScript migration, or when a package's declarations and consumer behaviour must be verified.

## 1. Triage the failure class

Answer these questions in order. Stop at the first class that explains the observed failure.

| Question | If yes | If no |
|---|---|---|
| Does the value enter the program from JSON, env, storage, a message, a form or an untyped dependency? | Boundary. Treat it as `unknown` and validate before improving the type. | Continue. |
| Does the project's own check pass while a consumer, emitted artifact or different module mode fails? | Build/publishing. Load the configuration capability. | Continue. |
| Is the declared type correct but the runtime still wrong (promise ordering, `this`, coercion, mutation)? | Runtime semantics. Load the JavaScript capability. | Continue. |
| Is the failure confined to assignability, inference, narrowing or exhaustiveness, with no runtime change able to fix it? | Modelling. Load the type-system capability. | Re-examine the reproduction; the class is not yet established. |

A single ticket can contain two classes. Example: an API response is cast to a domain type (boundary), and the resulting union is handled non-exhaustively (modelling). Fix the boundary first; a better union cannot repair invalid data.

## 2. Discovery commands

```bash
# Resolved compiler and effective configuration
pnpm exec tsc --version
node -p "require('typescript/package.json').version"
pnpm exec tsc --showConfig

# Existing configs and package edge
find . -name 'tsconfig*.json' -not -path '*/node_modules/*'
node -p "JSON.stringify(require('./package.json').exports, null, 2)"

# Baseline, using the project's real command where one exists
pnpm exec tsc -p tsconfig.json --noEmit
```

Record whether the repo checks with `tsc -p`, `tsc -b`, a wrapper such as `turbo`/`nx`, or a framework CLI that invokes TypeScript. Use the same path CI uses. If the repo pins TypeScript through a workspace catalog or a package-manager override, the declared range is not proof of the resolved version.

## 3. Compile-time versus runtime

| Concern | Compile time | Runtime |
|---|---|---|
| Shape of JSON from a service | Unknown until asserted | Must be parsed and validated |
| Optional versus nullable field | Can be modelled precisely | Serialization decides what is actually sent |
| Authorization role | Can be typed | Must be checked on the trusted server |
| Module specifier | Can be resolved by `tsc` | Must resolve in the actual runtime or bundler |
| Database row | Can be typed by an ORM | Must match the applied schema and constraints |
| Environment variable | Can be typed as `string` | Is absent, empty or malformed in real deployments |

Rule: if the value can violate the type at runtime, the type is a claim, not a guarantee. Put the proof at the boundary and keep the claim downstream.

## 4. Boundary rules

1. Type external input as `unknown`, not as the domain type.
2. Parse once, at the edge, into a validated value. Downstream code receives the parsed type.
3. Keep one source of truth: derive the static type from the schema or from the parser's return type where the tool supports it. Otherwise keep the schema and type adjacent and test them together.
4. Choose an explicit failure policy: throw a typed error, return a discriminated result, or collect field errors. Do not return partially validated objects.
5. Test at least one missing field, one wrong type, one extra field and one boundary value.
6. Do not log the raw payload when it can contain secrets or personal data; log a redacted shape and the validation paths.

Small illustration of the shape, not a library recommendation:

```ts
type User = { id: string; email: string | null };

function parseUser(input: unknown): User {
  if (typeof input !== "object" || input === null) throw new Error("user: not an object");
  const record = input as Record<string, unknown>;
  if (typeof record.id !== "string") throw new Error("user.id: expected string");
  if (record.email !== null && typeof record.email !== "string") {
    throw new Error("user.email: expected string or null");
  }
  return { id: record.id, email: record.email };
}
```

The cast to `Record<string, unknown>` is narrow and immediately followed by property checks; the returned value is constructed, not asserted. A schema library is preferable when the shape is large or shared, but the principle is the same.

## 5. Safe JavaScript-to-TypeScript migration

1. **Freeze behaviour first.** Establish tests or characterization checks for the code being migrated.
2. **Add the compiler without changing runtime.** Introduce `typescript`, a check-only config (`noEmit`), and `allowJs`/`checkJs` only for the directories in scope.
3. **Start with declarations at the seams.** Type exported functions, module boundaries and external payloads before internal helpers.
4. **Turn on strictness in stages.** A workable order is `strictNullChecks` and `noImplicitAny` first, then the rest of `strict`, then `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and `noImplicitOverride` where they match the domain.
5. **Keep a ratchet.** New or changed files must pass the target stage; legacy directories may carry a documented exemption that shrinks over time.
6. **Do not mass-suppress.** `// @ts-expect-error` needs a reason and a removal condition; `@ts-ignore` hides the error and its future disappearance.
7. **Convert leaf modules before hubs.** Change one dependency direction at a time; avoid a big-bang rename that mixes type and behaviour changes.
8. **Delete the JavaScript only after the TypeScript path is exercised by the real build and tests.**

Migration is complete for a slice when the emitted or executed behaviour is unchanged, the slice passes the new strictness stage, and no new suppressions were added.

## 6. Declaration and consumer checklist

Use this when the project publishes a package or exposes types to another workspace.

- [ ] Source types and runtime values come from the same implementation.
- [ ] A check-only config (`noEmit`) is separate from the build config when both are needed.
- [ ] The build config sets `declaration`, and `declarationMap` when editor navigation into source is wanted.
- [ ] `rootDir` and `outDir` produce the intended layout; `dist/src/...` is a symptom of an unintended root.
- [ ] `package.json` has explicit `types` and `exports` conditions for every public entry point.
- [ ] The published file set contains declarations and runtime files, and excludes source, tests and secrets; inspect with `npm pack --dry-run`.
- [ ] A consumer fixture imports only the packed or built entry, not `src/`, and compiles under the consumer's real `module`/`moduleResolution`.
- [ ] The fixture runs in CI before publish.
- [ ] Generated declaration files are reproducible and not hand-edited.

The legacy v1.2.0 contract used the same principles: one type contract, a check config separate from a build config, `NodeNext`, declaration and declaration maps, `rootDir`/`outDir`, a consumer fixture compiled against built output, and publishing the built directory only. Repository-specific paths and release commands are intentionally not reproduced.

## 7. Handoff summary

When routing to a child or adjacent skill, supply:

- the invariant or guarantee in one sentence;
- the smallest failing file set and the exact command;
- the compiler version and effective options that matter;
- whether the value is trusted at that point, and why;
- what has already been tried, including suppressions;
- the acceptance test that must pass.

This prevents the next skill from repeating discovery or inheriting an unstated assumption.

## Sources

- TypeScript Handbook: modules, declaration files, project configuration. Site last updated 2026-12-04; accessed 2026-12-07.
- TypeScript `tsconfig` reference and `tsc` CLI options. Accessed 2026-12-07.
- TypeScript 6.0 release notes: defaults and deprecations. Accessed 2026-12-07.
- Repository research note `.build/research/typescript-legacy.md` (v1.2.0), read 2026-12-07.
