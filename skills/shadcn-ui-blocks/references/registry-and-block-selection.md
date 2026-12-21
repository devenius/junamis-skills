# Registry and block selection

## When to load this reference

Load when deciding what to install: a block, a primitive, a component or hand
composition; when reading a registry catalog or item payload; or when a catalog card
looks right but the resolved item may not fit.

## What a block is

A block is a multi-file registry item, usually `registry:block`, that composes
primitives and components into a section or screen. It can also carry:

- `registry:ui` primitives it depends on;
- hooks and library helpers;
- demo data, icons and assets;
- CSS variables and raw CSS;
- environment variable examples;
- a `registry:page` file with a `target` route.

Treat the block as source code with a manifest, not as a package. Its quality depends
on the registry, the item version and how much of it you keep.

## Catalog card versus resolved item

The catalog (`registry.json` or the namespace index) gives `name`, `type`, `title`,
`description`, dependencies and file paths. It is a discovery aid.

The resolved item (`<name>.json`) is the install contract. Read it with
`shadcn view <item>` or fetch the JSON directly. Confirm:

| Field | Question |
|---|---|
| `type` | Is it a block, component, page, hook or library? |
| `files[].path` | What is the source layout inside the registry? |
| `files[].type` | Does each file have the right role? |
| `files[].target` | Where will it actually land, and does it replace something owned? |
| `registryDependencies` | Which other items, from which namespaces, will be pulled in? |
| `dependencies` / `devDependencies` | Which npm packages, at what constraints? |
| `cssVars` | Which theme variables will be merged or overwritten? |
| `css` | Which global rules, utilities or keyframes will be added? |
| `envVars` | Which environment variables are expected, and are they secrets? |
| `docs` | What does the author require after install? |
| `meta` / `categories` | Is this a demo, a template, or production-intended? |

A healthy registry score means the catalog and item URLs are reliable. It says nothing
about code quality, security, primitive base or design fit.

## Selection matrix

| Situation | Choose | Why |
|---|---|---|
| A complete section with many composed parts | A block from a matching base | Cheaper than rebuilding, but review every file |
| One control or a small composition | The primitive or component item | A block brings unrelated files and dependencies |
| A product-unique layout | Compose existing project primitives | Blocks encode someone else's information architecture |
| A block that ships its own shell or sidebar | Read it as reference | Installing it duplicates the app shell |
| A page template with data wiring | A presentational block, then wire data yourself | Demo data and fetch logic rarely match the project |
| A single visual effect | The smallest item that provides it | Avoid pulling a dashboard for one animation |
| An item with no base-aware build | Port deliberately or skip | Mixing primitive libraries is a behavioral bug |

## Compatibility questions before install

1. Which primitive library does the block import: Base UI, Radix, React Aria or none?
2. Does the registry serve a build for the project's `{style}`, or one fixed build?
3. Which Tailwind major does the item assume?
4. Which framework and rendering model does it assume (Next.js App Router, Vite SPA,
   RSC, client-only)?
5. Do its import aliases match the project's `components.json`?
6. Does it require a provider, a CSS file or a global rule the project does not have?
7. Does it duplicate a primitive, motion library or icon package already installed?
8. Is the license compatible and is attribution required?
9. Is the item maintained, pinned and reproducible, or a floating demo?
10. Is the item small enough to review, or does it need to be trimmed before install?

## Block versus primitive versus composition

- **Primitive**: the accessible behavior layer. Install from the project's own base.
- **Component item**: one file with a focused API, often a styled primitive.
- **Block**: composition of many parts, sometimes a whole page.
- **Hand composition**: the project's own primitives plus its own layout.

Prefer, in order: an existing project component; a primitive with a small local
composition; a component item; a block. Move down only when the higher level cannot
meet the need. Every step down adds copied surface to own.

## Version and provenance

- Pin a tag or commit when the registry supports it. A namespace without a version is
  a moving target.
- Record the item address, resolved version, CLI version and install date.
- Keep the resolved item JSON or a link to it with the change record.
- Re-check the item before upgrading; registry items are not semver-versioned APIs.

## Sources

- shadcn/ui, *Registry* and *Registry Directory*, accessed 2026-12-21.
  <https://ui.shadcn.com/docs/registry>
- shadcn/ui, *registry.json* and *registry-item.json*, accessed 2026-12-21.
  <https://ui.shadcn.com/docs/registry/registry-item-json>
- shadcn/ui, *CLI*, accessed 2026-12-21. <https://ui.shadcn.com/docs/cli>
- shadcn/ui, *Registry Health*, accessed 2026-12-21.
  <https://ui.shadcn.com/docs/registry/health>
