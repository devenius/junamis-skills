# Primitive library and Tailwind wiring

## When to load this reference

Load when a copied component imports a primitive you do not recognize, when `asChild`/`render` behavior differs between components, when the Tailwind theme or dark mode is not applying, or when deciding whether a project is on the Base UI, Radix or React Aria line.

## The primitive base is not cosmetic

shadcn/ui styles a behavior layer; the behavior comes from a primitive library. The same visual style can be generated for different bases, and the component source differs.

| Base | Typical import | Composition | Notes |
|---|---|---|---|
| Base UI | `@base-ui/react/...` | `render` prop and composition APIs | Documented as the default line from July 2026; verify the installed item |
| Radix UI | `radix-ui` or older `@radix-ui/react-*` | `asChild` with `Slot` | The unified `radix-ui` package replaced many individual imports in 2026 |
| React Aria | `react-aria-components` | Render props and collection APIs | Different component and state model; do not translate prop names by guesswork |

A component copied from the Base UI line will not compile against a Radix-only project, and vice versa. `components.json` does not always record the base; read the imports.

```bash
rg -n 'from "(@base-ui/react|radix-ui|@radix-ui/react-|react-aria-components)' src app components 2>/dev/null
```

## Base differences that change composition

| Concern | Base UI | Radix UI | React Aria |
|---|---|---|---|
| Render a different element | `render` prop / composition | `asChild` with `Slot` | Render props / composed components |
| Open state | Controlled/uncontrolled props per primitive | Controlled/uncontrolled props per primitive | State and collection APIs |
| Portals and overlays | Primitive-specific | Primitive-specific | Primitive-specific |
| Animation hooks | Data attributes and CSS | Data attributes and CSS | Data attributes and CSS |
| Keyboard model | Supplied by the primitive | Supplied by the primitive | Supplied by the primitive |

Do not “standardize” a mixed tree by rewriting one base into another. Choose the base at initialization, or migrate deliberately with a visual and behavioral baseline.

## What the primitive does and does not provide

Primitives provide behavior such as focus management, Escape handling, collision detection, typeahead and ARIA state. They do not provide:

- an accessible name for a dialog, menu, select or icon-only button;
- meaningful heading structure, error text or reading order;
- permission to omit a visible title because a screen-reader-only title exists;
- correct semantics after `asChild`/`render` changes the element;
- proof that a wrapper forwards props, refs and state.

The current button item is a useful reference for the styling side: CVA variants, `cn`, `data-slot`, `data-variant`, `data-size`, `focus-visible`, `aria-invalid` and semantic token pairs. It is not a template for every primitive's behavior.

## Tailwind v4 wiring

A current v4 project imports Tailwind, the animation layer and the shadcn CSS entry, then maps semantic variables into Tailwind theme names:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-border: var(--border);
  --color-ring: var(--ring);
}

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --border: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --border: oklch(1 0 0 / 10%);
  --ring: oklch(0.556 0 0);
}

@layer base {
  * { @apply border-border outline-ring/50; }
  body { @apply bg-background text-foreground; }
}
```

The exact import order and extra files depend on the installed CLI and preset. `shadcn/tailwind.css` is part of the current manual-install path; a project generated earlier may use a different arrangement. Read the actual CSS entry.

## Tailwind v3 wiring

A v3 project keeps the JavaScript config and a CSS-variable theme:

```js
// tailwind.config.js — verify against the installed project.
module.exports = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
      },
    },
  },
};
```

Do not paste a v3 config into a v4 project. v4 loads a JS config only through `@config`, and `@theme inline` is the native token bridge. Use `tailwindcss-configuration` for the migration decision.

## Semantic token pairs

| Surface | Foreground | Use |
|---|---|---|
| `background` | `foreground` | Page shell and default text |
| `card` | `card-foreground` | Elevated content surfaces |
| `popover` | `popover-foreground` | Floating surfaces |
| `primary` | `primary-foreground` | High-emphasis action and brand |
| `secondary` | `secondary-foreground` | Lower-emphasis filled action |
| `muted` | `muted-foreground` | Subdued surface and secondary text |
| `accent` | `accent-foreground` | Hover/focus/active surface |
| `destructive` | `destructive-foreground` (where defined) | Destructive action |
| `border`, `input`, `ring` | — | Boundaries and focus |

Use the pair, not two arbitrary tokens that happen to look right. A `text-foreground` on a `bg-card` may be correct; a `text-muted-foreground` on `bg-primary` usually is not.

## Dark mode

- The current v4 setup uses a `.dark` class on an ancestor and `@custom-variant dark (&:is(.dark *))`.
- Apply the theme before paint to avoid a flash; a client-only toggle after hydration is not enough.
- Set `color-scheme` so native controls and scrollbars match.
- Verify every surface: cards, popovers, menus, inputs, disabled states, rings and charts.
- A preset or base-color migration can rewrite the whole token block; treat it as a visual change.

## RTL and direction

Current components use logical properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) where possible. A component copied from an older line may still use physical margins. Check both directions if the project supports RTL, and use the CLI's RTL migration only after a baseline.

## Version matrix

| Project state | Tailwind | Primitive | Evidence |
|---|---|---|---|
| New v4 project | v4 CSS-first | Base UI by default in the current line | `@import "tailwindcss"`, `shadcn/tailwind.css`, Base UI imports |
| Radix v4 project | v4 CSS-first | `radix-ui` unified or individual packages | Radix imports, `asChild` |
| React Aria project | v4 or v3 | `react-aria-components` | React Aria imports and composition |
| Older v3 project | v3 JS config | Radix line | `tailwind.config`, `@tailwind` directives, older `cn` helper |

Never assume the newest defaults apply to an existing project. The component imports are the strongest evidence.

## Checklist

- The primitive base and version are recorded from imports, not guessed.
- Composition uses the base's supported API and preserves refs/props/state.
- Tailwind major matches the CSS entry and config style.
- Semantic token pairs are used in both themes.
- Dark mode is applied before paint and checked on overlays and controls.
- Labels, titles and error text are supplied by the composition.
- RTL, logical properties and direction were checked if supported.
- The item's actual imports and dependencies were reviewed.

## Sources

- shadcn/ui manual installation and theming, current CSS entry and token pairs. Accessed 2026-12-07. <https://ui.shadcn.com/docs/installation/manual>, <https://ui.shadcn.com/docs/theming>
- shadcn/ui registry button item, current CVA/`cn`/`data-slot` pattern. Accessed 2026-12-07. <https://ui.shadcn.com/docs/components/button>
- shadcn/ui changelog: Base UI default (July 2026), unified Radix package, `cn` package. Accessed 2026-12-07. <https://ui.shadcn.com/docs/changelog>
- Base UI documentation. Accessed 2026-12-07. <https://base-ui.com/react/overview/quick-start>
- Radix UI Primitives documentation, accessibility and `asChild`. Accessed 2026-12-07. <https://www.radix-ui.com/primitives/docs/overview/introduction>
- React Aria documentation. Accessed 2026-12-07. <https://react-spectrum.adobe.com/react-aria/>
- Tailwind CSS documentation, v4.3: Theme variables, Dark mode, Functions and directives. Accessed 2026-12-07. <https://tailwindcss.com/docs>
