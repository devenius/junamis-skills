# Theme tokens and CSS variables

## When to load this reference

Load when adding, renaming or removing design tokens; choosing between `@theme` and `:root`; aliasing brand variables; building semantic light/dark tokens; applying a prefix; or explaining why a theme variable did or did not generate a utility.

## `@theme` is an API, `:root` is not

In v4, `@theme` does two jobs: it emits CSS variables and it teaches Tailwind which utilities and variants exist. A variable in `:root` is only a CSS variable; it never creates `bg-*`, `text-*` or a breakpoint.

```css
@import "tailwindcss";

@theme {
  --color-brand-600: oklch(0.55 0.19 255);
}

:root {
  --header-height: 4rem;
}
```

`bg-brand-600` now exists. `h-[var(--header-height)]` works, but there is no `h-header-height` utility.

Rules:

- `@theme` must be top-level. It cannot be nested in a selector or media query.
- Theme variables are emitted on `:root`, so `var(--color-brand-600)` works in custom CSS and JavaScript.
- Only used variables are emitted by default. `@theme static` emits all of them.
- Theme variables are not a substitute for semantic design decisions; name tokens for intent when the palette is not the contract.

## Namespaces

| Namespace | Utility or variant API |
|---|---|
| `--color-*` | Color utilities across background, text, border, outline, ring, fill, stroke and more. |
| `--font-*` | Font-family utilities such as `font-display`. |
| `--text-*` | Font-size utilities; `--text-xl--line-height` supplies the paired line height. |
| `--font-weight-*` | Weight utilities such as `font-semibold`. |
| `--tracking-*` | Letter-spacing utilities. |
| `--leading-*` | Line-height utilities. |
| `--breakpoint-*` | Responsive variants such as `3xl:*`. |
| `--container-*` | Container-query variants such as `@sm:*`, plus `max-w-*` sizes. |
| `--spacing-*` | Spacing and sizing utilities; `--spacing` is the base multiplier. |
| `--radius-*` | Border-radius utilities. |
| `--shadow-*`, `--inset-shadow-*` | Box-shadow and inset-shadow utilities. |
| `--drop-shadow-*`, `--blur-*` | Filter utilities. |
| `--aspect-*` | Aspect-ratio utilities. |
| `--ease-*`, `--animate-*` | Timing-function and animation utilities. |
| `--perspective-*`, `--zoom-*` | Perspective and zoom utilities. |

Use the documented namespace. A token named `--brand-blue` outside a namespace is a CSS variable, not a utility. A token named `--color-brand-blue` is both.

## Extend, override, remove

```css
@import "tailwindcss";

@theme {
  /* extend: new utility names */
  --font-script: "Great Vibes", cursive;
  --color-brand-500: oklch(0.62 0.18 255);

  /* override: same name, new value */
  --breakpoint-sm: 30rem;
}
```

Remove an entire default namespace when the design system should not expose it:

```css
@theme {
  --color-*: initial;
  --color-white: #fff;
  --color-ink: oklch(0.2 0.02 260);
  --color-paper: oklch(0.98 0.005 260);
}
```

Remove the whole default theme for a fully custom system:

```css
@theme {
  --*: initial;
  --spacing: 4px;
  --font-body: Inter, sans-serif;
  --color-ink: oklch(0.2 0.02 260);
}
```

Removing a namespace is a breaking change for every consumer of its utilities. Search markup and custom CSS first; migrate consumers to semantic names before deleting defaults.

## Aliases and `inline`

`@theme inline` makes utilities use the referenced value instead of chaining through the theme variable. It is the right tool when a token aliases another variable that changes by context.

```css
@import "tailwindcss";

@theme inline {
  --font-sans: var(--font-inter);
  --color-surface: var(--surface);
  --color-content: var(--content);
}

:root {
  --font-inter: Inter, sans-serif;
  --surface: oklch(0.99 0 0);
  --content: oklch(0.2 0.01 260);
}

.dark {
  --surface: oklch(0.18 0.01 260);
  --content: oklch(0.96 0.005 260);
}
```

Without `inline`, `--color-surface` resolves where it is defined (`:root`), so an override on a nested `.dark` ancestor may not reach the utility. With `inline`, `.bg-surface` compiles to `background-color: var(--surface)` and resolves on the element.

`@theme static` is different: it forces every variable into the output. Use it when variables are consumed by JavaScript, a canvas, an email template or third-party CSS that Tailwind cannot see.

## Semantic token strategy

A durable system separates primitives from semantics:

```css
@theme {
  /* primitives: palette, not intent */
  --color-blue-50: oklch(0.97 0.02 255);
  --color-blue-600: oklch(0.55 0.19 255);
  --color-slate-950: oklch(0.18 0.01 260);
}

@theme inline {
  /* semantics: what the UI means */
  --color-action: var(--color-blue-600);
  --color-canvas: var(--surface);
  --color-ink: var(--content);
}
```

Guidance:

- Components consume semantic utilities (`bg-action`, `text-ink`), not raw palette steps.
- Themes override semantic variables, not every primitive.
- Keep the number of semantic tokens small enough to review.
- Do not rename a token and change its value in the same commit; the diff becomes unreviewable.

## Dark mode tokens

Two valid models:

1. **Utility-level:** write `bg-white dark:bg-slate-900` in markup. Simple, explicit, repetitive.
2. **Token-level:** swap semantic variables under `.dark` or `[data-theme="dark"]`. Less markup churn, but every token must be checked for contrast.

For token-level theming, pair `@theme inline` with a custom dark variant:

```css
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

@theme inline {
  --color-canvas: var(--canvas);
  --color-ink: var(--ink);
}

:root {
  color-scheme: light;
  --canvas: oklch(0.99 0 0);
  --ink: oklch(0.2 0.01 260);
}

.dark {
  color-scheme: dark;
  --canvas: oklch(0.17 0.01 260);
  --ink: oklch(0.96 0.005 260);
}
```

`color-scheme` matters for native controls, scrollbars and form widgets. Set it on the same element that owns the theme.

## Prefixes

```css
@import "tailwindcss" prefix(tw);

@theme {
  --color-brand-500: oklch(0.62 0.18 255);
}
```

- Classes become `tw:flex`, `tw:bg-brand-500`, `tw:hover:bg-brand-600`.
- Configure theme names without the prefix.
- Generated variables include the prefix, for example `--tw-color-brand-500`.
- v3 prefix syntax is `tw-flex`; do not mix the two.

## Animation tokens

```css
@theme {
  --animate-fade-in: fade-in 0.3s ease-out;

  @keyframes fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
}
```

Keyframes inside `@theme` are emitted with the animation token. Keyframes outside `@theme` are always emitted. Do not duplicate the same name in both places.

## Sharing themes

A theme is ordinary CSS, so it can live in a package:

```css
/* packages/brand/theme.css */
@theme {
  --color-brand-500: oklch(0.62 0.18 255);
  --font-display: "Satoshi", sans-serif;
}
```

```css
/* apps/admin/app.css */
@import "tailwindcss";
@import "../../packages/brand/theme.css";
```

Document the import order. A later `@theme` block can override an earlier value; that is normal cascade behavior, not a merge bug.

## Anti-patterns

| Anti-pattern | Consequence |
|---|---|
| Putting every CSS variable in `@theme` | Unintended utilities and namespace collisions. |
| Using `:root` for a token that must generate a utility | The class silently does not exist. |
| Referencing a variable without `inline` across theme scopes | The alias resolves at the wrong element. |
| Resetting `--*: initial` without a visual regression pass | Broad utility loss across the app. |
| Hardcoding palette values in components | Theme changes stop working. |
| Storing secrets or user data in token values | They ship in public CSS. |

## Sources

- Tailwind CSS, *Theme variables*, v4.3 documentation: overview, namespaces, extending, overriding, `inline`, `static`, sharing, JavaScript access. Accessed 2026-12-07.
- Tailwind CSS, *Functions and directives: `@theme`*, *Dark mode: Toggling dark mode manually*, *Upgrade guide: Using a prefix*, v4.3 documentation. Accessed 2026-12-07.
- Tailwind CSS, *Adding custom styles: Defining animation keyframes*, v4.3 documentation. Accessed 2026-12-07.
