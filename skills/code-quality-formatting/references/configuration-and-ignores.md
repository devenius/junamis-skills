# Configuration, ignores and parity

## When to load this reference

Load when formatting output differs by machine, when a monorepo has several configs, or when generated files keep appearing in diffs.

## Prettier 3 resolution

Prettier resolves configuration starting at the formatted file and walking up until it finds a config. It documents these locations (its stated order of precedence):

- a `"prettier"` key in `package.json` (or `package.yaml`)
- `.prettierrc` (JSON or YAML)
- `.prettierrc.json`, `.prettierrc.yml`, `.prettierrc.yaml`, `.prettierrc.json5`
- `.prettierrc.js`, `prettier.config.js`, `.prettierrc.ts`, `prettier.config.ts`
- `.prettierrc.mjs`, `prettier.config.mjs`, `.prettierrc.mts`, `prettier.config.mts`
- `.prettierrc.cjs`, `prettier.config.cjs`, `.prettierrc.cts`, `prettier.config.cts`
- `.prettierrc.toml`

There is intentionally no global configuration. `.editorconfig` is read and converted, then overridden by Prettier config; the `.editorconfig` search stops at the project root.

Practical rules:

- Keep exactly one config file. Multiple files make the winner depend on the directory you run from.
- Use `overrides` for file-specific options instead of a second config.
- Never put `parser` at the top level; set it inside an `overrides` entry.
- TypeScript config files need a Node version that can strip types or an explicit flag.

## Prettier ignores

`.prettierignore` uses gitignore syntax. Prettier also follows `.gitignore` from the directory it runs in, and always ignores VCS directories and `node_modules`. Inline escapes exist: `// prettier-ignore`, `<!-- prettier-ignore -->`, `/* prettier-ignore */`, and range markers for generated regions.

Typical ignore entries:

```gitignore
dist
build
coverage
.next
pnpm-lock.yaml
*.snap
**/generated
vendor
```

## Biome 2 resolution

- `biome.json` or `biome.jsonc` at the root.
- Nested configs must set `"root": false`; `"extends": "//"` inherits the root.
- `extends` merges left-to-right: scalar values from later configs win, list values combine, and the current file applies last.
- `overrides` apply per glob; the last matching override wins for a single-value setting.
- `biome inspect config` prints the resolved configuration, including extends and matching overrides.

There is no separate parser option file: language settings live under `javascript`, `json`, `css`, `html`, `markdown`, `yaml`, `graphql`, `grit`, and per-language sections inside `overrides`.

## Biome ignores

Biome does not read `.gitignore` by default. Two mechanisms matter:

1. **`files.includes`** selects files, with negation and force-ignore `!!` patterns. `linter.includes`, `formatter.includes` and `assist.includes` can only narrow it.
2. **VCS integration**: `vcs.enabled: true`, `vcs.clientKind: "git"`, `vcs.useIgnoreFile: true`.

```jsonc
{
  "vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true },
  "files": { "includes": ["**", "!**/dist/**", "!!**/generated/**"] }
}
```

Use force-ignore for paths that must never be indexed, including by project rules.

## Editor, hook and CI parity

A formatter is only a contract if all three callers agree:

| Caller | Requirement |
|---|---|
| Editor | Uses the workspace binary and the workspace config; format-on-save enabled only if the team wants it |
| Hook | Runs on staged files with the same binary; does not use a different config path |
| CI | Runs a read-only check over the whole owned tree |

Checklist:

- `packageManager` is pinned, and the formatter is a devDependency, not a global install.
- The editor extension reports the same version as `--version` in the terminal.
- `.vscode/settings.json` names the formatter for each language and does not enable a competing default.
- The hook does not pass `--no-verify`-style escapes or a different ignore path.
- CI uses the same Node/package-manager version as development.

## Parity test

Format a representative file with the CLI, then with the editor, and compare. Repeat for each owned file type. A byte-identical result is the only acceptable evidence. If they differ, compare versions, then resolved config (`biome inspect config` or `prettier --find-config-path <file>` / `--support-info`), then ignore resolution.

## Generated output

Generated files should be ignored, not formatted. Common sources: OpenAPI clients, GraphQL codegen, Prisma client, protobuf output, migration snapshots, lockfiles, build artifacts, coverage, and vendored dependencies. If the generated file must be committed, add it to the ignore list and document why.
