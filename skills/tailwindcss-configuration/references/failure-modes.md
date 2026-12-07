# Configuration failure modes

## When to load this reference

Load when a configured token does not generate a utility, a source is not scanned, a variant or dark mode does not apply, a plugin fails, a prefix is inconsistent, or a migration left configuration split between CSS and JavaScript.

## Diagnostic order

Configuration bugs are usually one of four mistakes: the token is in the wrong place, the class is not discoverable, the variant is not defined, or the build is not the one being inspected.

1. Resolve the installed major and integration package.
2. Confirm the CSS entry that Tailwind actually processes.
3. Compile the production build.
4. Search the compiled CSS for the exact class or variable.
5. Inspect the computed value and the matched selector in the browser.
6. Only then change configuration.

Changing tokens before step 4 often fixes the wrong layer.

```bash
rg -n '@theme|@source|@custom-variant|@config|@plugin' src app styles --glob '*.css'
rg -n 'dark:|@container|@sm:|@max-' src --glob '*.{html,jsx,tsx,vue,svelte,astro}'
```

## Token and theme failures

| Symptom | Cause | Recovery |
|---|---|---|
| `bg-brand-500` has no CSS | Token is outside `--color-*`, or defined in `:root` instead of `@theme` | Move it into the `--color-*` namespace inside top-level `@theme`. |
| `@theme` block is ignored | Nested inside a selector, media query or `@layer` | Move it to the top level of the stylesheet. |
| Token compiles but resolves to the wrong color | Alias chain resolves at the wrong element | Use `@theme inline` for aliases that depend on context. |
| A removed namespace breaks many screens | `--color-*: initial` deleted defaults still in use | Restore defaults or migrate consumers to semantic tokens first. |
| Variables missing from output | Only used variables are emitted by default | Use `@theme static` when external code reads them, or reference them in CSS. |
| Theme override has no effect | A later `@theme` block or preset redefines the value | Search all theme sources; resolve order deliberately. |
| Prefix classes do not match variables | v4 class prefix is `tw:` and variables become `--tw-*` | Use variant-style prefixes; configure token names without the prefix. |

Themes can be split across imported files. `@import` order is cascade order, so a later block can override an earlier one. That is expected; document it instead of adding `!important`.

## Content detection failures

| Symptom | Cause | Recovery |
|---|---|---|
| Classes from a package are absent | `node_modules` is excluded by default | Register the package with `@source "../node_modules/@scope/pkg"`. |
| Classes from a sibling workspace are absent | Scan root is the app directory, not the monorepo root | Add `@source "../../packages/ui/src"` or set `source("../app")`. |
| Classes appear only when the file is edited | Dev server picked up a new path; production build scans a different root | Align the working directory and `source()` for both commands. |
| A whole area is missing after `source(none)` | The explicit source list is incomplete | Add every root, or remove `source(none)` and exclude only known irrelevance. |
| Classes inside an ignored folder are absent | Folder matches `.gitignore` or `@source not` | Move the source, adjust ignore rules or add a narrower source. |
| Dynamic class names never compile | Text scan cannot evaluate concatenation | Use complete literal class names in a static map. |
| Safelist has no effect | Using v3 `safelist` in v4 | Replace with `@source inline()`. |
| Output grows sharply after a safelist | Brace-expanded range generates hundreds of classes | Narrow the pattern; measure the CSS file. |

Do not solve detection with a broad safelist. It hides the architectural problem, ships unused CSS and makes future removals unsafe.

## Variant failures

| Symptom | Cause | Recovery |
|---|---|---|
| `dark:` follows the OS only | Default media variant is still active | Add `@custom-variant dark (&:where(.dark, .dark *));` or the data-attribute form. |
| Custom variant does nothing | Selector does not match the element tree | Verify the selector with DevTools; test a simple `&:where(...)` form. |
| `@variant` in custom CSS fails | Variant not defined in that stylesheet context | Use `@reference` in isolated CSS modules/SFC blocks; keep custom variants in the main sheet. |
| Breakpoint order is surprising | Mixed units (`px` and `rem`) in `--breakpoint-*` | Use one unit, preferably `rem`. |
| `max-*` range overlaps unexpectedly | Stacking order misunderstood | Remember mobile-first: `md:` applies above `md`; combine with `max-lg:` for a range. |
| Container query variant never fires | No `@container` ancestor | Add `@container` to the intended parent. |
| Named container targets the wrong box | Same name on multiple ancestors or a nearer unnamed container | Use a unique name and verify the nearest matching container. |
| `cqb`/`cqh` units are inert | Container is inline-size only | Use `@container-size`. |

## Dark mode failures

| Symptom | Cause | Recovery |
|---|---|---|
| Flash of light theme | Toggle applied after first paint | Add an inline script in `<head>` that sets the class or attribute before CSS renders. |
| Toggle changes the attribute but not the UI | Custom variant does not match, or classes were never compiled | Confirm the selector and search the compiled CSS for a `dark:` rule. |
| Native controls stay light | Missing `color-scheme` | Set `color-scheme: light` and `dark` alongside the theme variables. |
| Some components do not switch | Hardcoded colors or a local theme scope | Consume semantic tokens; avoid fixed palette values in components. |
| Contrast fails in one theme | Token swap changes hue/lightness without review | Measure the rendered pairs; tune the semantic values, not the utility classes. |
| Stored preference ignored on reload | Boot script not reading storage, or SSR renders a different class | Align server and client output; apply the preference before paint. |

## Plugin failures

| Symptom | Cause | Recovery |
|---|---|---|
| `@plugin` cannot resolve | Package missing, wrong path, or not installed | Install the package; use a relative path for local plugins. |
| Plugin loads but generates nothing | v3 plugin relies on removed APIs | Check for a v4 release; keep v3.4 if the plugin is critical. |
| Duplicate plugin output | Both `@plugin` and a JavaScript config load it | Load it once, in the CSS-first layer. |
| Plugin classes are not scanned | Plugin generates classes that never appear in source | Add the plugin's documented content sources; do not safelist blindly. |

## Migration configuration failures

| Symptom | Cause | Recovery |
|---|---|---|
| `tailwind.config.js` edits do nothing | v4 does not auto-detect it | Add `@config "./tailwind.config.js"` or move values into `@theme`. |
| `corePlugins` or `separator` ignored | Not supported in v4 | Remove the dependency; use explicit sources and default separators. |
| Two preflight resets | v3 and v4 builds both active | Remove the old PostCSS entry and any second stylesheet. |
| `@apply` fails after migration | Isolated CSS module or SFC block lost theme context | Add `@reference "../app.css"` or use CSS variables. |
| Old utility silently changed size | v4 renamed scales | Apply the upgrade mapping (`shadow`, `rounded`, `blur`, `ring`, `outline`). |
| Colors shifted globally | Default border/ring/placeholder colors changed | Set explicit colors or add the documented compatibility base styles. |

Keep migration review separate from token redesign. If both change together, a visual regression cannot be attributed.

## Verification checklist

- The production build uses one Tailwind version and one integration.
- Every registered source root yields at least one compiled class.
- Every new token has a matching utility and a computed value.
- Variants compile in the expected media or selector context.
- Dark mode works before first paint and in both directions.
- Plugin output is present and not duplicated.
- The compiled CSS size is recorded before and after.

## Reporting

Report `blocked` when the major, entry CSS, build command, plugin compatibility or browser matrix cannot be established. State the inspected artifacts, the failing step and the evidence collected. Do not claim a token, variant or theme works unless the compiled CSS and a rendered check confirm it.

## Sources

- Tailwind CSS, *Theme variables*, *Detecting classes in source files*, *Functions and directives*, *Dark mode*, *Responsive design*, *Compatibility*, *Upgrade guide*, v4.3 documentation. Accessed 2026-12-07.
- Tailwind CSS, *Adding custom styles*, v4.3 documentation. Accessed 2026-12-07.
- Vite, *Features: CSS and PostCSS*, v8.4.1 documentation. Accessed 2026-12-07.
- PostCSS, *Documentation*, postcss.org/docs. Accessed 2026-12-07.
