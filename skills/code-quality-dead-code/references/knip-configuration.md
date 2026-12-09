# Knip configuration: entry points and workspaces

## When to load this reference

Load when Knip reports files that are clearly used, when a monorepo's root config has no effect, or when setting up Knip for the first time.

## Configuration file formats

- `knip.json` / `knip.jsonc` (JSONC allows comments and trailing commas).
- Dynamic and typed configuration in `knip.ts`, `knip.js`, or equivalent, which supports regular expressions and functions that JSON cannot express.
- Use the published schema for editor completion: `https://unpkg.com/knip@6/schema.json` (JSON) or `schema-jsonc.json` (JSONC). Pin the major to the installed version.

## Entry files

Entry files seed the module graph. Knip adds them from many sources, and custom `entry`/`project` values **replace** the defaults rather than merging with them.

Default set:

```jsonc
{
  "entry": [
    "{index,cli,main}.{js,cjs,mjs,jsx,ts,cts,mts,tsx}",
    "src/{index,cli,main}.{js,cjs,mjs,jsx,ts,cts,mts,tsx}"
  ],
  "project": ["**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}!"]
}
```

Additional sources:

- `package.json`: `main`, `module`, `browser`, `bin`, `types`, `typings`, `exports`, and `imports` targets that are imported.
- Plugin entry and configuration files.
- Dynamic imports, `require()`, `require.resolve()`, `import.meta.resolve()`, `new URL('./x', import.meta.url)`, worker constructors, and `module.register()`.
- Scripts parsed from `package.json`, CI workflows, and source calls (`$` templates, `node:child_process`, `execa`, `nano-spawn`).

Negation is supported: `!scripts/legacy.ts` excludes a path. A `!` suffix marks production entries (see `plugin-graph-and-modes.md`).

## `project`

`project` is the set of files Knip analyzes for exports and dependencies. It should cover source files, not build output. If a file is in `entry` it is analyzed even when outside `project`.

Tuning guidance:

- Start with the defaults and add only the files Knip misses.
- Do not add `dist`, generated clients or vendor directories to `project`.
- `ignoreFiles` excludes files only from the "unused files" issue type; `ignore` suppresses every issue type. Prefer `ignoreFiles` when the file should still be analyzed for exports and dependencies.

## Workspaces

Knip reads workspaces from, in effect, four places:

1. `workspaces` array in `package.json` (npm, Bun, Yarn, Lerna).
2. `packages` array in `pnpm-workspace.yaml` (pnpm).
3. legacy `workspaces.packages`.
4. the `workspaces` object in Knip configuration.

Workspaces from (4) that are not declared in (1)–(3) are added to the analysis. Every workspace needs a `package.json`. The root workspace is `"."`.

```jsonc
{
  "workspaces": {
    ".": { "entry": "scripts/*.js", "project": "scripts/**/*.js" },
    "packages/*": { "entry": "{index,cli}.ts", "project": "**/*.ts" },
    "packages/cli": { "entry": "bin/cli.js" }
  }
}
```

When workspaces exist, top-level `entry`/`project` are ignored. Put root-level patterns under `"."`.

`--workspace` / `-W` filters by package name, package glob, directory or directory glob. It includes ancestor, dependency and dependent workspaces because they can supply configuration, source information or references. For isolation, combine it with strict production mode or run Knip from inside the workspace.

## `paths`

Knip reads `compilerOptions.paths` from TypeScript automatically. For bundler-only aliases, configure them explicitly:

```jsonc
{
  "paths": {
    "@lib": ["./lib/index.ts"],
    "@lib/*": ["./lib/*"]
  }
}
```

Paths follow TypeScript semantics: values are arrays of relative paths, and no `*` means an exact match.

## Debugging configuration

```bash
knip --debug
knip --workspace <pkg> --debug
```

`--debug` prints workspaces, their configuration, enabled plugins, glob options and resolved files. This is the fastest way to see why a file is not in the graph.
