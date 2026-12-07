# Variants and wrappers

## When to load this reference

Load when a copied shadcn/ui component needs a new visual style, size or state; when a product-specific wrapper is proposed; or when deciding between a call-site class, a variant, a wrapper and a fork. Load before editing the copied file.

## Choose the smallest layer

| Layer | Use when | Diff cost | Upgrade risk |
|---|---|---|---|
| Call-site class | One page or one instance needs a tweak | Lowest | Lowest |
| Existing prop value | The needed style already exists | None | None |
| New closed variant | Repeated product-wide style with a stable name | Small | Medium |
| Thin wrapper | Product semantics, fixed composition, permission or analytics | Small | Low |
| Edit the copied component | The component's own behavior or structure is wrong | Medium | Medium to high |
| Maintained fork | Divergent markup, licensing or long-term ownership | Highest | Highest |

Use the first layer that fully expresses the need. A brand color is a token change, not a variant. A single checkout button is a call site, not a new `variant="checkout"`.

## Read the component before changing it

1. Open the copied file and its imports.
2. Identify the variant helper, the class merge utility and the exported types.
3. Note `data-slot` attributes, default variants, sizes and existing states.
4. Find every consumer of the component by import path.
5. Compare the file with the registry version to see local changes already present.

Do not infer the helper from an old tutorial. The installed component may use a different helper, primitive base or prop shape.

## Add a variant additively

If the component already models variants as a closed set, extend that set. This example assumes a `cva`-style helper and a `cn` merge; verify both in the file.

```tsx
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        outline: "border border-input bg-background hover:bg-accent",
        info: "bg-info text-info-foreground hover:bg-info/90",
      },
      size: {
        default: "h-9 px-4",
        sm: "h-8 px-3",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);
```

Rules:

- Add names; do not rename or remove existing values in a patch.
- Keep `defaultVariants` stable unless the change is intentional and reviewed.
- Map the variant to semantic tokens, not raw palette utilities.
- Add the type union, documentation and a test case for the new value.
- Verify hover, focus-visible, disabled, loading and dark rendering.
- Keep `data-slot` attributes; selectors and tests may depend on them.
- Reject impossible combinations at the type boundary where the project supports it.

## Avoid boolean explosion

Prefer a closed set:

```tsx
type AlertProps = {
  tone?: "info" | "success" | "warning" | "danger";
  emphasis?: "soft" | "solid";
};
```

over independent flags such as `isInfo`, `isSuccess`, `isSolid` and `isSoft`, which create impossible states and a combinatorial test matrix. If two dimensions are genuinely independent, model two props; if one is a product workflow, keep it in the wrapper.

## Wrapper pattern

A wrapper is justified when the product needs a stable name or behavior around the primitive. It should not reimplement the primitive.

```tsx
import * as React from "react";
import { Button } from "@/components/ui/button";

type SaveButtonProps = React.ComponentProps<typeof Button> & {
  pending?: boolean;
};

export function SaveButton({ pending, disabled, children, ...props }: SaveButtonProps) {
  return (
    <Button {...props} type="submit" disabled={pending || disabled}>
      {pending ? "Saving…" : children}
    </Button>
  );
}
```

Check the project's framework conventions for refs and `ComponentProps`. The wrapper should:

- forward unknown props, refs and accessibility attributes as the framework requires;
- preserve the primitive's keyboard and focus behavior;
- add only composition, product copy, analytics or permission-aware rendering;
- merge `className` through `cn` and let caller overrides win deliberately;
- avoid fetching data inside a design-system primitive;
- have a test that proves prop forwarding and the added state.

Do not wrap every component by default. A wrapper with no behavior is indirection.

## Composition and `asChild`

- Use children or supported slots for content; do not add a `content: string` prop to a component that needs rich content.
- Use compound parts only when the parts share state and a keyboard model.
- Use `asChild`/polymorphic composition only when the resulting element keeps the required semantics. A button rendered as a link must navigate, not submit; a link rendered as a button must not lose its URL.
- Verify ref merging, event handlers and className merging when `asChild` is used. These are the usual breakage points.
- Do not use `asChild` to avoid choosing the correct native element.

## Styling boundaries

| Belongs to the primitive | Belongs to the consumer or wrapper |
|---|---|
| Internal padding, control height, focus ring | Page margins, grid placement, max width |
| Semantic variant colors | Section background and brand illustration |
| Disabled/loading visual state | Which action is allowed and when |
| Keyboard and focus behavior | Product analytics and permission checks |

Avoid brittle descendant selectors such as `[&>div]:...` or `[&_svg]:size-4` as a permanent API. They couple consumers to internal structure and break on upgrade. Prefer a documented prop, a token or a wrapper class.

## When a fork is justified

Fork only when:

- the component's structure or behavior must change and no supported composition point exists;
- the project accepts ownership of the divergence and its upgrade path;
- the license and attribution allow it;
- a security or accessibility defect in the installed version cannot wait for an upstream fix.

Record the upstream commit or version, the local patch and the reason. Keep the patch as small as possible so a future registry diff can be reviewed. Do not fork to change a color, spacing value or one label.

## Failure modes specific to this area

| Symptom | Likely cause | Fix |
|---|---|---|
| Caller class does not override | `cn` order or a later conflicting utility | Put overrides after base classes; inspect the merged class string |
| New variant absent from types | Variant map updated but type union not | Update the exported type and run type-check |
| Existing consumers changed | Default variant or size altered | Restore the old default; add a new name |
| Wrapper loses keyboard behavior | Primitive replaced by raw markup | Delegate to the primitive; keep its event handling |
| `asChild` breaks refs or clicks | Child does not merge props correctly | Compose with a child that forwards props/ref, or use the primitive directly |
| Dark mode misses the variant | Raw color used instead of semantic tokens | Map to tokens and retest both themes |
| Upgrade erases the variant | Local edit overwritten by `add --overwrite` | Reapply the patch or move the style into a wrapper/token |

## Review checklist

- The chosen layer is the smallest that meets the requirement.
- The change is additive and existing names/defaults are stable.
- Variants are a closed set mapped to semantic tokens.
- The wrapper forwards props, refs and accessibility attributes.
- `asChild` preserves semantics and merges refs/events.
- No descendant selector or internal class is used as a permanent API.
- Tests cover the new variant and the wrapper's added behavior in both themes.
- Any fork has an owner, a recorded upstream version and a rollback path.

## Sources

- shadcn/ui, *Button*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components/radix/button>
- shadcn/ui, *Theming*, accessed 2026-12-07. <https://ui.shadcn.com/docs/theming>
- shadcn/ui, *components.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- Tailwind Labs, *Theme variables*, accessed 2026-12-07. <https://tailwindcss.com/docs/theme>
- W3C, *ARIA in HTML*, Recommendation 11 August 2026; accessed 2026-12-07. <https://www.w3.org/TR/html-aria/>
