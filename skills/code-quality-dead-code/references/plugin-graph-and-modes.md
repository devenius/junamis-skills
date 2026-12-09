# Plugins and analysis modes

## When to load this reference

Load when a dependency is reported unused although a tool clearly uses it, or when deciding between the default run and production mode.

## The plugin graph

Knip ships 224 plugins at the check date (the docs navigation count). A plugin teaches Knip how one tool or framework discovers files and dependencies. It contributes:

- **Entry files**: configuration files, convention-based routes, test files, stories, scripts.
- **Dependency usage**: which packages a tool's config or runtime references.

Plugin behavior can be tuned in configuration:

```jsonc
{
  "mocha": {
    "config": "config/mocha.config.js",
    "entry": ["**/*.spec.js"]
  },
  "playwright": true,
  "webpack": false
}
```

- Object value: override `config` and/or `entry` locations.
- `true`: force-enable.
- `false`: disable.

Settings apply at root and per workspace; a root-enabled plugin can be disabled in one workspace and vice versa.

### Why this matters for false positives

If a tool is not detected, its config file may not be an entry, and packages imported only there look unused. If a plugin is wrongly enabled, test-only files may keep production exports alive. Check `knip --debug` for the enabled plugin list before trusting a dependency report.

## Default (comprehensive) mode

`knip` analyzes all project code: source, configuration, test files, Storybook stories, scripts. Test files import production files, which prevents production files and exports from being reported as unused even when both could be deleted. That is the safe default, not the tightest one.

## Production mode

Mark production code with a trailing `!`:

```jsonc
{
  "entry": ["src/index.ts!", "build/script.js"],
  "project": ["src/**/*.ts!", "build/*.js"]
}
```

The same patterns are used by the default mode; the suffix only changes production behavior.

```bash
knip --production
```

Production mode includes:

- Only `entry`/`project` patterns suffixed `!`.
- Only production entry patterns exported by plugins (for example Next.js and Remix).
- Only the `start` script from `package.json#scripts`.
- Exports tagged `@internal` are ignored.

It excludes test and tooling references. A package in `dependencies` used only by test configuration is therefore reported as unused; usually it belongs in `devDependencies`. Unused subpaths in `package.json` are not reported in production mode because excluded files such as tests may import them.

Production mode does not replace the default run. Both can use the same configuration and both may be worth running.

Negated patterns can remove test helpers from the production analysis:

```jsonc
{
  "entry": ["src/index.ts!"],
  "project": ["src/**/*.ts!", "!src/test-helpers/**!"]
}
```

## Strict mode

```bash
knip --strict
```

`--strict` implies `--production` and additionally:

- verifies workspace isolation: each workspace should use its own `dependencies`,
- includes required `peerDependencies` when finding unused or unlisted dependencies,
- distinguishes development-only type imports from types exposed to consumers.

Use it when the repository is a published monorepo and dependency ownership per package matters.

## Choosing modes

| Question | Mode |
|---|---|
| Is any code in the repo unused, including tests and tooling? | `knip` |
| Is shipped code clean? | `knip --production` |
| Are workspace dependencies correctly isolated? | `knip --strict` |
| One package during a migration | `knip --workspace <pkg>` |
| Fast feedback while triaging | `knip --production --no-exit-code` |

## Filters

Narrow by issue type instead of fixing everything at once:

```bash
knip --files
knip --dependencies
knip --exports
```

Issue types include files, dependencies, devDependencies, unlisted, binaries, unresolved, exports, types, enumMembers, namespaceMembers, duplicates, catalog. Use `--exclude` to drop a type from the report.

## Version note

Knip releases frequently. Pin the version, and read the changelog before upgrading: issue types, defaults and plugin behavior can change between minors.
