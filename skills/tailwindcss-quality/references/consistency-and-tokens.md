# Consistency and tokens

## When to load this reference

Load when auditing a Tailwind codebase for repeated recipes, inconsistent spacing or breakpoints, raw palette values, arbitrary-value drift, dark-mode gaps or competing component conventions. Use it to decide what should become a token, a component variant or a documented one-off.

## Define the vocabulary first

A quality review needs a shared name for each layer; otherwise “consistent” means “like my favourite screen.”

| Layer | Owns | Example | Change owner |
|---|---|---|---|
| Primitive token | A raw value with no product meaning | `--spacing`, `--radius`, palette step | Design-system owner |
| Semantic token | A role that maps to a raw value | `--color-primary`, `--color-destructive` | Design-system or theme owner |
| Component recipe | A component's closed appearance | Button `intent`/`size` | Component owner |
| Call-site utility | Placement and one-off adjustment | `mt-6`, `max-w-prose`, grid span | Page or feature owner |
| Local exception | A documented one-off | A campaign banner's custom gradient | Feature owner, with a reason |

Consistency does not mean “every value is a token.” It means each value is used at the right layer and the same role does not acquire three different names.

## Find duplication before extracting

Repeated strings are evidence, not automatically a component. Group them by meaning.

```bash
# Repeated arbitrary values are a common drift signal.
rg -o '\[[^]]+\]' src app --glob '*.{tsx,jsx,vue,svelte,html}' | sort | uniq -c | sort -nr | head -40

# Repeated palette utilities can reveal bypassed semantic tokens.
rg -o '(bg|text|border|ring)-(red|blue|green|zinc|slate|gray)-[0-9]+' src app | sort | uniq -c | sort -nr | head -40

# Repeated class attributes are a coarse duplication signal, not proof.
rg -o 'className="[^"]+"' src app --glob '*.{tsx,jsx}' | sort | uniq -c | sort -nr | head -30
```

Interpretation:

| Pattern | Likely action |
|---|---|
| Same full recipe in several components | Extract a component or a shared variant |
| Same layout fragment (`flex items-center gap-2`) | Often fine to repeat; it is cheap and local |
| Same arbitrary value (`text-[13px]`, `p-[18px]`) | Promote to a token or align to the scale |
| Same breakpoint override in many places | Reconsider the layout or add a container/layout primitive |
| Same dark-mode override everywhere | Fix the semantic token instead |

Do not extract a component solely because two class strings share three utilities. Tailwind is designed for local repetition of small, readable fragments.

## Token discipline

A semantic token should answer “what role?” not “what color?”.

```css
@theme inline {
  --color-surface: var(--surface);
  --color-surface-foreground: var(--surface-foreground);
  --color-danger: var(--danger);
  --color-danger-foreground: var(--danger-foreground);
}

:root {
  --surface: oklch(0.99 0 0);
  --surface-foreground: oklch(0.2 0 0);
  --danger: oklch(0.58 0.22 25);
  --danger-foreground: oklch(0.99 0 0);
}

.dark {
  --surface: oklch(0.18 0 0);
  --surface-foreground: oklch(0.96 0 0);
  --danger: oklch(0.7 0.17 25);
  --danger-foreground: oklch(0.15 0 0);
}
```

Rules:

- Define the light and dark value together. A token without a dark value inherits the light value, which may be unreadable.
- Keep surface and foreground as a pair. Mixing a foreground token with an unrelated surface is how contrast defects enter.
- Do not name tokens after a component (`--button-blue`) unless the value is truly component-specific.
- Do not create a token for every arbitrary value. Promote when the value recurs or carries a role.
- Remove unused tokens deliberately; a token namespace that still generates utilities is not free.
- Keep the radius scale derived from one base where the design system does (`--radius-sm` … `--radius-4xl` with `calc()`), rather than hardcoding per component.

## Arbitrary values: a policy, not a ban

Arbitrary values are appropriate for a genuine one-off, a calculated relationship or a value the scale cannot express. They become debt when they bypass a role that already exists.

| Use | Acceptable? | Better option |
|---|---|---|
| `w-[calc(100%-2rem)]` for a real container relationship | Yes | Keep it local and comment why |
| `text-[13px]` repeated across the app | No | Use the type scale or add a role token |
| `bg-[#0b5fff]` for a brand color repeated in ten places | No | Brand or semantic color token |
| `grid-cols-[1fr_auto]` for one layout | Yes | Keep it local |
| `p-[18px]` repeated in a spacing system built on 4px | No | Align to `p-4`/`p-5` or add a token |
| `shadow-[0_1px_0_0_theme(colors.black/5)]` for a one-off inset | Usually | Prefer a named shadow token if it recurs |

Count arbitrary values as a trend, never a score. Ask whether the value has a role, recurs and is understandable.

## Dark-mode parity

Audit the token map, then the components that override it.

| Check | Evidence |
|---|---|
| Every semantic token has a dark value or intentionally inherits | The `.dark` block and the compiled variables |
| Text/surface pairs were designed together | Contrast measurement in both themes |
| Components do not use `bg-white dark:bg-black` as a substitute for tokens | Search for raw palette utilities with a `dark:` twin |
| Borders, inputs, rings and disabled states remain visible | Screenshots and computed styles in dark mode |
| Charts and status colors remain distinguishable | Non-color encoding plus a dark-mode check |
| Native controls and scrollbars follow the theme | `color-scheme` and browser rendering |
| First paint does not flash the wrong theme | Boot script, SSR output and storage behaviour |

A dark theme that only inverts the page background usually leaves cards, popovers, inputs, menus and focus rings inconsistent.

## Spacing, type and breakpoints

| Dimension | Consistency signal | Common drift |
|---|---|---|
| Spacing | Values come from one scale or a documented exception | `p-[18px]`, `gap-[10px]`, mixed `space-y` and `gap` |
| Type | A small set of roles, not per-screen font sizes | `text-[13px]`, `text-[15px]`, arbitrary line heights |
| Radius | One base scale, nested radii calculated | Every card using a different `rounded-[…]` |
| Shadow | A small elevation set tied to surfaces | A new shadow per popover |
| Breakpoints | Named project breakpoints, container queries for components | Component-specific pixel breakpoints |
| Motion | Shared durations/easing, reduced-motion policy | One-off `duration-[…]` and no reduced-motion path |
| Z-index | Named layers for overlays and sticky UI | `z-[9999]` escalation |

Escalating a value is a signal that the layer model is missing. Add a named layer or fix the stacking context; do not keep adding nines.

## Component convention audit

For each shared component, compare the same contract across siblings:

- Is the variant vocabulary consistent (`intent` vs `variant` vs `tone`; `size` vs `scale`)?
- Are defaults documented and consistent with the rendered default?
- Does each component merge `className` in the same position?
- Does each component use the same focus treatment and disabled policy?
- Do slots use the same naming (`header`, `title`, `body`, `footer`) and fallback behaviour?
- Are loading and invalid states represented the same way?
- Do variants map to semantic tokens, or does one component reach for raw palette values?

A component that is internally consistent but disagrees with its siblings is still a design-system inconsistency. Record the convention before “fixing” one component in isolation.

## Prioritize by user impact

| Priority | Example | Why |
|---|---|---|
| Blocking | Contrast failure, invisible focus, broken dark mode on a core flow | Users cannot perceive or operate the interface |
| High | Repeated raw colors that will break a rebrand, missing states | Broad inconsistency and future cost |
| Medium | Arbitrary spacing/type drift, inconsistent variant names | Maintainability and visual polish |
| Low | One-off values with a clear local reason | Local, bounded and documented |

Fix a broken focus ring or dark surface before renaming utilities; access comes first.

## Review checklist

- The token map has one role per semantic name and a dark value where needed.
- Repeated recipes are either extracted or explicitly accepted as local fragments.
- Arbitrary values are bounded, explainable and not replacing existing roles.
- Spacing, type, radius, shadow and z-index follow a small documented scale.
- Component conventions agree across siblings.
- Dark mode, focus, disabled and invalid states were included in the audit.
- Every accepted exception has an owner and a reason.

## Sources

- Tailwind CSS documentation, v4.3: Theme variables, Colors, Adding custom styles, Dark mode, Detecting classes in source files. Accessed 2026-12-07. <https://tailwindcss.com/docs>
- shadcn/ui theming documentation, semantic token pairs and radius scale. Accessed 2026-12-07. <https://ui.shadcn.com/docs/theming>
- W3C, WCAG 2.2, W3C Recommendation 12 December 2024; contrast and focus criteria. Accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
