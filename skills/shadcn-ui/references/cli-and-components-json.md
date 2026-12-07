# CLI and components.json

## When to load this reference

Load when initializing a project, adding or inspecting components, reading or repairing `components.json`, choosing aliases, applying a preset, building a registry, or deciding which CLI operation is safe for the installed version.

## The config is the contract

`components.json` tells the CLI where the project keeps its Tailwind CSS, components, utilities, hooks and aliases. It also records choices that are not meant to be edited later.

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "base-nova",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "app/globals.css",
    "baseColor": "neutral",
    "cssVariables": true,
    "prefix": ""
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  },
  "iconLibrary": "lucide"
}
```

| Field | Meaning | Trap |
|---|---|---|
| `style` | Component style/preset used at initialization | Cannot be changed after init; values depend on the CLI/preset line |
| `rsc` | Adds `"use client"` to client components | Wrong value can put server-only code in a client bundle |
| `tsx` | TypeScript or JavaScript output | Changing it later creates mixed file types |
| `tailwind.config` | Path to a v3 JS config; blank for v4 | A v4 project with a stale path confuses tooling |
| `tailwind.css` | CSS entry that imports Tailwind | Wrong file means missing theme and utilities |
| `tailwind.baseColor` | Generated semantic palette | Cannot be changed after init without re-install/migration |
| `tailwind.cssVariables` | Semantic CSS variables vs inline utilities | Changing it requires deleting and re-installing components |
| `tailwind.prefix` | Tailwind class prefix | Components must be copied with the same prefix |
| `aliases` | Import roots used for placement and rewrites | Must match `tsconfig` paths or `package.json#imports` |
| `iconLibrary` | Icon package used by copied components | Migrate icons deliberately; mixed libraries add weight |
| `registries` | Namespaced or private registry map | A registry is remote code; review auth and versioning |

A config that parses is not necessarily correct. Compare the aliases with the actual import resolver, the CSS path with the built entry, and the primitive base with the installed imports.

## Core commands

The exact flags vary by CLI version. Use `npx shadcn@latest <command> --help` before relying on a remembered option.

| Command | Purpose | Safe default |
|---|---|---|
| `init` | Create or update config, install dependencies, add `cn`, configure CSS variables | Run on a branch; inspect the diff |
| `create` | Alias for `init`, optionally creates a new project | Confirm the target directory |
| `add` | Install components, hooks, pages, dependencies and CSS | One item at a time; use `--dry-run` |
| `view` | Read an item before installing | Use it for every unfamiliar source |
| `search` / `list` | Find items in one or more registries | Search the namespace you trust |
| `apply` | Apply a preset to an existing project | Read the preset; apply only theme/font if intended |
| `preset` | Inspect or open a preset | Do not apply an unreviewed preset |
| `build` | Generate registry JSON from `registry.json` | Output goes to `public/r` unless `--output` is set |
| `docs` | Fetch component documentation/API reference | Verify it matches the installed item |
| `info` | Inspect the project configuration | `--json` for a machine-readable baseline |
| `migrate` | Run `cn`, icons, base-color, radix or RTL migrations | List migrations first; scope the path |

Examples:

```bash
npx shadcn@latest info --json
npx shadcn@latest view button
npx shadcn@latest add button --dry-run
npx shadcn@latest add button
npx shadcn@latest search @shadcn -q "dialog"
npx shadcn@latest build --output ./public/r
```

In pnpm projects, `pnpm dlx shadcn@latest …` is equivalent. Pin a version in CI or shared scripts; `@latest` is a moving target.

## `add` options and overwrite safety

| Option | Meaning | Use |
|---|---|---|
| `-y, --yes` | Skip confirmation | Only for a reviewed, single-item install |
| `-o, --overwrite` | Replace existing files | Avoid on dirty files; diff first |
| `-c, --cwd` | Working directory | Monorepos and scripts |
| `-a, --all` | Add all available components | Almost never on a shared branch |
| `-p, --path` | Target path | When the config alias is not the desired location |
| `-s, --silent` | Mute output | CI, only when the diff is captured elsewhere |
| `--dry-run` | Preview without writing | Default before any install |
| `--diff [path]` | Show a diff for a file | Review before merging |
| `--view [path]` | Show file contents | Inspect a target without writing |

`--overwrite` is not a merge. If the local file has intentional changes, restore from version control, diff the upstream item, and reapply the change deliberately.

## Init options worth knowing

The current CLI documents options including:

- `-t, --template <template>` for a new project (framework choices depend on the CLI version).
- `-b, --base <base>` for the primitive library (`base`, `radix`, `aria`).
- `-p, --preset [name]` for a preset configuration.
- `-d, --defaults` for a default template/preset combination.
- `-f, --force` to overwrite existing configuration.
- `-c, --cwd`, `-n, --name`, `-s, --silent`.
- `--css-variables` / `--no-css-variables`, `--monorepo`, `--rtl`, `--pointer`, `--reinstall`.

Do not assume a template name, preset name or default base from memory. The CLI line changes; `--help` and `info` are the local truth.

## Migrations

| Migration | Changes | Precaution |
|---|---|---|
| `cn` | Replaces `clsx`/`tailwind-merge`/`cnfast` with the `cn` package | Scoped runs keep old dependencies when references remain |
| `icons` | Rewrites icon imports and `iconLibrary` | Unmapped icons are reported; review visuals |
| `base-color` | Rewrites theme variables and `baseColor` | Whole-theme visual change; snapshot first |
| `radix` | Moves to the unified `radix-ui` package | Check every primitive import |
| `rtl` | Adjusts components for RTL | Verify logical properties and directional icons |

A migration is a code change, not a formatting pass. Run it on a branch, inspect the diff and rerun behavior, theme and accessibility checks.

## Monorepos and aliases

- The aliases in `components.json` still control placement even when package imports resolve at runtime.
- With `package.json#imports`, enable `resolvePackageJsonImports` and a bundler module resolution in the TypeScript config.
- Keep the alias roots consistent across `components.json`, `tsconfig`/`jsconfig` and the package import map.
- A monorepo may have multiple `components.json` files; identify which package owns each copied component before adding.

## Sources

- shadcn/ui CLI documentation: `init`, `add`, `apply`, `view`, `search`, `build`, `docs`, `info`, `migrate`, options. Accessed 2026-12-07. <https://ui.shadcn.com/docs/cli>
- shadcn/ui `components.json` documentation: fields, aliases, registries, immutable initialization choices. Accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- shadcn/ui manual installation, dependency list and current CSS entry. Accessed 2026-12-07. <https://ui.shadcn.com/docs/installation/manual>
- shadcn/ui changelog, CLI v4 and later migrations. Accessed 2026-12-07. <https://ui.shadcn.com/docs/changelog>
