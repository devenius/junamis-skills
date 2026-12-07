---
name: shadcn-ui-customization
description: "Use when theming or extending copied shadcn/ui components: semantic CSS variables, @theme tokens, variants and sizes, composition wrappers, dark mode, brand palettes and upgrade-safe overrides. Covers the project-owned component layer without re-teaching component contracts or accessibility audit method."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shadcn-ui
  category: web-frontend
  kind: capability
---

# shadcn/ui customization

## Purpose and activation

Own the visual and API customization layer of a project that has copied shadcn/ui components into its repository. The deliverable is a small, reversible change to tokens, variants, wrappers or dark-mode behavior, with the component source still recognizable against upstream and with before/after evidence in both themes.

Activate when:

- the project needs a brand palette, typography, radius or density that differs from the generated theme;
- a copied component needs a new variant, size or state that the project will use repeatedly;
- an app-specific wrapper should add product semantics without forking the primitive;
- dark mode, system preference, multi-brand theming or a theme toggle is missing or broken;
- an existing override is hard to maintain because it edits internals, duplicates classes or drifts from upstream;
- a theme or preset is being applied and the resulting diff must be reviewed.

## When not to use

- Broad shadcn/ui setup, CLI choice, primitive base or architecture: use the `shadcn-ui` family entry point.
- Component API design, slots, controlled/uncontrolled contracts or compound structure: use `frontend-components`.
- Accessibility audit method, keyboard model, focus policy or assistive-technology testing: use `frontend-accessibility`; this skill owns only the theme and component wiring that affects it.
- Tailwind installation, content detection, plugin setup or a v3 to v4 migration: use `tailwindcss-configuration`.
- Consuming, publishing or securing a registry: use `shadcn-ui-registry`; verification suites and upgrade regression: use `shadcn-ui-validation`.
- Taste, layout composition, copy or interaction design without a concrete component change: use the design and layout skills instead.
- A one-off class on a single page: change the call site; do not grow the design system for it.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Install state | `components.json` exists; copied `ui` files are in the repository; the shadcn CLI version or pinned invocation; whether components were added by CLI, preset or copy-paste. |
| Immutable choices | `style`, `tailwind.baseColor` and `tailwind.cssVariables` cannot be changed after initialization; record them before proposing a theme rewrite. |
| Tailwind | Installed major; CSS entry file from `tailwind.css`; `tailwind.config` is blank for v4; whether `@theme`, `@custom-variant` and `@import "shadcn/tailwind.css"` are present. |
| Primitive base | Base UI, Radix or React Aria; the installed package and component imports; do not assume a primitive API or `asChild` behavior across bases. |
| Component ownership | Git history of each copied file, local modifications, `data-slot` attributes, variant helper (`cva` or other), `cn` utility and import aliases. |
| Theme map | Current `:root` and `.dark` tokens, semantic pairs, radius scale, chart tokens, fonts, focus ring and any brand tokens already added. |
| Dark mode | How `.dark` or a data attribute is applied, the theme provider, storage key, system-preference handling, SSR behavior and flash-of-wrong-theme evidence. |
| Brand constraints | Approved palette, contrast obligations, multi-brand or white-label requirements, print or high-contrast needs, and who approves visual change. |
| Consumers and tests | Pages and components that consume the changed tokens or variants; visual, unit and accessibility checks available. |
| Acceptance | The exact screens and states that must look and behave correctly, in which themes and viewports. |

Inspect at least one copied component end to end and its upstream diff before editing. A token change can affect every component; a variant change can affect only its consumers.

## Workflow

1. **Freeze a baseline.** Work on a branch. Record the CLI invocation, `components.json`, the CSS entry, the primitive package and the files to change. Capture the current light and dark rendering of affected screens.
2. **Choose the lowest-risk layer.** Prefer, in order: semantic token override, call-site variant/class, thin app wrapper, edit inside the copied component, then a maintained fork. Use the first layer that fully solves the need; do not fork for a color.
3. **Design the token.** Use semantic background/foreground pairs such as `primary`/`primary-foreground`; define values under `:root` and `.dark`; expose them to Tailwind with `@theme inline` and `--color-*`. Keep `--radius` as the single radius source and derive the scale from it. Do not use one token for unrelated meanings.
4. **Extend variants as a closed set.** If the component already uses a variant helper, add named values there and keep existing names, defaults and `data-slot` attributes. Prefer one `variant` and one `size` over new booleans. Put product-only combinations in a wrapper, not in every primitive.
5. **Wrap for product semantics.** A wrapper may add labels, analytics, permission-aware rendering or a fixed composition. It must forward props, refs and accessibility attributes as the framework requires, and must not reimplement the primitive's keyboard or focus behavior.
6. **Handle dark mode explicitly.** Apply `.dark` (or the configured data attribute) at the document root, declare the matching `@custom-variant dark`, and use a theme provider that resolves system preference before paint. Set `color-scheme` so native controls and scrollbars match. Verify first paint with JavaScript disabled or delayed.
7. **Add brand without collapsing semantics.** Keep brand tokens separate from role tokens, or map brand values into role tokens deliberately. Scope multi-brand themes with a selector or data attribute instead of duplicating component files. Check chart and sidebar tokens as part of the theme.
8. **Check the states, not only the default.** Exercise hover, focus-visible, active, selected, disabled, invalid, loading, destructive and dark equivalents. Confirm the focus ring and destructive color remain distinguishable.
9. **Review the diff and record evidence.** Keep the change limited to tokens, variants or the wrapper. Note any divergence from upstream and how a future `shadcn add` would interact with it.

### Override decision table

| Need | First choice | Avoid |
|---|---|---|
| Different brand colors | Remap semantic tokens in CSS | Rewriting `bg-*` classes across components |
| Different corner shape | Change `--radius` | Per-component `rounded-[...]` values |
| New repeated button style | Add a closed variant to the copied component | A boolean prop per screen |
| Product label or permission logic | Wrapper component | Editing the primitive to fetch data |
| Different markup semantics | Compose with the primitive's supported slot or `asChild` | Copying the primitive and changing its role |
| One screen only | Classes at the call site | A global token with a misleading name |
| Different brand per tenant | Scoped theme selector or data attribute | Multiple copied component trees |

## Correctness, security and performance

**Correctness**

- Every `var(--token)` must be defined in the scope where it is used; a missing token often fails silently to an inherited or initial value.
- Tailwind only generates utilities it can detect. Do not construct class names by string concatenation; write complete class names or use a documented variant map.
- `@theme inline` is required when a theme variable references another runtime variable; otherwise the utility can resolve in the wrong scope.
- `cn` resolves conflicting utilities by order. Put caller overrides after base classes and verify the result instead of assuming the last class in source wins.
- Components copied by the CLI may be overwritten by a later `add --overwrite`; local edits are not upstream. Keep them small and documented.
- Theme-dependent values on the server must be deterministic or resolved before hydration; do not read `localStorage` during render.

**Security**

- Theme input is code-adjacent: never interpolate untrusted user text into a `<style>` element, CSS custom property value or class name without an allowlist.
- Do not put secrets, internal URLs or personal data in token names, CSS comments or example themes.
- A theme preset or registry item is third-party code; inspect the payload and changed files before applying it. Registry trust and dependency review belong to `shadcn-ui-registry`.

**Performance and accessibility**

- Prefer CSS variables and static classes over runtime style recalculation. Avoid a large theme provider for a purely CSS theme.
- Keep font loading and token count proportionate; unused token layers add CSS without improving the design.
- Check text and non-text contrast for every semantic pair in both themes, including focus rings, borders, disabled states and charts. Color must not be the only signal.
- Respect `prefers-reduced-motion` when theme transitions or animated theme toggles are added. Verify forced-colors mode where the project supports it.
- Theme changes can change target size and reflow; validate narrow widths and 200% zoom after a density change.

Version-dependent advice: `components.json` keys, presets, base libraries and Tailwind syntax differ across shadcn/ui and Tailwind majors. `style`, `baseColor` and `cssVariables` are installation-time choices. Read the installed configuration and the matching docs instead of applying v3 or older-base advice.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Token typo or missing definition | Utility exists but renders transparent or inherited | Define the token in `:root` and `.dark`; inspect computed styles |
| Raw palette classes in shared components | Dark mode or brand change misses some surfaces | Replace with semantic utilities; keep raw colors for illustrations only |
| Dark selector mismatch | `.dark` exists but `dark:` utilities never apply | Align the applied class/data attribute with the `@custom-variant` selector |
| Flash of wrong theme | Light flash before dark preference applies | Resolve theme before paint, set `color-scheme`, suppress hydration warning only where required |
| Local edit overwritten | A later `add` replaces the customized file | Reapply the small diff or move the change to a wrapper/token; record ownership |
| Variant edit breaks consumers | Existing names or defaults changed | Restore the public values; add rather than rename |
| Focus ring disappears on brand surface | Keyboard focus is invisible | Use a ring token with sufficient contrast; test both themes |
| Brand token reused as a role | Warning color becomes the primary action color | Separate brand and semantic roles; map deliberately |
| Wrapper reimplements behavior | Keyboard, focus or ARIA regresses | Delegate to the primitive; wrapper only adds composition and data |
| Multi-brand by duplicated files | Fixes diverge across tenants | Scope one token set with a selector or data attribute |
| Theme preset overwrites local work | Unexpected component and CSS diff | Apply on a branch, review the diff, keep or revert per file |

When a theme cannot be verified in the target browser, dark mode or assistive technology, state that gap rather than claiming the result.

## Verification and completion criteria

Complete when:

- the changed token, variant or wrapper is traceable to the acceptance criteria and the smallest reasonable layer;
- light and dark renderings of every affected screen and state are captured and reviewed;
- semantic pairs meet the project's contrast target, including focus, disabled, destructive and chart colors;
- the theme applies before first paint and survives reload, system-preference change and JavaScript-disabled first render;
- keyboard focus, reduced motion and narrow/zoomed layouts still behave correctly;
- build, type-check, lint and the relevant component or visual tests pass, or pre-existing failures are shown;
- the upstream diff is recorded and a future `shadcn add` interaction is understood;
- any unverified browser, theme or assistive-technology gap is reported.

## Related first-party skills

Load only what the task needs.

- `shadcn-ui` (family): copy-in model, CLI, primitive base and family-level decisions.
- `tailwindcss` and `tailwindcss-configuration`: CSS-first setup, `@theme`, variants, content detection and migration.
- `tailwindcss-components`: variant helpers, slots and class merging patterns beyond shadcn/ui.
- `frontend-components`: component contract, composition and controlled/uncontrolled behavior.
- `frontend-accessibility`: contrast, focus, keyboard and assistive-technology verification.
- `react`: framework-specific refs, client boundaries and hydration details.
- `shadcn-ui-registry`: consuming or publishing themes and components safely.
- `shadcn-ui-validation`: regression, upgrade and visual checks after the change.

## External recommendations

None. The parent `shadcn-ui` family records the two optional catalog recommendations (`shadcn-official` and `shadcn-community`); this capability adds none of its own. They are optional, disabled by default, never bundled, and do not replace the official documentation or project evidence.

## Sources

- shadcn/ui, *Theming*, accessed 2026-12-07. <https://ui.shadcn.com/docs/theming>
- shadcn/ui, *components.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- shadcn/ui, *Dark Mode: Next.js*, accessed 2026-12-07. <https://ui.shadcn.com/docs/dark-mode/next>
- shadcn/ui, *Button*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components/radix/button>
- Tailwind Labs, *Theme variables*, accessed 2026-12-07. <https://tailwindcss.com/docs/theme>
- Tailwind Labs, *Dark mode*, accessed 2026-12-07. <https://tailwindcss.com/docs/dark-mode>
- npm, *shadcn 4.24.1 package metadata*, published package inspected 2026-12-07. <https://registry.npmjs.org/shadcn/latest>

## Reference map

| File | Load when |
|---|---|
| [Theme and CSS variables](references/theme-and-css-vars.md) | Designing token layers, adding `@theme` tokens, radius, contrast or multi-brand mapping |
| [Variants and wrappers](references/variants-and-wrappers.md) | Extending a copied component, adding a variant or deciding between call site, wrapper and fork |
| [Dark mode and brand](references/dark-mode-and-brand.md) | Wiring the theme provider, avoiding FOUC, scoping a brand or theming charts and sidebars |
| [Failure modes](references/failure-modes.md) | A token, variant, dark mode or override is not rendering or is hard to maintain |
