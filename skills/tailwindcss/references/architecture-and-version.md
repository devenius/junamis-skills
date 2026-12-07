# Architecture and version selection

## When to load this reference

Load when the installed Tailwind major is unknown, a repository mixes `tailwind.config.js` with `@theme`, a migration is being planned, or a team needs to decide between v4 and v3.4 before changing styles. Do not use it to choose individual utility classes.

## The two architectures

Tailwind v4 is CSS-first. The stylesheet imports the framework, declares design tokens with `@theme`, registers extra sources with `@source`, and loads legacy JavaScript only through `@config`. Build integration lives in dedicated packages: `@tailwindcss/vite`, `@tailwindcss/postcss` and `@tailwindcss/cli`.

Tailwind v3 is JavaScript-config-first. The stylesheet uses `@tailwind base;`, `@tailwind components;` and `@tailwind utilities;`. Theme extension, content globs, plugins, safelist and dark mode strategy live in `tailwind.config.js` (or `.cjs`/`.mjs`), and the `tailwindcss` package itself is the PostCSS plugin.

The two architectures are not interchangeable. A v4 project ignores `tailwind.config.js` unless the stylesheet loads it with `@config`. A v3 project cannot read `@theme` or `@source`. Advice that names the wrong mechanism is worse than no advice.

| Evidence | Interpretation |
|---|---|
| `@import "tailwindcss";` | v4 import style. |
| `@tailwind base;` / `components` / `utilities` | v3 directives. |
| `@theme { ... }` | v4 token definition. |
| `@source`, `source(none)`, `@source inline()` | v4 content detection. |
| `tailwind.config.js` with `content` and `theme.extend` | v3 config, unless the v4 stylesheet uses `@config`. |
| `@config "../../tailwind.config.js";` | v4 loading a legacy JavaScript config incrementally. |
| `@plugin "@tailwindcss/typography";` | v4 plugin loading. |
| `@tailwindcss/vite` or `@tailwindcss/postcss` | v4 integration package. |
| `tailwindcss: {}` in `postcss.config.*` | v3 PostCSS plugin. |
| `content: [...]` plus `safelist: [...]` | v3 content and safelist model. |
| Prefix `tw-` on classes | v3 prefix syntax. |
| Prefix `tw:` on classes | v4 prefix syntax. |

## Discovery procedure

Resolve the actual package, not the documentation you remember:

```bash
node -p "require('./node_modules/tailwindcss/package.json').version" 2>/dev/null
rg -n '"tailwindcss"|"@tailwindcss/(vite|postcss|cli)"' package.json
rg -n '@import "tailwindcss"|@tailwind |@theme|@source|@config|@plugin' src app styles --glob '*.css'
rg -n 'tailwindcss\(\)|@tailwindcss/postcss|tailwindcss:' vite.config.* postcss.config.* 2>/dev/null
rg -n 'content:|safelist:|darkMode:|prefix:|corePlugins:' . --glob 'tailwind.config.*'
```

Then answer five questions in writing:

1. Which core version is resolved, and which integration package emits the CSS?
2. Which stylesheet is the entry point, and is it imported by the app or by a framework?
3. Where do theme values come from: `@theme`, `:root`, a JavaScript config, a preset, or a plugin?
4. How are source files found: automatic detection, `content` globs, `@source`, or a mix?
5. Is there more than one build producing Tailwind CSS for the same page?

A project can legitimately be mixed during migration. Record the mix rather than forcing it into one label.

## Choosing the major

| Constraint | Choose | Reason |
|---|---|---|
| Browser matrix includes pre-Chrome 111, pre-Safari 16.4 or pre-Firefox 128 | v3.4 | v4 core depends on modern CSS such as `@property` and `color-mix()`. |
| Modern browser baseline and a Vite-based app | v4 | First-party Vite plugin and CSS-first tokens. |
| Existing v3 project with many JavaScript plugins and a mature config | v3.4 until plugins are verified | Plugin compatibility is the usual migration blocker. |
| Sass, Less or Stylus is required for stylesheets or SFC `<style>` blocks | v3.4 or remove the preprocessor | v4 is not designed to run with CSS preprocessors. |
| CSS modules are central to the architecture | Evaluate carefully | v4 supports them, but each module is processed separately and needs `@reference` for `@apply`. |
| Large static site using the CLI only | v4 with `@tailwindcss/cli` | No bundler required; same CSS-first model. |
| Team cannot test the migration now | v3.4 with a documented upgrade boundary | A half-migrated build is riskier than a deliberate delay. |

Version anchor at authoring: 4.3.5 is `latest` and 3.4.19 is `v3-lts` (2026-12-07). Treat these as starting points and re-resolve the installed versions.

## Mixed and incremental architecture

v4 supports incremental adoption:

- `@config` loads a v3 JavaScript config. Values defined in CSS are merged where possible and otherwise take precedence.
- `@plugin` loads a legacy JavaScript plugin by package name or local path.
- `@theme`, `@utility`, `@custom-variant` and `@source` can replace parts of the old config one at a time.
- `corePlugins`, `safelist` and `separator` from the JavaScript config are not supported in v4. Replace safelist usage with `@source inline()`.
- The `theme()` function still works but is deprecated in favor of CSS variables.

Do not install both majors to "support both". Duplicate Tailwind installations produce duplicate preflight, conflicting variables and unpredictable output. If a dependency brings its own compiled CSS, isolate it rather than adding a second build.

## Migration boundary

A safe sequence:

1. **Freeze the target.** Choose one app or stylesheet, its browser matrix and its acceptance checks.
2. **Inventory.** List config keys, presets, plugins, custom utilities, content globs, safelist entries, prefix and dark mode selector.
3. **Branch and baseline.** Record screenshots, compiled CSS size, build time and console warnings before touching dependencies.
4. **Run the official tool on a branch.** `npx @tailwindcss/upgrade` requires Node.js 20 or newer. Review the diff; do not accept it blindly.
5. **Fix the known breaks.** Renamed utilities, default border/ring colors, `space-*`/`divide-*` selectors, variant order, arbitrary variable syntax and `@apply` in isolated stylesheets.
6. **Verify against the baseline.** Compare rendered states, not only the build result.
7. **Keep a rollback.** The migration is one revertable change; unrelated feature work stays out.

If a critical plugin has no v4-compatible release, mark the migration blocked and keep the app on v3.4. Do not fork a plugin without an owner and an upgrade plan.

## Review checklist

- One core version and one integration path per emitted stylesheet.
- CSS entry matches the major: `@import "tailwindcss"` versus `@tailwind` directives.
- Theme source is known and singular: `@theme`, `:root`, JavaScript config or plugin.
- Content sources cover monorepo packages and generated templates, and exclude irrelevant trees.
- Prefix and dark mode mechanisms are consistent across CSS and markup.
- The migration plan names a rollback and the browser matrix that justifies the major.

## Sources

- Tailwind CSS, *Theme variables*, *Detecting classes in source files*, *Functions and directives*, *Compatibility*, *Upgrade guide*, *Installation*, v4.3 documentation. Accessed 2026-12-07.
- Tailwind CSS, *Upgrade guide: Using the upgrade tool* and *Changes from v3*, v4.3 documentation. Accessed 2026-12-07.
- Vite, *Features: CSS, PostCSS, CSS Modules, CSS Pre-processors*, v8.4.1 documentation. Accessed 2026-12-07.
