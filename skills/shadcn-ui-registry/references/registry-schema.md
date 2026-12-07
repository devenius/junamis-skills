# Registry schema

## When to load this reference

Load when writing or reviewing `registry.json` and `registry-item.json`, adding an item, choosing an item or file type, resolving a target path, composing a large registry with `include`, or deciding whether a dependency belongs in `dependencies` or `registryDependencies`.

## Two schemas, two jobs

| File | Scope | Required fields |
|---|---|---|
| `registry.json` | Registry catalog | `name`, `homepage`, and at least one of `items` or `include` |
| `registry-item.json` | One distributable item | `name`, `type`, and normally `files`; blocks also use `title` and `description` |

Both carry `$schema`: `https://ui.shadcn.com/schema/registry.json` and `https://ui.shadcn.com/schema/registry-item.json`. A built item is served as JSON at a URL that the CLI can resolve.

## Minimal catalog

```json
{
  "$schema": "https://ui.shadcn.com/schema/registry.json",
  "name": "acme",
  "homepage": "https://acme.com",
  "items": [
    {
      "name": "button",
      "type": "registry:ui",
      "title": "Button",
      "description": "A simple button component.",
      "files": [
        {
          "path": "components/ui/button.tsx",
          "type": "registry:ui"
        }
      ]
    }
  ]
}
```

`name` is used in registry metadata and must be unique across the resolved registry. `homepage` identifies the project. Item names should be short, stable and descriptive enough for search.

## Item types

| Type | Use for |
|---|---|
| `registry:base` | A complete design system or base layer |
| `registry:block` | A complex component with multiple files and often dependencies |
| `registry:component` | A simple component |
| `registry:ui` | A UI component or single-file primitive |
| `registry:lib` | Library code and utilities |
| `registry:hook` | A reusable hook |
| `registry:page` | A page or file-based route; `target` required |
| `registry:file` | Miscellaneous files; `target` required |
| `registry:font` | Font configuration and package |
| `registry:style` | A registry style, such as a named style |
| `registry:theme` | A theme token set |
| `registry:item` | A universal item that does not fit the others |

The type affects the target path and how the CLI resolves the item. Do not label a multi-file block as `registry:ui` to make it look simpler.

## Files and targets

Each file has `path`, `type` and an optional `target`.

```json
{
  "files": [
    {
      "path": "registry/new-york/hello-world/page.tsx",
      "type": "registry:page",
      "target": "app/hello/page.tsx"
    },
    {
      "path": "registry/new-york/hello-world/hello-world.tsx",
      "type": "registry:component"
    },
    {
      "path": "registry/new-york/hello-world/.env.example",
      "type": "registry:file",
      "target": "~/.env.example"
    }
  ]
}
```

- `path` is the source path read by the build.
- `target` is where the file is written. It is required for `registry:page` and `registry:file`; otherwise the CLI uses `components.json`.
- `~` means the project root.
- `@components/`, `@ui/`, `@lib/` and `@hooks/` resolve to the user's configured directories. They are supported only at the start of `target`; `@utils/` is not a placeholder because `utils` points to a file.
- An unknown placeholder or an embedded placeholder is treated as a literal path. Verify the resolved path instead of assuming it is safe.

A target can deliberately place a file in a directory different from its type, for example a `registry:ui` file installed under `@lib/`. That is allowed but should be rare and documented.

## Dependencies

| Field | Meaning | Example |
|---|---|---|
| `dependencies` | npm packages required at runtime | `"@radix-ui/react-accordion"`, `"zod"`, `"motion"` |
| `devDependencies` | npm packages needed only for development | `"tw-animate-css"` |
| `registryDependencies` | Other registry items, resolved recursively | `"button"`, `"@acme/input-form"`, `"acme/ui/button#v1.2.0"` |
| `files[].path` | Source file belonging to this item | `"registry/default/card/card.tsx"` |

Use `name@version` to constrain an npm dependency. Do not rely on the registry to infer a version from the project's existing package. List every package the installed source imports, including peer dependencies that the project must provide.

Registry dependency addresses:

- Bare `button` means the built-in shadcn/ui item, not an item in the same GitHub repository.
- `@namespace/item` resolves through `components.json` registries.
- `owner/repo/item` addresses a GitHub registry; pin `#tag` or `#full-sha` for reproducibility.
- `https://.../item.json` and `./item.json` address a URL or a local item.

Refs are not inherited across dependencies. If a dependency must be reproducible, pin that dependency itself.

## CSS, fonts and environment variables

`cssVars` supplies token values. In Tailwind v4 projects, prefer `cssVars.theme`, `cssVars.light` and `cssVars.dark` instead of the deprecated `tailwind.config` shape.

```json
{
  "cssVars": {
    "theme": { "font-heading": "Poppins, sans-serif" },
    "light": { "brand": "oklch(0.205 0.015 18)" },
    "dark": { "brand": "oklch(0.205 0.015 18)" }
  }
}
```

`css` can add rules such as `@layer base`, `@layer components`, `@utility`, `@keyframes` and `@plugin`. Review it like source code; it can change global element styles.

`envVars` writes development or example values to `.env.local` or `.env` and does not overwrite existing values. It must never be used for production secrets. A registry item that requests a live key or database URL should be rejected.

`font` is required for `registry:font` and describes family, provider, import, variable, subsets and the non-Next.js dependency. Verify the provider and import against the installed framework.

`docs` is shown during installation and can explain a required key or setup step. It is documentation, not an enforcement mechanism.

## Compose with include

A root catalog can include other catalogs:

```json
{
  "$schema": "https://ui.shadcn.com/schema/registry.json",
  "name": "acme",
  "homepage": "https://acme.com",
  "include": ["components/ui/registry.json", "hooks/registry.json"]
}
```

- Include paths are relative and must name an explicit `registry.json`; folder shorthand is not supported.
- Included files may omit `name` and `homepage`; the root must define them.
- Item file paths are relative to the file that declares the item.
- Names must be unique across all included files.
- `shadcn build` flattens the output and removes `include`.

## Build and serve

```bash
pnpm dlx shadcn@latest build
pnpm dlx shadcn@latest build --output ./public/registry
```

The default output is `public/r`, producing `public/r/<item>.json` and a catalog. Serve those files as static JSON, or use the documented producer loaders from `shadcn/registry` to resolve the source catalog at request time. If using the loaders, install `shadcn` as a runtime dependency and handle not-found items distinctly from server failures.

Test the deployed registry with the same commands consumers use:

```bash
pnpm dlx shadcn@latest list http://localhost:3000/r/registry.json
pnpm dlx shadcn@latest search http://localhost:3000/r/registry.json --query button
pnpm dlx shadcn@latest view http://localhost:3000/r/button.json
pnpm dlx shadcn@latest add http://localhost:3000/r/button.json
```

## Schema review checklist

- `$schema` is present and the installed schema matches the payload.
- The catalog has `name`, `homepage` and at least one item or include.
- Item names are unique across includes.
- Every item has a valid `type`, and page/file items have `target`.
- Every file path exists and every target stays inside the intended project.
- All runtime, dev and registry dependencies are listed and version-constrained where needed.
- `cssVars` supplies both light and dark values for tokens that need them.
- `css` does not contain global rules unrelated to the item.
- `envVars` contains examples only, never production secrets.
- The built JSON was fetched and installed with `view` and `add`, not only validated on disk.

## Sources

- shadcn/ui, *Registry: Getting Started*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/getting-started>
- shadcn/ui, *registry.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/registry-json>
- shadcn/ui, *registry-item.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/registry-item-json>
- shadcn/ui, *CLI*, accessed 2026-12-07. <https://ui.shadcn.com/docs/cli>
- shadcn/ui, *components.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- npm, *shadcn 4.24.1 package metadata*, published package inspected 2026-12-07. <https://registry.npmjs.org/shadcn/latest>
