# ESLint flat config

Flat config is an ordered array of plain objects. ESLint merges every object that matches a file, later objects winning on conflict. Understanding that merge is more useful than memorizing any single preset.

## File names and precedence

- `eslint.config.js`, `.mjs`, `.cjs`, `.ts`, `.mts`, `.cts`.
- When several exist, JavaScript wins over TypeScript in this order: `js`, `mjs`, `cjs`, `ts`, `mts`, `cts`.
- A `.ts` config needs `jiti` >= 2.2.0 on Node, or native type stripping on Node >= 22.13 with the experimental flag.
- Place the config at the project root. In ESLint 10 the lookup starts at each linted file and walks up, so a nested config can capture a subdirectory.

## Anatomy of a config object

| Key | Purpose | Gotcha |
|---|---|---|
| `name` | Debug label | Not enforced unique; use a namespaced label. |
| `basePath` | Restrict the object to a subdirectory | Patterns resolve relative to it. |
| `files` | Glob patterns the object applies to | Without it, it applies to files matched elsewhere. |
| `ignores` | Exclusions | With other keys it is non-global; alone it is global. |
| `extends` | Shareable/plugin configs or objects | Always pair with `files` to avoid applying everywhere. |
| `languageOptions` | Parser, globals, ecmaVersion, sourceType | `globals` merge across objects. |
| `linterOptions` | Inline config and unused-directive reporting | `reportUnusedDisableDirectives` defaults to `warn`. |
| `plugins` | Namespace to plugin object | Namespace collisions silently drop one. |
| `rules` | Rule severity and options | Later objects override earlier ones. |
| `settings` | Shared rule settings | Plugin-specific keys. |
| `processor` | Non-JS extraction | Applies only to matching files. |

## Composition pattern

```js
// eslint.config.mjs
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["dist/", "coverage/", "generated/"]),
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
  },
  {
    files: ["**/*.ts"],
    languageOptions: { parserOptions: { projectService: true } },
    rules: { "@typescript-eslint/no-floating-promises": "error" },
  },
  {
    files: ["**/*.test.ts"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
]);
```

Order matters: general config first, framework config next, directory and test overrides last.

## `files` and `ignores`

- Patterns use minimatch and resolve relative to the config file (or `basePath`, or the working directory with `--config`).
- Default lint targets are `**/*.js`, `**/*.cjs`, `**/*.mjs`. Add other extensions in `files`.
- Default ignores are `**/node_modules/` and `.git/`. Add build output and generated code explicitly.
- An object with only `ignores` is global; use `globalIgnores()` for clarity. Global ignores can match directories; non-global ignores match file names.
- To ignore a directory but still lint one file inside, ignore `dir/**/*` and unignore the file, not `dir/**`.

## `extends` versus cascading

- Use `extends` to reuse a plugin's or package's config.
- Use cascading (multiple objects) for file-specific severities and language options.
- Do not do both for the same rule unless the order is intentional; later always wins.

## Migration from `.eslintrc`

1. Inventory `extends`, `plugins`, `overrides`, `env`, `parserOptions` and `ignorePatterns`.
2. Replace `env` with `languageOptions.globals` from the `globals` package.
3. Replace plugin string names with imported plugin objects under a namespace.
4. Convert `overrides` into objects with `files`.
5. Replace `.eslintignore` with `globalIgnores()` or `includeIgnoreFile()`.
6. Remove `eslint-env` comments; ESLint 10 reports them as errors.
7. Run `--print-config` before and after for a representative file, and diff the rule sets.

ESLint 10 no longer supports `.eslintrc`; a half-migrated tree is a correctness hazard, so finish or pin the old major.

## Debugging

- `eslint --print-config file.ts` prints the final merged config.
- `eslint --inspect-config` opens the config inspector.
- `eslint --debug file.ts` shows resolution and plugin loading.
- A rule that never fires is usually a `files` mismatch or a later override, not a broken rule.
