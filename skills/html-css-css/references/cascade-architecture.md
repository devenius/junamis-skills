# Cascade architecture

## When to load this reference

Load when you are declaring layer order, resolving a rule that loses for an unclear reason, choosing between `:where()`, `:is()`, nesting and `!important`, or designing the token and theme contract.

## Where a declaration sits in the cascade

From highest priority to lowest:

| Priority | Declaration type |
|---|---|
| 1 | Transition declarations, while a transition runs |
| 2 | Important user-agent declarations |
| 3 | Important user declarations |
| 4 | Important author declarations |
| 5 | Animation declarations, while an animation runs; `!important` is ignored |
| 6 | Normal author declarations |
| 7 | Normal user declarations |
| 8 | Normal user-agent declarations |

Within one origin and importance, the order is: cascade layer, then specificity, then order of appearance. An inline `style` outranks author selectors but loses to an important author rule.

Two consequences explain most "mystery" results:

- A normal declaration in a later layer beats one in an earlier layer regardless of specificity. Unlayered normal declarations beat every layered normal declaration.
- For important declarations the layer order is reversed: earlier layers beat later layers, and unlayered important author declarations are the weakest important author declarations.

## Design the layer order once

Declare one order at the top of the entry stylesheet. Every later `@layer` statement must agree with it.

```css
@layer reset, vendor, tokens, base, layout, components, utilities;

@import url("./vendor/reset.css") layer(reset);
@import url("./vendor/widget.css") layer(vendor);

@layer tokens {
  :root { --space-3: 0.75rem; }
}

@layer base {
  :where(html) { box-sizing: border-box; }
  :where(*, *::before, *::after) { box-sizing: inherit; }
}

@layer components {
  .card { padding-block: var(--space-3); }
}
```

- Later layers win for normal declarations; earlier layers win for important declarations.
- Unlayered normal CSS wins over all layers. Put legacy or reset CSS into a named layer, or it will keep winning by surprise.
- `@import` must precede ordinary rules except `@charset` and `@layer` statements. A misplaced import is ignored.
- Vendor CSS belongs in a named layer such as `vendor`, placed where its priority is intentional. Layers reorder declarations; they do not add specificity.

To migrate an existing stylesheet without changing the rendered result:

1. Record computed styles for representative elements and states.
2. Add the ordered `@layer` statement, move resets, tokens and base rules first, and wrap vendor CSS in `layer(vendor)`.
3. Move global legacy rules into a `legacy` layer after components; remove rules only when ownership is clear.
4. Compare computed values after each move. Wrapping an unlayered rule in a layer can demote it.

## Choose the weakest specificity tool

| Construct | Specificity | Use when |
|---|---|---|
| `:where(...)` | Zero, including its arguments | Styling a subtree without competing with its own classes |
| `:is(...)`, `:not(...)`, `:has(...)` | The most specific argument | The variants are equivalent and known |
| `:nth-child(An+B of S)` | The pseudo-class plus the most specific selector in `S` | Positional styling with an explicit filter |
| Nesting `&` | The parent selector's specificity | Keeping related rules together, not to gain weight |
| Type and pseudo-element | One type | Element defaults inside a layer |
| Class, attribute, pseudo-class | One class | Component and state styles |
| ID | One ID | Anchors and legacy hooks; not for styling |
| Inline `style` | Above author selectors | Per-instance values computed at runtime only |
| `!important` | Reverses layer order | A documented override of third-party important CSS |

- Scope a wrapper with `:where()` when it must not outrank the component's own rules. A flat class in the right layer is still easier to read than wrapping everything.
- Use `:is()` to group real variants, not to add weight. `:is(#a, .b)` takes the ID's specificity even when `.b` matches.
- Keep `!important` for a named, documented conflict with third-party CSS. Never use it to win an argument with your own architecture.

```css
/* Zero-specificity defaults that a component can still override */
:where(.prose) :where(h2) { margin-block-start: 2rem; }

/* One class plus the strongest argument: keep the list honest */
.button:is(.primary, .danger) { color: white; }
```

## Debug a cascade conflict

1. Read the Computed pane for the property, not the Styles pane's declared value.
2. In Styles, find the declaration that is not crossed out. Note its origin, layer, specificity and source order.
3. Expand inherited rules and check the parent chain.
4. Check `element.style`, then any `!important` declaration, then the layer order.
5. Check enclosing conditions: media query, `@supports`, `:hover`/`:focus-visible`, `@container`, pseudo-element targeting.
6. Check whether the declaration is invalid: a typo, a bad unit or a `var()` that is invalid at computed-value time disappears instead of losing.
7. Check shadow DOM: a page selector does not cross the boundary, but inherited properties and custom properties do.

| Observation | Meaning |
|---|---|
| Crossed out by a higher selector | Specificity, not order |
| The rule never appears in Styles | Selector mismatch, invalid syntax or a dropped `@import` |
| The value is `unset` or the initial value | Invalid at computed-value time, often a broken `var()` |

## Token and theme architecture

Use three tiers:

| Tier | Example | May reference | Consumer |
|---|---|---|---|
| Primitive | `--blue-600`, `--gray-50` | Literal values | Token definitions only |
| Semantic | `--color-surface`, `--color-text-muted` | Primitives | Components and themes |
| Component | `--card-border` | Semantic tokens | One component |

```css
@layer tokens {
  :root {
    color-scheme: light dark;

    --blue-600: oklch(52% 0.17 255);
    --gray-50: oklch(98% 0.005 250);
    --gray-950: oklch(20% 0.01 250);

    --color-surface: light-dark(var(--gray-50), var(--gray-950));
    --color-text: light-dark(oklch(22% 0.02 250), oklch(96% 0.005 250));
    --color-border: oklch(80% 0.01 250);
    --card-border: var(--color-border, currentColor);
  }
}

[data-theme="dark"] {
  color-scheme: dark;
  --color-border: oklch(40% 0.01 250);
}
```

- Components consume semantic or component tokens, never raw palette values.
- Themes override semantic tokens, not primitives, and set `color-scheme` with the same switch.
- `light-dark()` needs `color-scheme` to include both `light` and `dark`; without it the function does not switch.
- `var(--token, fallback)` covers a missing or invalid-at-computed-value-time reference. It does not repair a token that resolves to the wrong value.
- Register a property only when animation, type checking or `inherits: false` requires it. `@property` requires `syntax` and `inherits`; `initial-value` is required unless `syntax: "*"`.
- Custom properties inherit by default. Reset a widget's tokens at its boundary or register `inherits: false`.
- Keep secrets, access tokens and personal data out of custom properties, class names and `data-` attributes; all are readable in the browser.

Measure the rendered pair, not the palette swatch:

| Content | Minimum ratio | Note |
|---|---|---|
| Body text | 4.5:1 | Include alpha, gradients and image backgrounds |
| Large text (24 px, or 18.66 px bold) | 3:1 | WCAG 2.2 defines the thresholds |
| Icons, borders, focus rings | 3:1 | Non-text contrast, WCAG 1.4.11 |

## Isolation

- Give each component one class and a low-specificity contract; variants are additional classes, not deeper selectors.
- Shadow DOM blocks page selectors but not inherited properties or custom properties. Check the computed value inside the right tree.

## Architecture review checklist

- One ordered `@layer` statement exists, and every import and layer block agrees with it.
- No unlayered legacy rule silently outranks the layers.
- Selectors are as weak as the design allows; `!important` has a documented reason.
- Tokens have one source, three tiers and a fallback for every visible surface.
- Themes switch semantic tokens and `color-scheme` together; contrast is measured.
- Logical properties cover flow-relative spacing, and isolation is deliberate.
- The changed states were checked in the target matrix, including dark mode, forced colors and RTL where supported.

## Sources

- W3C CSS Cascading and Inheritance Level 5, Candidate Recommendation Snapshot 13 January 2022.
- W3C CSS Cascading and Inheritance Level 6, Working Draft 6 September 2024, for `@scope`.
- W3C CSS Logical Properties and Values Level 1, Working Draft 4 December 2025.
- W3C CSS Color Modules Level 4 and 5, 7 December 2026 and 4 December 2026.
- W3C CSS Properties and Values API Level 1, Working Draft 26 March 2024.
- W3C CSS Nesting Module Level 1, Working Draft 22 January 2026.
- MDN, Cascade layers, 20 April 2026; Specificity, 22 September 2026; Using CSS custom properties, 27 August 2026; `@property`, 1 May 2026; Logical properties, 18 November 2025; `oklch()`, 27 August 2026.
- W3C WCAG 2.2, Recommendation 12 December 2024.
