# Formatting sources

## When to load this reference

Load when a claim needs a version, an exact URL, or a distinction between documented behavior and an assumption.

## Check date and versions

Checked **2026-12-09**. Versions are the `latest` dist-tags read from the official npm registry metadata on that date; they orient the reader and are not installed facts.

| Tool | Version | License | Registry URL |
|---|---|---|---|
| Prettier | 3.10.2 | MIT | https://registry.npmjs.org/prettier/latest |
| Biome | 2.6.10 | MIT OR Apache-2.0 | https://registry.npmjs.org/@biomejs/biome/latest |

Do not assert these remain current. A patch release can change formatting output.

## Sources by claim area

| Claim area | Primary source | URL |
|---|---|---|
| Prettier config locations, overrides, `.editorconfig` | Prettier docs, *Configuration File* | https://prettier.io/docs/configuration |
| Prettier ignore semantics and inline ignores | Prettier docs, *Ignoring Code* | https://prettier.io/docs/ignore |
| Prettier and linter overlap, `eslint-config-prettier`, plugin trade-offs | Prettier docs, *Integrating with Linters* | https://prettier.io/docs/integrating-with-linters |
| Prettier CLI and file patterns | Prettier docs, *CLI* | https://prettier.io/docs/cli |
| Prettier in CI | Prettier docs, *Run Prettier on CI* | https://prettier.io/docs/ci |
| Biome config keys, `extends`, `root`, `files.includes`, overrides | Biome docs, *Configuration* | https://biomejs.dev/reference/configuration/ |
| Biome CLI commands (`check`, `ci`, `format`, `migrate`, `inspect`) | Biome docs, *CLI* | https://biomejs.dev/reference/cli/ |
| Biome migration from Prettier/ESLint/Stylelint, including the `.gitignore` caveat | Biome docs, *Migrate from other tools* | https://biomejs.dev/installation/migrate-from-other-tools/ |
| Biome vs other tools, output compatibility | Biome docs, *Comparison with other tools* | https://biomejs.dev/introduction/comparison-with-other-tools/ |
| Editor setup | Biome docs, *Set up your editor* | https://biomejs.dev/configuration/editors/ |
| Release history | Prettier releases | https://github.com/prettier/prettier/releases |
| Release history | Biome releases | https://github.com/biomejs/biome/releases |

## What is documented vs assumed

Documented and quoted above:

- Prettier has no global config and resolves from the file upward.
- `.prettierignore` uses gitignore syntax; Prettier follows `.gitignore` in its run directory and always skips VCS directories and `node_modules`.
- `.editorconfig` is read, then overridden by Prettier config.
- Biome does not read `.gitignore` unless VCS integration is enabled.
- Biome `extends` merges left-to-right and the current file applies last.
- `biome migrate prettier` writes options explicitly; `biome migrate eslint` sets the rule preset to `none`.
- `biome ci` checks without modifying files.

Not asserted here: exact speed comparisons, the complete language matrix, or rule-by-rule ESLint equivalence. Measure or read the current comparison page for those.

## Version-dependent notes

- Biome 2.x uses `files.includes` and the `assist` section; 1.x configuration used different keys. Run `biome migrate` when upgrading a major.
- Prettier 3.x is ESM-first for its Node API; plugin loading differs from 2.x.
- Option names in editor extensions can lag the CLI. Trust `--help` for the installed version.
