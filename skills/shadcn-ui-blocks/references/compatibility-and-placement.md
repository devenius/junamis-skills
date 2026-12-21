# Compatibility and placement

## When to load this reference

Load before installing a block, or when an installed block behaves differently from
its siblings, lands in an unexpected directory or collides with owned files.

## Primitive base

The project's `components.json` `style` encodes a base and a visual variant:

| Style prefix | Primitive library | Typical package |
|---|---|---|
| `base-*` | Base UI | `@base-ui/react` |
| `radix-*` | Radix UI | `radix-ui` or `@radix-ui/*` |
| `aria-*` | React Aria | `react-aria-components` |

Verify from the manifest and actual imports, not from the registry's marketing:

```bash
rg -n '@base-ui/react|radix-ui|@radix-ui|react-aria-components' package.json src app components
```

A block authored for another base may compile and still be wrong: composition props
(`render` versus `asChild`), state attributes (`data-open` versus `data-state`),
portals, focus management and animation hooks differ.

## Style-aware registries

Some registries substitute the project's style into the URL:

```json
{ "registries": { "@vendor": "https://vendor.example/r/{style}/{name}.json" } }
```

With `"style": "base-nova"`, the CLI requests `/r/base-nova/<name>.json`. Others serve
one fixed build and ignore the base. Before installing:

1. Read the URL template in `components.json`.
2. Fetch the exact item URL the CLI will use.
3. Check its imports and dependencies for the project's primitive library.
4. If the registry does not support `{style}`, inspect the single build and decide
   whether it is base-agnostic plain markup or a mismatch.

Never infer compatibility from a registry name or a catalog description.

## Tailwind and framework

- Tailwind v4 uses `@import "tailwindcss"`, `@theme inline`, CSS-first configuration
  and `@custom-variant`. Tailwind v3 uses a JavaScript config. Blocks written for one
  major often use utilities or directives the other does not have.
- Check the React/framework major and the rendering model. A block with `"use client"`,
  server actions, `next/navigation`, `next/image` or metadata exports assumes Next.js
  or an RSC boundary. In a Vite SPA the directive is a no-op but the Next imports are
  not.
- Check `rsc` in `components.json` and whether the item assumes a server component
  boundary.

## Aliases and targets

`files[].target` is authoritative. When absent, the CLI maps the file `type` to the
project's aliases from `components.json`:

| Alias | Typical meaning |
|---|---|
| `ui` | The primitive component directory |
| `components` | The general component directory |
| `lib` | Shared library code |
| `hooks` | React hooks |

Targets support `~` for the project root and `@ui/`, `@components/`, `@lib/`,
`@hooks/` placeholders resolved from `components.json`. A target can point outside the
directory implied by the file type, so read every target.

Resolution rules that matter:

- Files are deduplicated by target path; the last resolved item wins.
- Registry dependencies are resolved before the parent item in topological order.
- Dependencies are not version-scoped across registries; each namespace has its own
  auth and URL template.

## Placement conventions

| Artifact | Placement | Reason |
|---|---|---|
| Project primitive from the configured base | `ui` alias | Keeps the primitive layer coherent |
| Third-party primitive with its own namespace | `components/<namespace>/` | Preserves origin and upgrade path |
| Block used by one page | The page's local `components/` folder | Avoids a shared dumping ground |
| Block used across pages | Shared `components/` | Real reuse only |
| Hook | `hooks` alias | Matches project convention |
| Library helper | `lib` alias | Matches project convention |
| Route file (`registry:page`) | The routed page directory | The block is the page |
| Shell, sidebar, layout, provider | Do not install | The block would replace ownership |
| Demo data and fixtures | Next to the demo, never in production paths | Easy to delete |

If the CLI places a page-only block in a shared directory, move it after install and
update imports. Do not leave it where it landed just because it compiles.

## Collision handling

Before writing:

```bash
git status --short
git diff -- <target paths>
```

- Identical file: let the CLI skip it.
- Upstream file with local changes: diff, then merge, wrap or deliberately replace.
- Different item at the same target: rename or namespace one of them.
- Target in the shell or config: stop and reject the item.

Never use `--overwrite` to resolve a collision you have not read.

## Sources

- shadcn/ui, *components.json*, accessed 2026-12-21.
  <https://ui.shadcn.com/docs/components-json>
- shadcn/ui, *registry-item.json: files and target placeholders*, accessed
  2026-12-21. <https://ui.shadcn.com/docs/registry/registry-item-json>
- shadcn/ui, *Namespaces*, accessed 2026-12-21.
  <https://ui.shadcn.com/docs/registry/namespace>
- Base UI, *Quick start*, accessed 2026-12-21.
  <https://base-ui.com/react/overview/quick-start>
- Radix UI, *Primitives*, accessed 2026-12-21.
  <https://www.radix-ui.com/primitives/docs/overview/introduction>
- React Aria, *Introduction*, accessed 2026-12-21.
  <https://react-spectrum.adobe.com/react-aria/>
