---
name: tailwindcss-configuration
description: "Use when configuring a Tailwind CSS project: design tokens and CSS variables, source detection and safelists, variants, plugins, dark mode, container queries, arbitrary-value policy or a v3 to v4 migration. Discovers the installed major before advising. Not for component APIs, class-merge helpers, output lint review or plain CSS architecture."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tailwindcss
  category: web-frontend
  kind: capability
---

# Tailwind CSS configuration

## Purpose and activation

Own the configuration contract of a Tailwind project: which tokens exist, which files are scanned, which variants are available, how dark mode and container queries work, and whether the project is on the v3 or v4 architecture. A configuration is correct when changing a token, source or variant has a predictable effect on the compiled CSS and no unrelated surface changes.

Activate when:

- Theme values, CSS variables, breakpoints, fonts, colors or spacing need to be added, changed or removed.
- Classes are missing because of content detection, ignored directories, monorepos or runtime-composed names.
- A project needs a custom variant, dark mode toggle, container query, prefix or plugin.
- Arbitrary values are spreading and the team needs a token or utility policy.
- A v3 project is migrating to v4, or a v4 project still loads a legacy JavaScript config.
- Configuration advice conflicts between sources and the installed major must be settled.

## When not to use

| Situation | Use instead |
|---|---|
| Component variants, slots, `cn`/tailwind-merge, CVA or design-system boundaries | `tailwindcss-components` |
| Consistency, duplication, formatting, ordering, dead CSS, output budgets or review gates | `tailwindcss-quality` |
| Choosing the major, integration or migration strategy at project level | `tailwindcss` |
| Hand-written cascade, layers, specificity or custom-property architecture | `html-css-css` |
| Visual language, brand palette or typography decisions | `ui-ux-design` (planned) |
| Theme variables inside a copied shadcn/ui system | `shadcn-ui-customization` |
| Bundler installation unrelated to Tailwind configuration | The detected build skill |

This capability does not write component APIs, choose a design system or perform a full output-quality review.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Installed major | `node_modules/tailwindcss/package.json`, lockfile, integration packages. |
| CSS entry | File containing `@import "tailwindcss"` (v4) or `@tailwind` directives (v3). |
| Token sources | `@theme`, `:root`, imported theme files, `tailwind.config.js`, presets, plugins. |
| JavaScript config | Present? Loaded with `@config`? Or inert in a v4 project? |
| Content sources | Automatic detection, `content` globs, `@source`, `source(none)`, ignored packages. |
| Variants | Breakpoints, custom variants, dark mode selector, container queries, prefix. |
| Plugins | CSS `@plugin`, JavaScript config plugins, versions and v4 support. |
| Browser matrix | v4 baseline or a legacy matrix that requires v3.4. |
| Migration state | Upgrade tool run? Mixed directives? Deprecated utilities still in markup? |
| Acceptance | Token values, rendered states, themes, container widths and the check that proves them. |

Read-only discovery:

```bash
node -p "require('./node_modules/tailwindcss/package.json').version" 2>/dev/null
rg -n '@theme|@source|@config|@plugin|@custom-variant|@utility|@import "tailwindcss"' src app styles --glob '*.css'
rg -n 'theme:|content:|safelist:|darkMode:|prefix:|plugins:' . --glob 'tailwind.config.*'
rg -n 'dark:|@container|@sm:|@max-|tw:' src --glob '*.{html,jsx,tsx,vue,svelte,astro}'
```

Do not assume `tailwind.config.js` is active in v4; it is loaded only through `@config`.

## Workflow

1. **Establish the major and entry point.** Read the installed version and the stylesheet that imports Tailwind. A v4 answer must not use v3 config syntax.
2. **Inventory current tokens.** List `@theme` keys, plain `:root` variables, JavaScript theme extensions and plugin-provided values. Note which generate utilities and which are only consumed by custom CSS.
3. **Choose the token model.** Use `@theme` for values that should create utilities and variants. Use `:root` for values with no utility API. Separate primitives from semantic aliases where both exist.
4. **Fix source detection before adding classes.** Confirm the working directory and ignored paths, then add `@source` for external or monorepo packages. Replace dynamic class construction with static maps.
5. **Define variants deliberately.** Use documented breakpoints and variants first. Add `@custom-variant` only for a real product concept such as a theme or density mode.
6. **Choose the dark mode contract.** Keep the media default when the OS preference is enough. Use a class or data attribute only when users must toggle and a pre-paint script is in place.
7. **Handle arbitrary values as exceptions.** Prefer a token or a registered utility. When an arbitrary value is necessary, use the correct type hint and whitespace rules.
8. **Load plugins compatibly.** Prefer CSS-first configuration in v4; use `@plugin` for maintained JavaScript plugins. Do not carry a v3 plugin forward without checking its v4 release.
9. **Migrate in a separate change.** Follow the migration sequence in the reference; do not mix token redesign with the major upgrade.
10. **Verify compiled output.** Confirm token variables, generated utilities, variants and source coverage in the production build.

### Theme tokens and CSS variables

```css
@import "tailwindcss";

@theme {
  --font-display: "Satoshi", sans-serif;
  --breakpoint-3xl: 120rem;
  --color-brand-50: oklch(0.98 0.02 250);
  --color-brand-600: oklch(0.55 0.19 255);
  --radius-card: 0.875rem;
  --shadow-card: 0 8px 30px rgb(0 0 0 / 0.08);
}

:root {
  --header-height: 4rem;
}
```

| Namespace | Generates |
|---|---|
| `--color-*` | `bg-*`, `text-*`, `border-*`, `fill-*`, `stroke-*` and related color utilities. |
| `--font-*` | `font-*` family utilities. |
| `--text-*` | `text-*` size utilities; `--text-*--line-height` pairs a line height. |
| `--font-weight-*`, `--tracking-*`, `--leading-*` | Weight, letter-spacing and line-height utilities. |
| `--breakpoint-*` | Responsive variants such as `3xl:*`. |
| `--container-*` | Container query variants such as `@sm:*` and `max-w-*` sizes. |
| `--spacing-*` | Spacing and sizing utilities. |
| `--radius-*`, `--shadow-*`, `--blur-*`, `--ease-*`, `--animate-*` | Matching visual and motion utilities. |

Rules that prevent drift:

- `@theme` must be top-level, not nested in a selector or media query.
- Override a default by redefining its variable. Remove a namespace with `--color-*: initial`; remove the whole default theme with `--*: initial`.
- Use `@theme inline` when a token aliases another variable and utilities should use the value rather than a second indirection.
- Use `@theme static` when every variable must be emitted even if no utility uses it.
- Theme variables become CSS variables, so custom CSS and JavaScript can read them with `var()` and `getComputedStyle`.
- With a prefix, configure tokens without the prefix; generated variables receive it. Classes use `tw:flex` in v4 and `tw-flex` in v3.

### Variants, content and dark mode

- Responsive variants are mobile-first. Unprefixed utilities apply everywhere; `md:` applies at the breakpoint and above. Use `max-md:` or `md:max-lg:` for ranges.
- Container queries require `@container` on the parent. Use `@sm`, `@max-md`, `@sm/main` with named containers, and `@container-size` for block-size units.
- `@custom-variant` defines a new variant. `@variant` applies an existing variant inside custom CSS.
- The default `dark` variant follows `prefers-color-scheme`. For a manual toggle use `@custom-variant dark (&:where(.dark, .dark *));` or a data-attribute selector, plus a pre-paint script.
- Automatic content detection scans the working tree but skips `.gitignore` entries, `node_modules`, binary files, CSS files and lockfiles. Add `@source` for excluded packages; use `source(none)` only with a complete explicit list.
- v4 has no `safelist` option. Use `@source inline("...")` with brace expansion for classes that cannot appear literally, and narrow the pattern.

### Migration

A v4 migration is a separate, reversible change:

1. Record the browser matrix and confirm v4 support (Chrome 111+, Safari 16.4+, Firefox 128+).
2. Record a baseline: screenshots, compiled CSS size, build time and console warnings.
3. Run `npx @tailwindcss/upgrade` on a branch with Node.js 20 or newer, then review the diff.
4. Replace `@tailwind` directives with `@import "tailwindcss"` and move theme values to `@theme` or load the old config with `@config`.
5. Apply the renamed utilities and default changes from the upgrade guide.
6. Fix `@apply` in CSS modules and SFC style blocks with `@reference`.
7. Verify against the baseline and keep the old branch available for rollback.

If a required plugin has no v4-compatible release, stop and stay on v3.4 rather than forking it silently.

## Correctness, accessibility and performance

- **Correctness:** a token is correct when its utility exists and resolves to the intended value. Check both the generated class and the CSS variable.
- **Version-dependent:** `@theme`, `@source`, `@custom-variant`, `@utility`, `@plugin`, prefix syntax and browser requirements are v4. v3 uses `tailwind.config.js` and `@tailwind` directives. State the major in every recommendation.
- **Accessibility:** dark mode must preserve contrast, not merely invert colors. Keep focus indicators visible in both themes, test forced-colors mode, and use `motion-reduce` for non-essential animation. `outline-hidden` preserves the v3 invisible-outline behavior; `outline-none` truly removes it.
- **Performance:** every added namespace can multiply utilities. Remove unused default namespaces when a constrained palette is intended, avoid broad `@source inline()` ranges, and exclude large irrelevant trees from scanning.
- **Security:** theme variables and class names ship to the browser. Never store secrets or personal data in token names or values. Never interpolate untrusted input into arbitrary properties such as `[background:url(...)]`.
- **Maintainability:** one token vocabulary, one dark mode mechanism and one prefix decision. Document semantic aliases and deprecate old tokens with a migration note.

## Failure modes and recovery

| Failure | Likely cause | Recovery |
|---|---|---|
| New theme key produces no utility | Wrong namespace, nested `@theme`, or malformed variable name | Move `@theme` to the top level; use a documented namespace; rebuild and search the CSS. |
| Utility exists but resolves to the wrong value | `var()` indirection or a missing `inline` option | Use `@theme inline` when aliasing variables; inspect the computed value. |
| Removing a color breaks many screens | Namespace reset removed defaults still in use | Restore the namespace or migrate consumers to semantic tokens in a separate change. |
| Classes from a package are missing | Package is ignored by detection | Add `@source "../node_modules/@scope/pkg"` or publish compiled CSS. |
| Dynamic class names never appear | Text scan cannot evaluate concatenation | Use complete class names in a static map; reserve `@source inline()` for exceptions. |
| Dark toggle does nothing | Default media variant still active | Add the `@custom-variant` override and confirm the selector matches an ancestor. |
| Theme flashes on load | Class applied after first paint | Add an inline head script; keep the CSS toggle deterministic. |
| Container variant does nothing | Parent lacks `@container` or named container mismatch | Mark the parent; use the matching named variant. |
| v4 project ignores config edits | JavaScript config is not auto-detected | Load it with `@config` or move values into `@theme`. |
| v3 advice applied to v4 | Major not discovered | Re-read the entry stylesheet and integration package before changing anything. |

Report `blocked` when the major, entry stylesheet, plugin compatibility or browser matrix cannot be established. Do not claim a token or variant works without compiling the project.

## Verification and completion criteria

- The resolved Tailwind major and integration package are recorded.
- The production build completes and the compiled CSS contains the expected variables, utilities and variants.
- Token values match the design at the computed-style level in the browser.
- Light, dark, forced-colors, reduced-motion and container-width states are checked where relevant.
- Source coverage is proven by a class from every registered root; dynamic classes have static maps.
- Compiled CSS size and build time are compared before and after when tokens or sources changed.
- Migration changes are separated from feature changes and have a rollback path.

Complete when the configuration is version-valid, the compiled output proves the change, affected surfaces render correctly across the declared states, and the report lists commands, evidence and untested areas.

## Related first-party skills

- `tailwindcss` — family context, major and integration selection.
- `tailwindcss-components` — component variants and class composition once tokens exist.
- `tailwindcss-quality` — token discipline, duplication, output size and review gates.
- `html-css-css` — custom-property, cascade and layer mechanics outside Tailwind.
- `frontend-components` — framework-neutral component contracts.
- `shadcn-ui-customization` — theme variables in a copied shadcn/ui system.
- `ui-ux-design` (planned) — palette, typography and visual-language decisions.
- `frontend-performance` (planned) — measured CSS and rendering cost.

## External recommendations

None. Official Tailwind CSS documentation and the first-party family cover this capability. No external skill is required or bundled. If a project already uses an approved external recommendation, treat it as optional and keep these rules as the fallback.

## Sources

- Tailwind CSS documentation, v4.3: Theme variables, Detecting classes in source files, Functions and directives, Dark mode, Responsive design, Adding custom styles, Compatibility, Upgrade guide, Installation. Accessed 2026-12-07.
- Version anchor recorded at authoring: `tailwindcss` 4.3.5 (`latest`) and 3.4.19 (`v3-lts`), with the v4 integration packages at 4.3.5, checked 2026-12-07. Re-check the installed version before acting.
- Vite documentation, v8.4.1: Features (CSS, PostCSS, CSS Modules). Accessed 2026-12-07.
- PostCSS documentation, postcss.org/docs. Accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Theme tokens and CSS variables](references/theme-and-tokens.md) | Designing `@theme` namespaces, CSS variable strategy, dark mode tokens or prefix behavior. |
| [Variants, content and arbitrary values](references/variants-and-content.md) | Fixing source detection, safelists, custom variants, breakpoints, container queries or arbitrary values. |
| [Migration](references/migration.md) | Planning or executing a v3→v4 migration, including breaking changes and rollback. |
| [Failure modes](references/failure-modes.md) | Diagnosing missing tokens, classes, variants, dark mode or oversized output. |
