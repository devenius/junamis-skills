# Build integration

## When to load this reference

Load when Tailwind is installed but not compiling, when wiring a new app, when moving between Vite, PostCSS and CLI, or when a monorepo, CSS module or SFC `<style>` block cannot see theme values. Load it before editing `vite.config.*`, `postcss.config.*`, `package.json` scripts or framework config.

## Choose one integration

| Environment | Integration | Install | Entry |
|---|---|---|---|
| Vite app or Vite-based framework | `@tailwindcss/vite` | `tailwindcss @tailwindcss/vite` | `@import "tailwindcss";` |
| Framework that requires PostCSS | `@tailwindcss/postcss` | `tailwindcss @tailwindcss/postcss postcss` | `@import "tailwindcss";` |
| Static HTML, no bundler, or standalone binary | `@tailwindcss/cli` | `tailwindcss @tailwindcss/cli` | `@import "tailwindcss";` |

Do not add the Vite plugin and the PostCSS plugin to the same pipeline. Two Tailwind passes over one stylesheet duplicate work and can reorder output.

## Vite

```ts
// vite.config.ts
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [tailwindcss()],
});
```

```css
/* src/app.css */
@import "tailwindcss";
```

Import the CSS from the app entry so Vite includes it:

```ts
// src/main.ts
import "./app.css";
```

Notes:

- The plugin handles `@import` inlining and vendor prefixing; remove `postcss-import` and `autoprefixer` if they existed only for Tailwind.
- If the framework already owns the Vite config, add the plugin in the framework's documented hook rather than creating a second config file.
- Vite applies a PostCSS config when present. During migration, remove the old `tailwindcss: {}` PostCSS entry before enabling the Vite plugin.

## PostCSS

```js
// postcss.config.mjs
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

```bash
npm install tailwindcss @tailwindcss/postcss postcss
```

Use this path when the framework's build pipeline exposes PostCSS but not Vite plugins. Keep the plugin object key exact; the package resolves the implementation.

## CLI

```bash
npx @tailwindcss/cli -i ./src/input.css -o ./dist/output.css --watch
```

```json
{
  "scripts": {
    "build:css": "npx @tailwindcss/cli -i ./src/input.css -o ./dist/output.css --minify",
    "watch:css": "npx @tailwindcss/cli -i ./src/input.css -o ./dist/output.css --watch"
  }
}
```

The CLI reads `@source` and automatic detection relative to the stylesheet and working directory. Run it from the project root, or pin the base with `source("../src")`, so production and local builds scan the same tree.

## Monorepos and external packages

Automatic detection starts at the working directory and skips `.gitignore` entries, `node_modules`, binary files, CSS files and lockfiles. Register anything it cannot see:

```css
@import "tailwindcss" source("../src");

@source "../../packages/ui/src";
@source "../node_modules/@acme/design-system";
```

Use `source(none)` only when every source is listed:

```css
@import "tailwindcss" source(none);
@source "../admin";
@source "../shared";
```

This is useful when several stylesheets must contain different class sets. It is dangerous when a new folder is added and nobody updates the list; a missing source produces silently missing CSS.

## CSS modules and SFC `<style>` blocks

In v4, a stylesheet processed separately from the main CSS file does not inherit theme variables, custom utilities or custom variants. `@apply` fails or resolves against the default theme only.

```css
/* Button.module.css or <style> in Vue/Svelte/Astro */
@reference "../app.css";

.button {
  @apply bg-blue-500 text-white;
}
```

Prefer CSS variables and skip Tailwind processing entirely:

```css
.button {
  background-color: var(--color-blue-500);
  color: var(--color-white);
}
```

This is faster because Tailwind does not run once per module. Avoid CSS modules with Tailwind when utilities in markup would do; each module is a separate Tailwind pass.

## Preprocessors

Tailwind v4 bundles imports, flattens nesting and adds vendor prefixes. It is not designed to run with Sass, Less or Stylus. Do not add a preprocessor for variables, nesting or imports that Tailwind already handles. If the project requires Sass for legacy reasons, stay on v3.4 or remove the preprocessor before migrating.

## Output and serving

- Know the emitted file path and which HTML or server route references it.
- Do not commit generated CSS unless the deployment model requires it; if committed, the build must still regenerate it.
- Serve the production build, not a dev-server style block, when validating classes.
- Keep one Tailwind build per page. A component library that ships precompiled CSS should be imported as ordinary CSS, not rebuilt with a second config.
- Check that the production minifier does not drop or rename classes used by runtime lookups; classes must remain literal strings in source.

## Diagnostic sequence

1. Resolve versions for `tailwindcss` and the integration package.
2. Confirm the integration is registered exactly once.
3. Confirm the entry CSS contains `@import "tailwindcss";` and is imported by the app.
4. Run the production build and locate the emitted CSS asset.
5. Search that asset for a known class such as `.underline` or a project token.
6. If missing, inspect source roots and `@source`; if present but not applied, inspect the browser and selector order.

## Failure patterns

| Symptom | Check |
|---|---|
| Dev works, production has no utilities | Production script bypasses the integration or serves a stale output file. |
| `@apply` unknown utility in a module | Missing `@reference` to the main stylesheet. |
| Classes from a shared package are absent | Package is in `node_modules` or ignored; add `@source`. |
| CSS duplicated or preflight applied twice | Two Tailwind integrations or two compiled stylesheets on one page. |
| Build gets slower after adding modules | CSS modules or SFC style blocks each trigger a Tailwind pass. |
| Wrong files scanned in a monorepo | CLI or plugin runs from the repository root without `source(...)`. |

## Sources

- Tailwind CSS, *Installation: Using Vite*, *Using PostCSS*, *Tailwind CLI*, v4.3 documentation. Accessed 2026-12-07.
- Tailwind CSS, *Detecting classes in source files*, *Functions and directives (`@reference`)*, *Compatibility (CSS modules, Vue/Svelte/Astro, preprocessors)*, v4.3 documentation. Accessed 2026-12-07.
- Vite, *Features: CSS, PostCSS, CSS Modules, CSS Pre-processors*, v8.4.1 documentation. Accessed 2026-12-07.
- PostCSS, *Documentation*, postcss.org/docs. Accessed 2026-12-07.
