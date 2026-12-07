# Sources

## When to load this reference

Load when checking the exact CLI command, `components.json` field, registry schema, primitive behavior or Tailwind wiring behind a shadcn/ui recommendation, or when deciding whether advice applies to the installed version.

## Version anchors

| Component | Anchor at authoring | What changes |
|---|---|---|
| shadcn CLI | 4.24.1 | Commands, flags, presets, templates, migrations and registry schema |
| Component source | Copied, not versioned as a package | Every install/update is a source change |
| Primitive base | Base UI is the documented default from July 2026; Radix and React Aria remain supported | Imports, composition APIs and behavior |
| Tailwind | v4 CSS-first is the current line; v3 projects keep the JS config | CSS entry, `@theme inline`, dark variant, animation package |
| `cn` | Current registries import the `cn` package; older projects use a local `clsx` + `tailwind-merge` helper | Import path and dependency footprint |
| Registry | `registry.json` and `registry-item.json` schemas | Item types, targets, includes and dependency fields |

These anchors are not a substitute for discovery. Run `shadcn info --json`, read `components.json`, inspect component imports and check the installed Tailwind major.

## shadcn/ui documentation

- **Introduction / components** — what is copied, what is owned, and how the model differs from a package. <https://ui.shadcn.com/docs>
- **CLI** — `init`, `add`, `apply`, `view`, `search`, `build`, `docs`, `info`, `migrate`, and their options. <https://ui.shadcn.com/docs/cli>
- **`components.json`** — `style`, `rsc`, `tsx`, `tailwind` fields, aliases, `registries`, `iconLibrary`, immutable initialization choices. <https://ui.shadcn.com/docs/components-json>
- **Theming** — semantic token pairs, `:root`/`.dark`, `@theme inline`, radius scale, base colors, `cssVariables`. <https://ui.shadcn.com/docs/theming>
- **Manual installation** — current dependency list, CSS entry, aliases and `cn` helper. <https://ui.shadcn.com/docs/installation/manual>
- **Registry** — running a code registry, namespaces, authentication and schema links. <https://ui.shadcn.com/docs/registry>
- **`registry.json`** — root schema, `items`, `include`, `homepage`. <https://ui.shadcn.com/docs/registry/registry-json>
- **`registry-item.json`** — item types, `dependencies`, `registryDependencies`, `files`, `target`, `cssVars`, `css`, `envVars`, `docs`, `meta`. <https://ui.shadcn.com/docs/registry/registry-item-json>
- **Changelog** — CLI v4 (February 2026), unified Radix package, Base UI default (July 2026), `cn` package (September 2026), registries and presets. <https://ui.shadcn.com/docs/changelog>

Accessed 2026-12-07. The documentation describes the current line; a project may be older.

## Primitive libraries

- **Base UI** — quick start, composition, accessibility and component behavior. <https://base-ui.com/react/overview/quick-start>
- **Radix UI Primitives** — accessibility, `asChild`, component APIs. <https://www.radix-ui.com/primitives/docs/overview/introduction>
- **React Aria** — accessible components, collections and composition. <https://react-spectrum.adobe.com/react-aria/>

Accessed 2026-12-07. Read the installed component's imports before using a base-specific API.

## Tailwind and accessibility

- **Tailwind CSS** — Theme variables, Dark mode, Functions and directives, Detecting classes in source files, Upgrade guide. <https://tailwindcss.com/docs>
- **WCAG 2.2** — names, roles, focus, contrast, target size and status messages. <https://www.w3.org/TR/WCAG22/>
- **WAI-ARIA Authoring Practices Guide** — keyboard patterns for dialogs, menus, tabs and comboboxes. <https://www.w3.org/WAI/ARIA/apg/>

Accessed 2026-12-07.

## Evidence rules

| Claim | Sufficient evidence | Insufficient evidence |
|---|---|---|
| The project uses shadcn/ui | `components.json` plus copied files | A Tailwind project with a `Button` |
| The primitive base | Actual imports and installed package | The catalog description or a remembered default |
| The Tailwind major | CSS entry, config style and installed version | `components.json` alone |
| `cn` convention | Helper import and installed package | A snippet from the current docs |
| A component is customized | Diff against the pinned upstream item | The component looks different |
| An update is safe | Dry-run/diff, tests, visual and accessibility checks | The file compiles |
| A registry item is trusted | Source, version/tag, payload and dependency review | A public URL or a popular name |
| An accessibility behavior works | Keyboard and accessibility-tree evidence | The primitive's marketing page |

## Measurement and claim cautions

- Do not claim a CLI command or flag exists without checking the installed CLI's `--help` or the versioned documentation.
- Do not claim a component is accessible because it uses a primitive. Verify the composition.
- Do not claim an update preserved local changes unless the diff was reviewed.
- Do not present a preset or base-color migration as a visual no-op; it rewrites theme tokens.
- Do not copy an external skill's component source into the repository. Use it as advisory guidance, then resolve the actual registry item.

## What is intentionally not covered here

- Component contract design, slots and controlled state: `frontend-components`.
- Accessibility audit method and assistive-technology testing: `frontend-accessibility`.
- Theme and variant customization: `shadcn-ui-customization`.
- Registry publishing, private auth and dependency review: `shadcn-ui-registry`.
- Upgrade and visual regression suites: `shadcn-ui-validation`.
- Tailwind installation, tokens and migration: `tailwindcss-configuration`.

## Sources

- shadcn/ui documentation and changelog, pages listed above. Accessed 2026-12-07. <https://ui.shadcn.com/docs>
- Version anchor: shadcn CLI 4.24.1, checked 2026-12-07. Re-check the installed CLI before quoting a command.
- Base UI, Radix UI and React Aria documentation, pages listed above. Accessed 2026-12-07.
- Tailwind CSS documentation, WCAG 2.2 and WAI-ARIA APG, pages listed above. Accessed 2026-12-07.
