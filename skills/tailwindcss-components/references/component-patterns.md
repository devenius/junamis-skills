# Component patterns

## When to load this reference

Load when deciding what a Tailwind component should own: its anatomy, variant axes, slot boundaries, responsive behavior and the line between component styles and call-site styles. Load before writing the recipe, especially when a component is growing booleans or when several consumers want different layouts.

## Start with the layer

| Layer | Tailwind expression | Owns | Must not own |
|---|---|---|---|
| Primitive | One element plus a small recipe | Native semantics, focus ring, disabled and invalid appearance | Product data, routing, page layout |
| Pattern | Compound parts plus a recipe per slot | Keyboard-visible states and related layout | Invoice fields or checkout rules |
| Feature component | Composition of primitives, often with a wrapper | Product data and arrangement | A parallel primitive library |

If a component fetches data, formats currency and routes, it is a feature component in disguise. Tailwind classes do not change that classification.

## Model the anatomy before the classes

Write the named parts first. Each part gets one stable class hook and, where needed, one slot in the recipe.

| Anatomy | Use when | Tailwind shape |
|---|---|---|
| Single element | Button, badge, input, toggle | One `cva`/`tv` base and variant map |
| Named slots | Card, dialog, field, toolbar | `base`, `header`, `title`, `body`, `footer` slots |
| Compound parts | Tabs, menu, accordion, select | One recipe with slots, or one recipe per part sharing tokens |
| Unstyled behavior | The same interaction needs several visual skins | Headless primitive plus a skin recipe |
| Children-only | Layout and content belong to the consumer | Base classes only; do not invent internal wrappers |

A card needs named slots; compound parts are justified only when they share selection, open state or a keyboard model.

## Keep variants closed

Use one axis per real decision. A closed set is easier to type, document, test and theme than independent booleans. A `tone` map should point at semantic tokens, never at raw palette values:

```tsx
const alert = cva("flex gap-3 rounded-lg border p-4 text-sm", {
  variants: {
    tone: {
      info: "border-info/30 bg-info/10 text-info-foreground",
      danger: "border-destructive/30 bg-destructive/10 text-destructive",
    },
  },
  defaultVariants: { tone: "info" },
});
```

Rules that keep the matrix honest:

- A variant name describes product meaning, not a color (`danger`, not `red`).
- Values map to semantic tokens, so dark mode and themes change in CSS rather than in every component.
- `defaultVariants` must match the documented default; a component that looks different because a default was omitted is a defect.
- Reject impossible combinations with types or a runtime guard. Do not let two props silently override each other.
- Add a variant only for a real consumer. A hypothetical variant becomes permanent API cost.

## Slots and composition

`tailwind-variants` supports named slots directly:

```tsx
const card = tv({
  slots: {
    base: "rounded-xl border bg-card text-card-foreground",
    header: "flex items-start justify-between gap-3 p-4",
    body: "px-4 pb-4 text-sm text-muted-foreground",
  },
  variants: { elevated: { true: { base: "shadow-md" } } },
});

const s = card({ elevated: true });
<section className={s.base()}>
  <header className={s.header()}>…</header>
  <div className={s.body()}>…</div>
</section>;
```

With CVA, keep an explicit slot map beside the recipe instead of pretending CVA has slots (`const slots = { overlay: "…", header: "…" } as const`). The same rule applies: one stable hook per part, no descendant chain.

Slot rules:

- Document order, allowed content and fallback for optional slots.
- Style the slot hook, not a descendant chain such as `[&>div>h2]`; internal markup must remain free to change.
- Do not put page margins or grid placement in the primitive. Layout belongs to the consumer or a layout component.
- If a consumer needs a different semantic element, use the project's supported `asChild`/polymorphic API; do not copy the recipe and change the role.

## Responsive and container variants

Tailwind breakpoints are mobile-first min-width queries. Build the narrow layout as the base, then add width.

```html
<div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
  …
</div>
```

Use container queries when the component is embedded in different widths and the viewport is the wrong reference:

```html
<div class="@container">
  <div class="flex flex-col gap-3 @md:flex-row @md:items-center">
    …
  </div>
</div>
```

Decision points:

| Situation | Prefer | Avoid |
|---|---|---|
| Page section reflows with viewport | `sm:`/`md:`/`lg:` variants | Container query on every wrapper |
| Same card in a sidebar and a wide dashboard | `@container` plus `@md:` variants | Viewport breakpoints that cannot see the container |
| Need “below this width” styling | `max-md:` or a base rule plus `md:` override | Duplicating every rule in a max query |
| Fluid type or spacing | `clamp()` in a token or arbitrary value | A new breakpoint per component |
| Directional layout | Logical properties and `rtl:` only when both directions exist | Physical left/right for both directions |

## State variants that match semantics

| State | Variant | Requirement |
|---|---|---|
| Hover | `hover:` | Pointer devices only where the interaction is meaningful; do not hide essential content |
| Keyboard focus | `focus-visible:` | Visible indicator with sufficient contrast; test Tab and Shift+Tab |
| Pressed | `active:` | Visual feedback only; does not replace keyboard activation |
| Selected | `aria-selected:`, `aria-checked:`, `data-[state=on]:` | The component must actually set the attribute |
| Expanded | `aria-expanded:`, `data-[state=open]:` | Attribute changes with the open state |
| Invalid | `aria-invalid:` or native `invalid:` | Error text is connected; color is not the only signal |
| Disabled | `disabled:` or `aria-disabled:` | Decide whether the control stays focusable |
| Busy/loading | `aria-busy:`, `data-loading:` | Visible status and duplicate-submit guard |
| Parent state | `group-*`, `group-has-*`, `group-aria-*` | Mark the parent explicitly; name nested groups |
| Sibling state | `peer-*`, `peer-has-*`, `peer-checked/*` | Peer must precede the target in the DOM |
| Descendant state | `has-*`, `in-*` | Use when the parent cannot carry a class |
| Reduced motion | `motion-safe:`, `motion-reduce:` | Non-essential motion is opt-in or removable |
| High contrast | `contrast-more:`, `forced-colors:` | Do not rely on custom colors alone in forced-colors mode |

Prefer an attribute-driven variant over a parallel visual class. A component that styles `aria-expanded:rotate-180` but never updates `aria-expanded` is visually plausible and semantically broken.

## Dark mode in a component

- Use semantic utilities (`bg-background`, `text-foreground`, `border-border`) rather than `bg-white dark:bg-black` everywhere.
- A class or data-attribute toggle requires a custom `dark` variant at the stylesheet level; component classes do not configure the mechanism. That belongs to `tailwindcss-configuration`.
- Check popovers, menus, inputs, disabled states, charts and focus rings, not only the page.
- Set `color-scheme` where native controls and scrollbars should follow the theme, and test first paint; a flash is usually a boot-script or SSR problem.

## Design-system boundaries

| Decision | Component owns | Call site owns |
|---|---|---|
| Color role | Semantic token choice for a variant | Choosing the variant |
| Spacing inside | Padding and gap that define the component | Margin and placement around it |
| Width | Intrinsic sizing and documented max widths | Grid/flex sizing and page constraints |
| Typography | Role-appropriate size and weight | Content-level emphasis and prose exceptions |
| State appearance | Hover, focus, disabled, invalid | When the state occurs |
| Responsive | Internal reflow where the anatomy changes | Page-level breakpoints and layout |
| One-off treatment | Nothing | A documented `className` override, if the API allows it |

When a consumer repeatedly overrides the same property, that is a missing variant or a boundary defect. Fix the component or add a wrapper; do not normalize a growing pile of `className` patches.

## Sources

- Tailwind CSS documentation, v4.3: Theme variables; Hover, focus and other states; Responsive design; Dark mode; Styling with utility classes. Accessed 2026-12-07. <https://tailwindcss.com/docs>
- tailwind-variants documentation, variants, slots, compound variants and extend. Accessed 2026-12-07. <https://tailwind-variants.org/docs/introduction>
- Class Variance Authority documentation, variants and TypeScript. Accessed 2026-12-07. <https://cva.style/docs>
- W3C, WCAG 2.2, W3C Recommendation 12 December 2024; focus appearance and contrast criteria. Accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
- MDN, `forced-colors` media feature and `prefers-reduced-motion`. Accessed 2026-12-07. <https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors>
