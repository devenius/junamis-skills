# Adaptation and tokenization

## When to load this reference

Load after a block is installed (or copied) and before it is merged: imports need
repair, colors are hardcoded, CSS variables collide, dependencies duplicate, or the
block needs to be moved into the project's structure.

## Order of adaptation

1. Relocate files to the project's conventions.
2. Repair imports and asset references.
3. Replace raw palette colors with semantic tokens.
4. Merge CSS variables without overwriting.
5. Remove or replace duplicate dependencies.
6. Fix accessibility gaps the composition introduced.
7. Verify in both themes and record divergence.

Do not start by rewriting the block. Keep the smallest diff that makes it correct.

## Relocation

Move page-only examples out of shared folders:

```bash
mkdir -p src/app/<route>/components
git mv src/components/<example>.tsx src/app/<route>/components/
```

Then update every import. Prefer the project's alias (`@/...`) over long relative
paths. Keep registry primitives where the project keeps primitives; do not bury a
shared primitive inside a page.

## Import and asset repair

Third-party items often assume their own repository layout:

- `@/components/<vendor>/...` may not exist in the consumer.
- `@/assets/...` may reference an SVG or image that was not shipped.
- `next/image`, `next/link` and `next/navigation` fail outside Next.js.
- A missing local module is a signal to inspect the item, not to create an empty
  stub that hides the problem.

Resolution options, in order: point at an existing project module; install the
registry item that provides it; replace with a framework-appropriate equivalent;
copy the asset with a recorded source and license; drop the feature.

## Token conversion

Map raw palette utilities to semantic roles:

| Raw example | Semantic replacement |
|---|---|
| `bg-white`, `bg-zinc-50` | `bg-background` or `bg-card` |
| `text-black`, `text-zinc-900` | `text-foreground` |
| `text-zinc-500` | `text-muted-foreground` |
| `border-zinc-200` | `border-border` |
| `bg-blue-600 text-white` | `bg-primary text-primary-foreground` |
| `bg-red-50 text-red-700` | `bg-destructive/10 text-destructive` |
| `bg-emerald-500` | `bg-success` (only if the project defines it) |

Rules:

- Every background token gets its paired foreground token.
- Keep alpha values only when the design needs them; `/10` on a semantic color is
  usually safer than a hardcoded tint.
- Do not invent a token for one call site. Add a semantic token only when it has a
  stable meaning across the app.
- Check light and dark. A class that looks fine in light often disappears in dark.
- Hardcoded hex/rgb/oklch values in TSX are a defect; the token source belongs in the
  stylesheet.

## CSS variable merge

Registry items may ship `cssVars` for `theme`, `light` and `dark`. Before accepting:

1. Read the existing `:root`, `.dark` and `@theme` blocks.
2. List incoming variables and compare by name.
3. Add only variables that do not exist.
4. If a name exists but the value differs, keep the project's value unless the block
   genuinely needs the new one; then rename the incoming variable or scope it.
5. Verify both themes and any component that already used the token.

Never let an install silently rewrite `primary`, `background`, `success` or another
existing semantic token. If the block requires a token the project lacks, add it in
both light and dark and expose it through `@theme` if utilities are needed.

## Dependency adaptation

- Two primitive libraries in one tree cause duplicate focus traps and portals.
  Choose the project's base and port the block's primitive imports.
- `motion` and `framer-motion` are the same role. Keep one.
- Icon packages multiply quickly. Reuse the project's icon library where possible.
- Heavy demo-only dependencies can be lazy-loaded or removed after the demo.
- Any added package is a supply-chain decision: review name, version, license and
  postinstall scripts; update the lockfile once and review it.

## Composition and accessibility

- Preserve `data-slot` attributes and existing variant helpers.
- Prefer a wrapper over editing a copied primitive. If you must edit it, keep the
  diff minimal and documented.
- Keep one `cn` implementation. New files import the project's helper.
- Add labels, titles and descriptions that the primitive does not provide.
- Test focus return, Escape, outside click, scroll lock and reduced motion.
- Icon-only buttons need accessible names; decorative icons should be hidden.

## Recording divergence

For each adapted file, record:

```text
file:
source item + version:
changes:
  - import path
  - token conversion
  - removed dependency
reason:
upstream update risk:
```

A future `shadcn add` will not know about these changes. The record is the only way to
merge an upstream update safely.

## Sources

- shadcn/ui, *Theming*, accessed 2026-12-21. <https://ui.shadcn.com/docs/theming>
- shadcn/ui, *registry-item.json: cssVars, css and files*, accessed 2026-12-21.
  <https://ui.shadcn.com/docs/registry/registry-item-json>
- shadcn/ui, *components.json*, accessed 2026-12-21.
  <https://ui.shadcn.com/docs/components-json>
- Tailwind CSS, *Theme variables*, accessed 2026-12-21.
  <https://tailwindcss.com/docs/theme>
- Base UI, *Composition and render prop*, accessed 2026-12-21.
  <https://base-ui.com/react/overview/quick-start>
