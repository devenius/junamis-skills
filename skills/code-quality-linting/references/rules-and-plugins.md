# Rules, plugins and typed linting

## Rule ownership

Give every rule group exactly one owner. Duplicated ownership produces contradictory severities and an unclear place to change policy.

| Group | Owner | Examples |
|---|---|---|
| Core correctness | `@eslint/js` recommended | `no-undef`, `no-unreachable`, `no-dupe-keys` |
| TypeScript semantics | typescript-eslint | `no-floating-promises`, `no-misused-promises`, `no-unsafe-assignment` |
| Framework | Framework plugin | React hooks, framework lifecycle rules |
| Imports and boundaries | Import/boundary plugin | `no-restricted-imports`, layer direction |
| Accessibility | Accessibility plugin | `jsx-a11y` rules |
| Testing | Testing plugin | `no-focused-tests`, assertion rules |
| Layout | Formatter | quotes, semi, indent, max-len |

When a rule appears in two groups, keep it in the more specific owner and turn it off in the other.

## Adding a plugin

1. Confirm the package is maintained, its license is acceptable and it is pinned.
2. Read what it executes at lint time; a plugin is code with the linter's privileges.
3. Register it under a unique namespace: `plugins: { example: examplePlugin }`.
4. Prefer its flat `configs.recommended` through `extends` over copying its rules.
5. Enable new rules at `error` only after measuring the violation count.
6. Add a failing fixture so a future config change cannot silently disable it.

Namespace collisions are silent: two plugins registered as `react` leave only one available. Check the resolved config after adding one.

## Severity policy

- `error` for correctness, security and anything that must block a merge.
- `warn` only for a rule with an active burn-down and a budget; a permanent warning is a disabled rule with better optics.
- `off` with a comment explaining why, not as a default.
- Use `--max-warnings` deliberately. `--max-warnings 0` makes warnings blocking; a large number makes them decorative.

## Per-directory overrides

Use overrides for genuine environment differences, not to hide hard files.

- Tests: test globals and relaxed rules that genuinely do not apply.
- Browser versus server: correct `globals` and environment.
- Generated code: ignore it and fix the generator.
- Config and tooling files: often outside the tsconfig, so give them a non-typed object.
- Package boundaries in a monorepo: `basePath` or a package-specific `files` pattern.

Verify with `--print-config` for one file in each directory. An override that matches nothing is invisible.

## Type-aware rules

Type-aware rules use the TypeScript type checker, which is more powerful and much slower.

```js
{
  files: ["src/**/*.ts"],
  languageOptions: {
    parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
  },
  extends: [tseslint.configs.recommendedTypeChecked],
}
```

Guidance:

- Prefer `projectService: true` over a hand-written `project` array.
- Only include files covered by a tsconfig; give config files and out-of-project tests a separate object without typed rules.
- If a file is not in any tsconfig, ESLint reports a parsing error; fix the project or the file scope, not the rule.
- Measure duration before and after. Typed linting can turn seconds into minutes on a large repository.
- Typed results depend on other files, so `--cache` may be stale. Run typed rules without the cache when accuracy matters.
- Keep typed rules out of the pre-commit hook if they make it slow; run them in CI.

## Disabling rules in source

- Name the rule: `// eslint-disable-next-line @typescript-eslint/no-floating-promises -- fire-and-forget telemetry, see ABC-123`.
- Prefer line scope over file scope.
- Never disable a security rule without a security owner's documented acceptance.
- Enable `reportUnusedDisableDirectives` (default `warn`, raise to `error`) so stale disables surface.
- `noInlineConfig: true` removes all inline authority; use it for vendored or high-risk directories rather than everywhere.

## Review checklist

- Every plugin has a unique namespace and a pinned version.
- Every rule group has one owner.
- Layout rules are off in ESLint if a formatter owns them.
- Overrides are tested per directory.
- Typed scope is measured and separated.
- New rules have a fixture and a baseline.
