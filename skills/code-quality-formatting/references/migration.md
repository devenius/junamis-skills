# Migration and rollout

## When to load this reference

Load when adding a formatter to a legacy repository, moving from Prettier to Biome, or consolidating several configs.

## Migration principles

1. **One change at a time.** Formatting-only commits are separate from config changes and from logic.
2. **Parity before deletion.** Keep the old tool installed until the new output has been compared and tests pass.
3. **Pin versions.** Migration output depends on the Biome version; record it.
4. **Review generated config.** Migration tools write defaults explicitly and can set a rule preset that enables less than expected.
5. **Keep a rollback.** The old config and dependency versions stay in history; the working tree must be clean before the migration commit.

## Prettier to Biome

```bash
# 1. Record the baseline
npx prettier --check .
git status --short

# 2. Import Prettier settings and .prettierignore patterns
npx biome migrate prettier --write

# 3. Inspect what was written
npx biome inspect config
```

What the command does: it ports options from the Prettier configuration and patterns from `.prettierignore` into `biome.json`. Because Biome's formatter defaults differ from Prettier's, it writes every option explicitly to preserve current output. Remaining output differences are documented by Biome's comparison page; read it rather than assuming byte parity.

After migration:

- Remove Prettier only if Biome covers every file type. Otherwise keep Prettier for the remainder and document the split.
- Remove `eslint-config-prettier` only when ESLint's stylistic rules are also gone or disabled.
- Replace editor extensions deliberately; an editor still running Prettier will undo Biome's output.

## ESLint to Biome

```bash
npx biome migrate eslint --write
# only after reviewing defaults:
npx biome migrate eslint --write --include-inspired
npx biome migrate eslint --write --include-nursery
```

Notes:

- It reads legacy and flat configs, follows `extends`, loads shared/plugin configs, and migrates `.eslintignore`.
- It merges into an existing `biome.json`.
- It sets the rule preset to `none`, so only explicitly migrated rules run. Compare the rule list with the old config before trusting it.
- By default only rules Biome considers identical are migrated. Inspired rules can behave differently; nursery rules are unstable.
- Cyclic plugin configs can make migration fail; comment them out, migrate, then restore them and configure those rules by hand.

## Adding a formatter to a legacy repo

1. Choose the tool and write one root config.
2. Build the ignore list first: build output, generated code, vendored code, lockfiles, snapshots, fixtures that must stay byte-exact.
3. Run `--write` on a clean branch and inspect `git diff --stat`. If unexpected files appear, fix ignores before continuing.
4. Commit the reformat alone. Add the commit to `.git-blame-ignore-revs`.
5. Run the test suite. Formatting should not change behavior, but parsers and plugins can.
6. Add CI `--check`.
7. Add the pre-commit hook last, once CI is green.

## Staged adoption in a monorepo

- Start with one package or app and a workspace-scoped script.
- Use Biome's `--changed`/`--since` or run the formatter only on owned paths.
- Expand package by package; keep the root check authoritative.
- Do not let an unformatted package fail the whole repository before its baseline exists; use a documented budget or per-package gate.

## Migration verification

```bash
# new tool check
npx biome ci .
# idempotence
npx biome format --write . && git status --short
# tests after migration
<project test command>
# confirm old tool is gone from scripts and hooks
rg -n "prettier|eslint-plugin-prettier" package.json .husky .github 2>/dev/null
```

Record: files changed, file types still on the old tool, tests run, and any output difference accepted.

## Rollback

- Revert the migration commit and reinstall the previous lockfile.
- Restore the editor extension if it was changed.
- Do not partially revert config and dependency changes; they are coupled.
