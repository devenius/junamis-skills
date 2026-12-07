# Variants and merging

## When to load this reference

Load when choosing a variant helper, writing a `cn` helper, debugging a class that will not override, adding custom utilities that tailwind-merge does not recognize, or reviewing the precedence between base classes, variants, slots and a consumer's `className`.

## Three jobs, three tools

| Job | Tool | What it does | What it does not do |
|---|---|---|---|
| Conditional composition | `clsx`, `cn`, template literals | Joins truthy class strings | Resolve Tailwind conflicts |
| Conflict resolution | `tailwind-merge` (`twMerge`) | Drops earlier classes from the same conflict group | Reorder the stylesheet or understand arbitrary custom CSS |
| Variant recipes | CVA or tailwind-variants | Maps closed props to class strings and types | Guarantee that unsupported caller classes win |

`cn` is a convention, not one implementation. Older projects define it as `twMerge(clsx(inputs))` in `lib/utils`. Current shadcn/ui registries import `cn` from the `cn` package, which is a drop-in replacement for that composition. Read the project's helper before changing it; do not add a second `cn`.

```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

## Version pairing

| Tailwind | tailwind-merge | Practical consequence |
|---|---|---|
| v4.0–v4.3 | v3.x | Use the v3 default config; it understands the v4 utility names and scales. |
| v3.x | v2.6.0 | Keep the v2 line; a v3 merge config is not a drop-in for a v3 project. |

Check the installed pair, not the lockfile label. A v4 project with tailwind-merge v2 can appear to work until a renamed utility or new scale makes conflicts survive silently.

## What conflict resolution actually means

`twMerge("p-2 p-4")` returns `"p-4"`: the later class in the argument list wins within a known group. This is not CSS order. Tailwind emits utilities in its own stylesheet order, and a later rule can still beat an earlier class regardless of the attribute string. The two mechanisms solve different problems:

- `twMerge` is for composing class strings you control.
- CSS order is why two conflicting classes on one element are a defect; do not fix it by reordering the attribute.

```ts
twMerge("bg-red-500 bg-blue-500");        // "bg-blue-500"
twMerge("p-2 m-4");                      // "p-2 m-4" (different groups)
twMerge("hover:bg-red-500 hover:bg-blue-500"); // "hover:bg-blue-500"
twMerge("bg-red-500 dark:bg-red-900");   // both kept
```

Modifiers and variants are part of the conflict key. `hover:p-2` does not conflict with `p-4`, and `dark:bg-x` does not conflict with `bg-y`.

## Custom utilities need registration

tailwind-merge ships knowledge of Tailwind's default utilities. It cannot read the project's CSS or infer that two custom utilities set the same property.

```ts
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "text-magic": ["text-magic-sm", "text-magic-md", "text-magic-lg"],
    },
  },
});

twMerge("text-magic-sm text-magic-lg"); // "text-magic-lg"
```

Use `extendTailwindMerge` when the project adds a custom utility family through `@utility`, a plugin or a token scale that participates in conflicts. Keep one exported merge instance; configuring a second one in another file creates two different truths.

## CVA and tailwind-variants

| Capability | CVA | tailwind-variants |
|---|---|---|
| Single-element recipe | First-class | First-class |
| Named slots | Not built in | First-class (`slots`) |
| Compound variants | `compoundVariants` | `compoundVariants` |
| Defaults | `defaultVariants` | `defaultVariants` |
| Extending recipes | Supported | Supported (`extend`) |
| Type inference | `VariantProps` | Inferred from the recipe |
| Typical use | Buttons, badges, inputs, shadcn/ui | Multi-part components, design-system recipes |

CVA example with a compound rule:

```tsx
const badge = cva("inline-flex items-center rounded-full px-2 text-xs", {
  variants: {
    tone: { neutral: "bg-muted text-muted-foreground", danger: "bg-destructive/10 text-destructive" },
    size: { sm: "h-5", md: "h-6" },
  },
  compoundVariants: [
    { tone: "danger", size: "md", class: "font-semibold" },
  ],
  defaultVariants: { tone: "neutral", size: "sm" },
});
```

Compound variants are for a small number of intentional combinations. If every pair needs an override, the axes are wrong; split the component or add a semantic variant.

tailwind-variants slot example:

```tsx
const field = tv({
  slots: {
    base: "grid gap-1.5",
    label: "text-sm font-medium",
    control: "h-9 rounded-md border bg-background px-3",
    hint: "text-xs text-muted-foreground",
    error: "text-xs text-destructive",
  },
  variants: {
    invalid: { true: { control: "border-destructive", hint: "hidden" } },
  },
});

const s = field({ invalid: true });
```

## Precedence rules that survive review

1. **Base recipe classes** establish the component's identity.
2. **Variant classes** layer on top through the helper, not by string concatenation.
3. **Slot classes** apply only to their part; do not let a base slot override a child slot by accident.
4. **Consumer `className`** comes last in the merge call so supported conflicts resolve in the caller's favor.
5. **CSS order** still wins over an arbitrary class the merge helper does not understand. Document the supported override surface.

```tsx
const classes = cn(button({ intent, size }), className);
```

Avoid these precedence bugs:

- `cn(className, button({ intent }))`: the recipe wins, so the caller cannot override.
- `className={button({ intent }) + " " + className}`: no conflict resolution at all.
- Passing `className` into the recipe's `class` option and also appending it: duplicate and unpredictable order.
- Using `!` to force a caller override: it escalates specificity and hides the missing variant.

## Overrides at the right layer

| Consumer need | Preferred mechanism | Why |
|---|---|---|
| Different semantic tone | Existing or new closed variant | Keeps tokens and defaults centralized |
| One-off spacing or width | `className` at the call site | Layout belongs to the consumer |
| Repeated product treatment | Wrapper component or a new variant | Avoids repeating the same override |
| Different element semantics | Supported `asChild`/polymorphic API | Preserves keyboard and role behavior |
| Different internal structure | Slot or supported composition | Descendant selectors break on refactor |

If the merge helper cannot resolve a caller class, verify the computed style; a clean `cn` call is not proof.

## Testing the merge boundary

- Call the recipe with every variant and confirm the returned string contains the expected token classes.
- Call `cn(recipe(...), "consumer-class")` and assert the intended conflict is removed.
- Add one custom utility case and assert that `extendTailwindMerge` resolves it; without the extension, the earlier class should remain.
- Render the component with a conflicting `className` and inspect computed styles, not only the class attribute.
- Verify that `hover:`, `focus-visible:`, `dark:` and `aria-*` classes do not accidentally conflict with their base counterparts.
- Keep a test for the default variant; defaults are public API.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| `cn` returns both conflicting classes | Custom utility not registered, or classes are in different groups | Extend the merge config; verify the group key |
| Consumer class has no effect | Recipe appended after `className`, or CSS order wins | Put `className` last; expose a variant for supported changes |
| Variant class missing | Helper returned a lookup that does not contain the value | Make the map exhaustive and type-check it |
| Dark variant disappears | Merge dropped it as a duplicate under a broad group | Inspect the merge result; do not merge across different variants |
| Slot class overrides another slot | One slot recipe includes layout for another part | Keep each slot's responsibility separate |
| Bundle grows after adding merge config | Large custom groups or a second merge instance | Keep one instance and only the groups the project uses |

## Sources

- tailwind-merge documentation and README, `dcastil/tailwind-merge` v3 line; Tailwind v4.0–v4.3 support and `extendTailwindMerge` configuration. Accessed 2026-12-07. <https://github.com/dcastil/tailwind-merge>
- Tailwind CSS documentation, v4.3: Managing style conflicts, Styling with utility classes, Functions and directives. Accessed 2026-12-07. <https://tailwindcss.com/docs/styling-with-utility-classes>
- Class Variance Authority documentation, variants, compound variants and TypeScript. Accessed 2026-12-07. <https://cva.style/docs>
- tailwind-variants documentation, slots and extend. Accessed 2026-12-07. <https://tailwind-variants.org/docs/introduction>
- shadcn/ui changelog, September 2026 `cn` package and registry import change; manual installation and registry item examples. Accessed 2026-12-07. <https://ui.shadcn.com/docs/changelog>
