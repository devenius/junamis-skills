# v3 to v4 migration

## When to load this reference

Load when planning, executing or reviewing a Tailwind CSS v3→v4 upgrade, when a project mixes v3 directives with v4 packages, or when an upgrade changed rendering and the cause must be isolated. Load the family reference first if the major is still undecided.

## Preconditions

Confirm all of these before starting:

- Browser matrix is at least Chrome 111, Safari 16.4 and Firefox 128. v4 depends on modern CSS such as `@property` and `color-mix()`.
- Node.js 20 or newer is available for the official upgrade tool.
- The project can run a production build and a browser check, not only a dev server.
- A baseline exists: screenshots, compiled CSS size, build time and console warnings.
- Unrelated feature work is paused or isolated; the migration is one reviewable change with a rollback.

If a required browser or plugin cannot move, stay on v3.4 and record the blocker. Do not run a partial dependency upgrade that leaves two majors installed.

## Inventory before changing dependencies

| Area | Collect |
|---|---|
| Entry CSS | `@tailwind base/components/utilities`, `@import`, custom layers and imports. |
| Config | `content`, `theme` (extend/override), `plugins`, `presets`, `safelist`, `darkMode`, `prefix`, `corePlugins`, `separator`. |
| Custom CSS | `@layer utilities` and `@layer components` classes, `@apply`, `theme()` calls. |
| Content | Globs, ignored folders, monorepo packages, generated templates, runtime class names. |
| Plugins | Package names, versions, whether a v4 release exists, local plugin code. |
| Prefix | Class syntax across markup and custom CSS. |
| Dark mode | Media, class or data attribute; boot script; stored preference. |
| Tests | Visual regression, computed-style assertions, accessibility scans, build checks. |

This inventory becomes the migration checklist. A config key that has no v4 equivalent must be replaced deliberately, not silently dropped.

## Automated upgrade

```bash
git switch -c chore/tailwind-v4
npx @tailwindcss/upgrade
```

The tool updates dependencies, migrates a JavaScript config to CSS where possible, and rewrites many template classes. It requires Node.js 20 or newer. Review the diff by category:

- package and lockfile changes
- CSS entry and theme extraction
- class renames and arbitrary-value syntax
- deleted or rewritten config files
- custom utility and plugin changes

Do not accept the diff without reading it. The tool cannot know product intent, plugin compatibility or visual acceptance.

## Manual path

### 1. Packages and build integration

| v3 | v4 |
|---|---|
| `tailwindcss` as the PostCSS plugin | `tailwindcss` plus `@tailwindcss/postcss` |
| `tailwindcss` CLI binary | `@tailwindcss/cli` |
| PostCSS plugin in Vite | `@tailwindcss/vite` recommended |
| `postcss-import` | Built into Tailwind v4 |
| `autoprefixer` | Vendor prefixing built into Tailwind v4 |

```js
// postcss.config.mjs (v4)
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

```ts
// vite.config.ts (v4)
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({ plugins: [tailwindcss()] });
```

Remove the old `tailwindcss: {}` entry when switching integrations. Keep one pipeline.

### 2. Entry CSS

```css
/* v3 */
@tailwind base;
@tailwind components;
@tailwind utilities;

/* v4 */
@import "tailwindcss";
```

Theme values move from `theme.extend` to `@theme`; content globs move to automatic detection or `@source`; plugins move to `@plugin`; custom variants move to `@custom-variant`; custom utilities move from `@layer utilities` to `@utility`.

### 3. JavaScript config compatibility

v4 does not auto-detect `tailwind.config.js`. Load it explicitly during migration:

```css
@config "../../tailwind.config.js";
```

Values defined in CSS merge where possible and otherwise take precedence. The `corePlugins`, `safelist` and `separator` options are not supported in v4.0. Replace `safelist` with `@source inline()` and remove `corePlugins`/`separator` dependencies before deleting the config.

`@config` is a bridge, not the target architecture. Move tokens, variants and utilities to CSS incrementally, then remove the config when it is empty.

### 4. Renamed utilities

| v3 | v4 |
|---|---|
| `shadow-sm` | `shadow-xs` |
| `shadow` | `shadow-sm` |
| `drop-shadow-sm` | `drop-shadow-xs` |
| `drop-shadow` | `drop-shadow-sm` |
| `blur-sm` | `blur-xs` |
| `blur` | `blur-sm` |
| `backdrop-blur-sm` | `backdrop-blur-xs` |
| `backdrop-blur` | `backdrop-blur-sm` |
| `rounded-sm` | `rounded-xs` |
| `rounded` | `rounded-sm` |
| `ring` | `ring-3` |
| `outline-none` | `outline-hidden` (for the old invisible-outline behavior) |

The bare versions still parse in many cases, but their values differ. Apply the table rather than assuming visual equivalence.

### 5. Changed defaults and selectors

- Default border and divide color changed from `gray-200` to `currentColor`.
- Default ring color changed from `blue-500` to `currentColor`; width changed from 3px to 1px.
- `space-*` and `divide-*` now target `:not(:last-child)` instead of sibling combinators; layouts may shift.
- `outline-*` utilities set `outline-style: solid` with a width; `outline-none` truly removes the outline.
- Placeholder color is the current text color at 50% opacity; buttons use `cursor: default`; dialog margins are reset.
- The `hidden` attribute now wins over display utilities.

Each change has a documented override if the old behavior is required, but prefer updating the design rather than stacking compatibility CSS.

### 6. Syntax changes

```html
<!-- important marker -->
<div class="flex! bg-red-500!"></div>

<!-- CSS variable shorthand -->
<div class="bg-(--brand-color)"></div>

<!-- grid arbitrary values: commas no longer mean spaces -->
<div class="grid-cols-[max-content_auto]"></div>

<!-- variant stacking order -->
<ul class="*:first:pt-0 *:last:pb-0"></ul>
```

Prefixes move to variant syntax: `tw:flex`, not `tw-flex`. Configure with `@import "tailwindcss" prefix(tw);`.

### 7. Custom utilities and `@apply`

```css
/* v3 */
@layer utilities {
  .tab-4 { tab-size: 4; }
}

/* v4 */
@utility tab-4 {
  tab-size: 4;
}
```

`@utility` registers a real utility that works with variants. `@layer components` remains for component classes that utilities should override.

In CSS modules, Vue, Svelte and Astro `<style>` blocks, add a reference to the main stylesheet:

```css
@reference "../app.css";

.button {
  @apply bg-blue-500 text-white;
}
```

Or use `var(--color-blue-500)` directly to avoid a Tailwind pass.

### 8. Plugins

```css
@plugin "@tailwindcss/typography";
```

Check that each plugin has a v4-compatible release. A v3 plugin may load but produce wrong output or fail on removed APIs. If a critical plugin is incompatible, stop the migration and stay on v3.4.

## Verification

- Production build succeeds with exactly one Tailwind pipeline.
- Compiled CSS contains the expected tokens, utilities and variants.
- Screenshots and computed styles match the baseline at the same viewports, themes and states.
- Focus visibility, contrast, forced-colors and reduced-motion behavior are unchanged or intentionally improved.
- Container queries, dark mode toggling and prefix classes work in the built app.
- Compiled CSS size and build time are recorded, not assumed better.
- A negative test proves an old v3 utility no longer silently resolves to a different value.

## Rollback

Keep the migration commit isolated. Roll back by reverting that commit and reinstalling from the lockfile; do not leave both majors or both PostCSS entries in place. If only one surface regressed, fix forward with a focused commit and keep the rollback branch until acceptance is signed off.

## Sources

- Tailwind CSS, *Upgrade guide*, v4.3 documentation: upgrade tool, manual PostCSS/Vite/CLI steps, all breaking changes, compatibility directives. Accessed 2026-12-07.
- Tailwind CSS, *Compatibility*, v4.3 documentation: browser support, preprocessors, CSS modules, SFC style blocks. Accessed 2026-12-07.
- Tailwind CSS, *Functions and directives*, *Theme variables*, *Detecting classes in source files*, v4.3 documentation. Accessed 2026-12-07.
- Vite, *Features: CSS and PostCSS*, v8.4.1 documentation. Accessed 2026-12-07.
