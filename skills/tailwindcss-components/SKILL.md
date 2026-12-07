---
name: tailwindcss-components
description: "Use when building or reviewing reusable Tailwind CSS components: closed variant sets, sizes and tones, named slots, className overrides, cn with tailwind-merge, CVA or tailwind-variants, responsive and state variants, dark mode, RTL and design-system boundaries. Covers the Tailwind expression of a component contract without re-teaching framework-neutral component or accessibility method."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tailwindcss
  category: web-frontend
  kind: capability
---

# Tailwind CSS components

## Purpose and activation

Turn a component contract into Tailwind classes that another developer can extend predictably. The deliverable is a small closed variant API, a documented override boundary, per-slot styling where the anatomy needs it, and state variants that match real semantics rather than visual guesses.

The contract itself — purpose, inputs, events, controlled state, keyboard model — belongs to `frontend-components`. This skill owns how that contract is expressed with Tailwind utilities and composition helpers.

Activate when:

- a Tailwind component needs variants, sizes, tones, density or a new visual state;
- class strings are assembled conditionally and the result is inconsistent or hard to override;
- a component needs named slots, compound parts or a `className`/`classNames` boundary;
- responsive, container-query, dark-mode, RTL, `group`/`peer`, `data-*` or `aria-*` variants are part of the API;
- a consumer's `className` does not win, or two components disagree about who owns a style;
- an existing CVA, tailwind-variants, `cn` or tailwind-merge recipe needs review.

## When not to use

| Situation | Use instead |
|---|---|
| Cascade layers, specificity, custom properties or hand-written CSS architecture | `html-css-css` |
| Component purpose, props, events, controlled/uncontrolled state, keyboard model or ARIA design | `frontend-components` |
| A dedicated accessibility audit, screen-reader test or WCAG conformance claim | `frontend-accessibility` |
| Theme tokens, `@theme`, content detection, dark-mode mechanism, plugins or v3→v4 migration | `tailwindcss-configuration` |
| Lint, formatting, duplication, dead CSS, output size, visual regression or review gates | `tailwindcss-quality` |
| Copied shadcn/ui components, `components.json`, registry or preset updates | `shadcn-ui` and its children |
| Page-level grids, breakpoints, overflow or layout composition | `html-css-layouts` or `frontend-layout` |
| A one-off style on a single page element | Change the call site; do not grow the design system |
| Framework reactivity, refs, portals or compiler behavior | The detected framework skill |

## Project discovery

Record observed facts; do not infer the architecture from one component.

| Area | Evidence to collect |
|---|---|
| Tailwind major and build | `package.json`, lockfile, CSS entry point, Vite/PostCSS/CLI integration, one build per stylesheet. |
| Tokens | `@theme` namespaces, semantic color pairs, spacing/radius/type scale, dark values and any raw palette use. |
| Composition helper | Local `cn`, the `cn` package, `clsx`, `tailwind-merge`, both, or a wrapper with a custom merge config. |
| Variant helper | None, `class-variance-authority` (CVA), `tailwind-variants` (`tv`), a hand-written lookup, or a library convention. |
| Component anatomy | Single element, named slots, compound parts, `asChild`/polymorphic API, `data-slot` attributes. |
| State signalling | `aria-*`, `data-*`, `group`/`peer`, native `:disabled`/`:invalid`, controlled state, loading flags. |
| Responsive strategy | Breakpoints, container queries, fluid sizing, `min`/`max` variants, RTL and logical properties. |
| Consumers | Who passes `className`, who adds wrappers, who relies on a variant name, and what must not break. |
| Evidence | Component tests, visual snapshots, compiled CSS, browser matrix, keyboard and theme checks. |
| Acceptance | The exact variants, states, themes, viewports and override cases that prove the change. |

Run read-only discovery only where files exist:

```bash
node -p "require('./node_modules/tailwindcss/package.json').version" 2>/dev/null
rg -n 'cva\(|tv\(|createTV|twMerge|extendTailwindMerge|clsx|from "cn"' src app packages 2>/dev/null
rg -n '@theme|@custom-variant|@utility|@source|@reference' src app styles --glob '*.css' 2>/dev/null
rg -n 'focus-visible:|aria-invalid:|data-\[|group-|peer-|dark:|motion-reduce:|rtl:' src app 2>/dev/null
```

Inspect at least one existing variant component and one consumer end to end before adding a second pattern.

## Workflow

1. **Confirm the contract.** If inputs, states or keyboard behavior are unresolved, stop and settle them with `frontend-components`; do not hide an API problem in a class recipe.
2. **Inventory before inventing.** Find the existing helper, token vocabulary, slot convention and nearest component. Reuse or extend it; do not add a second variant library.
3. **Define closed axes.** Prefer one `variant` and one `size` over independent booleans. Name product meaning (`danger`, `quiet`) and map it to semantic tokens, not a raw color.
4. **Choose the smallest helper.** CVA for a single-element recipe with typed variants; `tailwind-variants` when named slots or recipe extension are first-class; a plain lookup when there is one axis and no composition. Any helper must still return complete class names.
5. **Establish the merge boundary.** Compose base and variant classes through `cn` (or the project's merge helper) and put the consumer's `className` last. Document that only supported visual changes are guaranteed; arbitrary classes can still lose to stylesheet order.
6. **Model the anatomy.** Use children for arbitrary content, named slots for a few fixed regions, and compound parts only when parts share state and keyboard behavior. Give each slot a stable class hook; do not make consumers target internal DOM structure.
7. **Add state and responsive variants.** Prefer `focus-visible`, `disabled`, `aria-invalid`, `data-[state=...]`, `group-*`, `peer-*`, `has-*`, `motion-safe` and `motion-reduce` over JavaScript class toggles. Build mobile-first and use container queries when the component, not the viewport, controls the layout.
8. **Verify the compiled and rendered result.** Confirm the expected rules exist in the build, then exercise the state matrix in the browser. A class in source is not evidence that Tailwind generated it.
9. **Report.** State the component, helper and Tailwind versions inspected, the variants and states exercised, the override contract, and anything not tested.

### Expression decision table

| Need | Safe default | Avoid |
|---|---|---|
| Repeated visual treatment | Closed `variant` values in one recipe | `isPrimary`, `isSecondary`, `isTertiary` booleans |
| Per-part styling | Named slots with one class hook each | Descendant selectors against internal markup |
| Caller customization | `className` merged last, plus documented variants | Letting callers replace required base classes |
| Conditional classes | `cn(base, condition && "…")` with literal strings | `` `bg-${color}-600` `` |
| One interaction, several skins | Headless primitive plus a recipe | Forking the primitive per skin |
| Component-level responsiveness | Container query on the component wrapper | Viewport breakpoints for a narrow embedded widget |
| State-driven styling | Real `aria-*`/`data-*` attributes plus matching variants | A parallel `is-open` class with no semantic state |
| Theme change | Semantic token utilities (`bg-primary`) | Raw palette utilities in the component |

### Minimal typed recipe

```tsx
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-md font-medium " +
    "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50",
  {
    variants: {
      intent: {
        primary: "bg-primary text-primary-foreground hover:bg-primary/90",
        quiet: "bg-transparent text-foreground hover:bg-muted",
      },
      size: { sm: "h-8 px-3 text-sm", md: "h-10 px-4" },
    },
    defaultVariants: { intent: "primary", size: "md" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof button>;

export function Button({ intent, size, className, ...props }: ButtonProps) {
  return (
    <button
      className={cn(button({ intent, size }), className)}
      {...props}
    />
  );
}
```

CVA does not provide slots; use `tailwind-variants` when a recipe must style `base`, `label` and `icon` separately, or keep an explicit slot map beside CVA. Do not invent a slot API the project does not use.

## Correctness, accessibility and performance

- **Complete class names.** Tailwind scans source text. Dynamic fragments produce no CSS; map props to full class strings in a lookup table or recipe.
- **CSS order, not attribute order.** Conflicting utilities resolve by their position in the generated stylesheet. `twMerge` removes conflicts it knows; it cannot infer custom utilities, so use `extendTailwindMerge` for project-specific groups.
- **Variant integrity.** Reject impossible combinations at the type boundary where possible. A variant changes appearance, not semantics or behavior.
- **Override contract.** `className` last makes the caller's class visible to the merge helper, but stylesheet order still decides against arbitrary classes. Document the supported variants instead of promising that every class wins.
- **Accessibility wiring.** Use `focus-visible` for keyboard focus, keep a visible indicator with sufficient contrast, and never remove it without an equivalent. Style `aria-invalid`, `aria-disabled`, `aria-expanded` and `data-*` only when the component actually sets them.
- **Disabled and loading.** Native `disabled` removes a control from the tab order; if users must discover it, use `aria-disabled` and block the action. Loading needs a visible status and a double-submit guard, not only a spinner class.
- **Contrast and themes.** Check foreground/background pairs in light, dark and forced-colors modes. `dark:` is not a substitute for a semantic token pair. Use `color-scheme` for native controls where the theme changes.
- **Responsive and RTL.** Start with the narrow layout, add `min-*`/breakpoint variants, and use logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`) instead of left/right when both directions are supported.
- **Motion.** Gate non-essential transitions behind `motion-safe` or disable them with `motion-reduce`; do not make feedback depend on animation.
- **Performance.** Keep the variant matrix small, avoid safelisting broad ranges, and do not create a new component for every class combination. Measure output only when the change plausibly affects it.
- **Security.** Class names and CSS are public. Never put secrets, tokens or personal data in class names, custom properties or arbitrary values; never interpolate untrusted input into arbitrary properties such as `[background:url(...)]`.
- **Version-dependent advice.** Tailwind v4 stacks variants left to right, uses a trailing `!`, renamed `outline-none` to `outline-hidden`, and needs tailwind-merge v3 for v4. CVA, tailwind-variants and the `cn` package have their own majors; verify the installed versions.

## Failure modes and recovery

| Failure | Likely cause | Recovery |
|---|---|---|
| A variant has no styling | Class constructed dynamically, wrong token name, or class absent from scanned files | Replace the fragment with a complete class, confirm the token exists, inspect compiled CSS. |
| Caller `className` is ignored | Merge helper missing, or the consumer class conflicts with a later stylesheet rule | Merge with `cn`, keep `className` last, expose a variant for supported changes. |
| Two utilities fight | Both classes were added; CSS order picked the winner | Remove the loser or resolve through the merge helper; do not add `!` first. |
| Custom utility conflicts are not merged | tailwind-merge does not know the project's custom utility | Register the class group with `extendTailwindMerge`; test the merged result. |
| Variant explosion | Independent booleans and one-off combinations | Collapse to closed axes; move product-only combinations into a wrapper. |
| Dark mode looks wrong or flashes | Default media variant still active, or `.dark` applied after paint | Configure the dark variant with `tailwindcss-configuration`; apply the theme before first paint. |
| Focus ring disappears | `outline-none` removed the indicator, or `focus:` is hidden by a later utility | Use `focus-visible` with a visible `outline-*` or `ring-*`; verify in forced-colors mode. |
| ARIA state styling never applies | The variant expects an attribute the component never sets | Set the real `aria-*`/`data-*` state and test it in the accessibility tree. |
| Slot layout breaks | Required slot missing or class hook is inside internal markup | Define slot order and fallbacks; style the slot hook, not a descendant chain. |
| RTL layout breaks | Physical `ml-*`/`left-*` utilities used for directional spacing | Replace with logical utilities and test both directions. |
| Advice assumes v3 | Major not discovered, or a v3 config snippet applied to v4 | Read the CSS entry and installed version; use v4 directives and merge major. |

If the installed major, helper version, token source or browser target cannot be established, report `blocked`, name the missing evidence and keep the recommendation conditional.

## Verification and completion criteria

Use the project's own checks first, then targeted evidence:

- Run the real production build and confirm the expected utilities exist in the emitted CSS.
- Render every variant and size in the documented states: default, hover, focus-visible, active, disabled, invalid, loading and empty where applicable.
- Confirm the consumer override case: a supported `className` change wins; an unsupported arbitrary conflict is documented rather than guessed.
- Walk the keyboard path and inspect the accessibility tree for names, roles and state attributes used by variants.
- Check contrast in light and dark themes, at 200% text size, and in forced-colors mode where available.
- Check the narrowest supported width, a long translation and RTL if the project supports it.
- Run component tests that query by role and name; run visual snapshots for the changed variants where the project has them.
- Report commands, browser and helper versions, states exercised, and anything not checked.

Complete when the variant API is closed and typed, every documented state has evidence, caller overrides behave as documented, focus and contrast survive both themes, and the report distinguishes verified results from assumptions.

## Related first-party skills

Load only what the task needs; none is mandatory.

- `tailwindcss`: family entry point and child selection when the problem spans setup and components.
- `tailwindcss-configuration`: theme tokens, `@theme`, source detection, dark-mode mechanism and migration.
- `tailwindcss-quality`: class consistency, Prettier ordering, dead CSS, output size, visual regression and review gates.
- `frontend-components`: the framework-neutral contract, slots, controlled state and composition patterns.
- `frontend-accessibility`: keyboard model, focus management, contrast and assistive-technology verification.
- `html-css` and `html-css-css`: page semantics, cascade, custom properties and logical properties outside Tailwind.
- `shadcn-ui`: copied components that already use CVA, `data-slot`, `cn` and a primitive library.
- The detected framework skill for refs, portals, client boundaries and component lifecycle.

## External recommendations

None. Official Tailwind CSS, CVA, tailwind-variants and tailwind-merge documentation cover this capability. No external skill is required, and none should be bundled.

## Sources

- Tailwind CSS documentation, v4.3: Theme variables, Hover, focus and other states, Responsive design, Dark mode, Styling with utility classes, Detecting classes in source files, Functions and directives, Upgrade guide. Accessed 2026-12-07. <https://tailwindcss.com/docs>
- Version anchor recorded at authoring: `tailwindcss` 4.3.5; verify the installed version before acting. Checked 2026-12-07.
- tailwind-merge documentation, README and configuration docs, `dcastil/tailwind-merge` v3 line. Supports Tailwind v4.0 up to v4.3; v2.6.0 is the v3 Tailwind line. Accessed 2026-12-07. <https://github.com/dcastil/tailwind-merge>
- Class Variance Authority documentation, cva API and TypeScript guide. Accessed 2026-12-07. <https://cva.style/docs>
- tailwind-variants documentation, variants, slots, compound variants and extend. Accessed 2026-12-07. <https://tailwind-variants.org/docs/introduction>
- W3C, Web Content Accessibility Guidelines (WCAG) 2.2, W3C Recommendation 12 December 2024; focus appearance, contrast and target size criteria. Accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
- MDN, `forced-colors` media feature. Accessed 2026-12-07. <https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors>

## Reference map

| File | Load when |
|---|---|
| [Component patterns](references/component-patterns.md) | Choosing anatomy, slots, compound parts, variants, responsive/state variants and design-system boundaries |
| [Variants and merging](references/variants-and-merging.md) | Implementing CVA or tailwind-variants, `cn`, tailwind-merge, custom class groups and override precedence |
| [Accessibility](references/accessibility.md) | Wiring focus, contrast, disabled/loading, dark mode, RTL and forced-colors into Tailwind classes |
| [Failure modes](references/failure-modes.md) | A class is missing, a conflict survives, a variant explodes or a theme/state does not apply |
| [Sources](references/sources.md) | Checking the exact Tailwind, merge, variant-helper or accessibility source behind a rule |
