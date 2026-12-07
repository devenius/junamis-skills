# Theme and CSS variables

## When to load this reference

Load when choosing where a visual value should live, adding or renaming a theme token, remapping a brand palette, changing radius or typography, or diagnosing a utility that renders the wrong color in one theme. Load before editing component classes across the repository.

## Token layers

Keep four layers distinct. A value should move down this list only when it has a stable meaning.

| Layer | Example | Owner | Rule |
|---|---|---|---|
| Raw palette | `--brand-600`, `--sand-100` | Brand/design | Values only; no component imports them directly |
| Semantic role | `--primary`, `--background`, `--destructive` | Theme | Paired with `-foreground`; components consume this layer |
| Component alias | `--button-primary-bg` | Component family | Only when a component needs a role the theme cannot express |
| Utility mapping | `--color-primary: var(--primary)` | Tailwind `@theme` | Exposes a role to `bg-*`, `text-*`, `border-*`, `ring-*` |

A component that uses `bg-blue-600` bypasses every layer. A new brand color usually belongs in the raw palette and is then mapped into an existing semantic role, not added as a second meaning for `primary`.

## Theme file anatomy

For a Tailwind v4 project, the CSS entry configured by `components.json` `tailwind.css` typically contains:

```css
@import "tailwindcss";
@import "shadcn/tailwind.css";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
}

:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
}
```

The exact scaffold varies by preset, base and style. Verify the installed file before editing; do not paste a scaffold over local tokens.

`@theme inline` is deliberate: the theme variable references another runtime variable, so the generated utility should keep the `var(...)` reference rather than resolve the value where the theme is declared. Without `inline`, a token defined on an ancestor can resolve in the wrong scope.

## Semantic pairs

| Surface token | Foreground token | Typical consumers |
|---|---|---|
| `background` | `foreground` | Page shell, default text |
| `card` | `card-foreground` | Panels, cards, settings groups |
| `popover` | `popover-foreground` | Menus, popovers, dialogs |
| `primary` | `primary-foreground` | Default action, selected state, brand emphasis |
| `secondary` | `secondary-foreground` | Lower-emphasis filled action |
| `muted` | `muted-foreground` | Helper text, empty states, subdued surfaces |
| `accent` | `accent-foreground` | Hover, focus and selected surfaces |
| `destructive` | `destructive-foreground` where present | Destructive actions and invalid emphasis |
| `sidebar` | `sidebar-foreground` | Sidebar shell |
| `sidebar-primary` | `sidebar-primary-foreground` | Active sidebar item and CTA |
| `sidebar-accent` | `sidebar-accent-foreground` | Sidebar hover and selected rows |

`border`, `input`, `ring` and the `chart-1` through `chart-5` tokens do not always have a foreground pair. Check how the installed component consumes them before adding one.

## Add a token without breaking the theme

1. Choose the semantic name and its pair. `warning` needs `warning-foreground` if text sits on it.
2. Define both values under `:root` and `.dark`.
3. Expose the utility in `@theme inline`.
4. Use the utility in the smallest number of components that share the meaning.
5. Check the pair in both themes and in any scoped brand.

```css
:root {
  --warning: oklch(0.84 0.16 84);
  --warning-foreground: oklch(0.28 0.07 46);
}

.dark {
  --warning: oklch(0.41 0.11 46);
  --warning-foreground: oklch(0.99 0.02 95);
}

@theme inline {
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
}
```

Now `bg-warning` and `text-warning-foreground` exist. A typo such as `--color-warning-foreground` missing from `@theme inline` leaves the class unavailable; a typo in `var(--warning-foreground)` leaves the value unresolved. Inspect the computed style instead of assuming the CSS applied.

## Radius, type and density

- `--radius` is the base. Derive `radius-sm` through `radius-4xl` from it so one change updates cards, inputs, buttons and popovers consistently.
- Do not hardcode `rounded-[10px]` in shared components; it escapes the scale and survives theme changes.
- Fonts belong in theme variables or a font item, not a one-off `style` attribute. Check that the font actually loads before changing metrics.
- Density changes spacing and target size together. Verify 320 CSS px reflow, 200% zoom and touch targets after reducing padding.

## Brand mapping

Map brand values into semantic roles instead of replacing role names:

```css
:root {
  --brand-500: oklch(0.62 0.19 255);
  --brand-600: oklch(0.54 0.21 255);
  --primary: var(--brand-600);
  --primary-foreground: oklch(0.99 0 0);
}
```

For multi-brand or white-label, scope the role overrides and keep one component tree:

```css
[data-brand="acme"] {
  --primary: var(--acme-primary);
  --primary-foreground: var(--acme-primary-foreground);
  --ring: var(--acme-ring);
}
```

Do not duplicate copied components per brand. If a brand changes only a few roles, it should not fork the component API.

## Contrast and color checks

WCAG 2.2 requires 4.5:1 for normal text, 3:1 for large text and 3:1 for non-text interface indicators such as focus rings and control boundaries. These are thresholds, not a claim that a theme passes; measure the actual pair.

Check every semantic pair in both themes, then check:

- focus ring against the adjacent surface and the control;
- destructive text and background, including hover;
- disabled text and border, without relying on opacity alone;
- chart series against each other and the background, plus a non-color cue;
- text over images, gradients and translucent overlays.

## Tailwind v3 versus v4

| Concern | Tailwind v3 | Tailwind v4 |
|---|---|---|
| Theme config | `tailwind.config.js` `theme.extend` | `@theme` in CSS |
| CSS entry | `@tailwind base/components/utilities` | `@import "tailwindcss"` |
| Color variables | Often `hsl(var(--token))` | Direct `var(--token)` in `@theme inline` |
| Dark variant | `darkMode` config | `@custom-variant dark (...)` |
| Content detection | `content` globs | Automatic detection, with explicit sources where needed |

Do not apply a v3 JavaScript config recipe to a v4 project or the reverse. The shadcn CLI writes a blank `tailwind.config` for v4; treat a non-empty config as evidence to investigate, not as a default to edit.

## Review checklist

- Every changed token has one semantic meaning and a defined scope.
- Raw palette values are not consumed directly by shared components.
- `:root`, `.dark` and `@theme inline` agree on names.
- The radius scale derives from one base.
- Contrast was measured for text, focus and non-text indicators in both themes.
- Brand overrides are scoped and do not duplicate components.
- No secret, internal URL or personal data appears in CSS comments or token names.

## Sources

- shadcn/ui, *Theming*, accessed 2026-12-07. <https://ui.shadcn.com/docs/theming>
- shadcn/ui, *components.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- Tailwind Labs, *Theme variables*, accessed 2026-12-07. <https://tailwindcss.com/docs/theme>
- Tailwind Labs, *Dark mode*, accessed 2026-12-07. <https://tailwindcss.com/docs/dark-mode>
- W3C, *WCAG 2.2*, Recommendation 12 December 2024: SC 1.4.3, 1.4.11, 2.4.13; accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
