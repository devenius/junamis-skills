# Wrapper and tokens

## When to load this reference

Load when defining the adapter boundary, writing public prop types, mapping the design system into a library theme, or placing the provider.

## Boundary shapes

| Shape | Product imports | Vendor visible to product? | Upgrade cost |
|---|---|---|---|
| Thin re-export | `import { Dialog } from '<vendor>'` re-exported | Yes, types and props leak | High: every call site |
| Wrapper per primitive | `<Dialog>` from the adapter | No, if types are mapped | Low to medium: adapter only |
| Wrapper per feature | `<ConfirmDelete>` only | No | Low for call sites, higher for reuse |
| Fork | Adapter plus patched vendor source | No | Highest: maintenance and security |

Choose wrapper-per-primitive for a design system and wrapper-per-feature for a narrow product surface. A thin re-export is not an adaptation.

## Public prop design

- Name props by product intent: `tone`, `size`, `emphasis`, `invalid`, `busy`.
- Use a closed union for mutually exclusive modes instead of booleans that can contradict.
- Keep defaults stable once public. A changed default is a compatibility event.
- Do not expose vendor prop names or vendor enums. Map them inside the adapter.
- Type `children` as the framework's renderable type; use a named slot only when placement matters.
- Forward `className`, `style`, `id`, `name`, `aria-*`, and `data-*` deliberately; document which the wrapper owns.
- Merge class names with the project's helper; do not replace a caller's class string silently.
- Forward or merge refs for controls that need focus, measurement, or imperative access.

## Token adapter

| Semantic token | Vendor mapping example | Check |
|---|---|---|
| `background` / `foreground` | Theme surface and text keys | Contrast pair |
| `muted` / `muted-foreground` | Subtle surface and secondary text | Contrast at small sizes |
| `primary` / `primary-foreground` | Brand action pair | Hover, active, focus |
| `danger` / `danger-foreground` | Destructive action pair | Not color-only meaning |
| `border` / `input` | Control boundary | 3:1 against adjacent colors |
| `ring` | Focus indicator | Visible on every surface |
| `radius`, `spacing`, `font` | Theme scales | Density and RTL |
| `motion` | Duration/easing | Reduced-motion fallback |

Map once in the adapter. Product code must not use raw palette values. If the library's theme requires a full palette, generate it from the semantic set rather than maintaining two sources.

## Provider checklist

- One provider at the root, or the minimum nesting the framework requires.
- Theme object or CSS variables created once, not per render.
- Persisted theme applied before hydration where the framework supports it.
- Direction and locale available to portals.
- No browser API read during the first render.
- Server-side style extraction configured once.
- Provider does not carry secrets, authorization state, or server-only data.
- Nested providers have a documented reason and scope.

## Adapter file layout

```text
components/ui/
  provider.tsx        # theme + library provider
  tokens.ts           # semantic token to theme mapping
  button.tsx          # wrapper with project props
  dialog.tsx          # compound wrapper
  index.ts            # public exports only
```

Features import from `components/ui`, never from the vendor package. Keep the index small; a wildcard barrel exposes internals and defeats tree-shaking.

## Sources

- Radix Primitives, *Composition* — child props and ref requirements for `asChild`; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/guides/composition
- Chakra UI, *Next.js App* — provider composition and bundle optimization; accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- MUI, *Material UI Overview* — theme-based customization; accessed 2026-12-08: https://mui.com/material-ui/getting-started/
- W3C WAI, *ARIA Authoring Practices Guide* — names, roles, and states the wrapper must preserve; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/
