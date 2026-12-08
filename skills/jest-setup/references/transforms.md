# Transforms and TypeScript

A transform compiles each file before Jest executes it. The wrong transform (or a missing exception) is the most common cause of "works in the app, fails in Jest".

## Options

| Transformer | Type-checks | Speed | Notes |
|---|---|---|---|
| `babel-jest` | no | moderate | Default; uses Babel config |
| `ts-jest` | yes (configurable) | slow when checking | Applies `tsconfig`; supports `isolatedModules` |
| `@swc/jest` | no | fast | Needs `.swcrc`/options |
| `esbuild-jest` | no | fast | Minimal config |

Choose the transform the build already uses when possible. If speed is the problem, use a non-type-checking transform **and** add a separate `tsc --noEmit` gate; never drop type checking silently.

## `transform` and `transformIgnorePatterns`

```
transform: { '^.+\\.(t|j)sx?$': '@swc/jest' },
transformIgnorePatterns: ['/node_modules/(?!(@my-org/ui|some-esm-pkg)/)'],
```

- `transform` maps a file regex to a transformer; the first matching pattern wins.
- `transformIgnorePatterns` lists paths loaded **raw**. The default ignores `node_modules`, so an ESM-only dependency throws a syntax error.
- The negative-lookahead pattern above transforms only the named packages. Keep the exception list short and named; a copied template often excludes the exact package that needs compiling.

## TypeScript

```
transform: { '^.+\\.tsx?$': ['ts-jest', { isolatedModules: true }] },
```

- With `isolatedModules`, `ts-jest` transpiles without type-checking (and enforces `const enum`/type-only import rules). Pair it with `tsc --noEmit`.
- `diagnostics: false` is similar but hides errors entirely; prefer a separate gate.
- `ts-jest` uses the `tsconfig` you point it at; a different `tsconfig` than the build explains many surprises.
- JSX/TSX needs the right Babel/TS settings; a React project usually shares its Babel config.

## Source maps

Stack traces are only useful if source maps are emitted and Jest is told to consume them. If a failure points into compiled output, fix the transform's source-map option before debugging the wrong line.

## Caching

Jest caches transform output by config hash and file content. After changing a transform, a stale result is possible; `--no-cache` is a diagnostic, not a permanent default.

## Common failures

- `Cannot use import statement outside a module` in a `node_modules` file → that dependency is ESM; add a `transformIgnorePatterns` exception or transform it.
- `Unexpected token 'export'` → same cause.
- `Cannot find module 'typescript'` with `ts-jest` → TypeScript is a peer dependency; install it.
- JSX not understood → transform regex or Babel/TS preset missing.

Confirm the installed transformer version: options differ between majors.
