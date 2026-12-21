# Sources

## When to load this reference

Load when a claim depends on a shadcn, registry or primitive-library version, or when
re-verifying this skill against newer documentation.

## Primary sources

| Topic | Source | Version / date | Used for |
|---|---|---|---|
| Registry model, schemas | shadcn/ui, *Registry* and *registry-item.json*: <https://ui.shadcn.com/docs/registry> | Accessed 2026-12-21 | Item types, file targets, dependencies, cssVars, css, envVars, font |
| Namespaces and auth | shadcn/ui, *Namespaces*: <https://ui.shadcn.com/docs/registry/namespace> | Accessed 2026-12-21 | `{name}` and `{style}` placeholders, headers, params, env expansion |
| Registry directory | shadcn/ui, *Registry Directory*: <https://ui.shadcn.com/docs/directory> and <https://ui.shadcn.com/r/registries.json> | Accessed 2026-12-21 | Auto-resolution of namespaces, community registry list |
| Project configuration | shadcn/ui, *components.json*: <https://ui.shadcn.com/docs/components-json> | Accessed 2026-12-21 | style, aliases, registries, Tailwind entry |
| CLI behavior | shadcn/ui, *CLI*: <https://ui.shadcn.com/docs/cli> | CLI 4.24.1 observed 2026-12-21 | add, view, search, docs, info, registry, build, mcp, dry-run flags |
| Base UI API | Base UI: <https://base-ui.com/react/overview/quick-start> | Accessed 2026-12-21 | `render` composition, primitive behavior |
| Radix UI API | Radix UI: <https://www.radix-ui.com/primitives/docs/overview/introduction> | Accessed 2026-12-21 | `asChild` composition, primitive behavior |
| React Aria API | React Aria: <https://react-spectrum.adobe.com/react-aria/> | Accessed 2026-12-21 | `isDisabled`/selection conventions |
| Tailwind theme API | Tailwind CSS, *Theme variables*: <https://tailwindcss.com/docs/theme> | v4, accessed 2026-12-21 | `@theme inline`, token mapping |
| ReUI registry | ReUI, *Registry*: <https://reui.io/docs/registry> | Accessed 2026-12-21 | `{style}` usage, Base UI and Radix builds, `cn` packaging |
| Watermelon UI registry | Watermelon UI, *CLI*: <https://ui.watermelon.sh/cli> and *shadcn Registry Guide*: <https://ui.watermelon.sh/guides/shadcn-registry> | Accessed 2026-12-21 | URL installs, `-base` variants, mixed item bases |
| Style-aware blocks | shadcnblocks, *Primitive Libraries*: <https://www.shadcnblocks.com/docs/primitive-libraries/overview> | Accessed 2026-12-21 | Why `{style}` determines Base UI vs Radix vs React Aria |
| Base comparison | themes.dev, *Choosing a shadcn/ui primitive base*: <https://www.themes.dev/help/shadcn/choosing-a-primitive-base/> | Accessed 2026-12-21 | Trade-offs between the four bases |

## Version boundary

This skill was authored against:

- shadcn CLI 4.24.1;
- the `base-nova` style family (Base UI), with Radix and React Aria discussed for
  compatibility;
- Tailwind CSS 4.

The registry schema, supported item types, `target` placeholders, CLI commands,
`cn` packaging and default primitive base have changed repeatedly. Treat any flag,
field or default from memory as unverified until the installed CLI help or current
schema confirms it.

## How to re-verify

```bash
shadcn --version
shadcn info
shadcn add --help
shadcn view @namespace/item
shadcn add @namespace/item --dry-run
```

For a registry URL, fetch the catalog and the exact item JSON the CLI would request.
For a primitive question, check the installed package version and its documentation,
not a blog post.

## Sources

The table above is the source list for this reference and for the skill's version
claims.
