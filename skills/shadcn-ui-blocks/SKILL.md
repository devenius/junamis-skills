---
name: shadcn-ui-blocks
description: "Use when selecting, installing, placing or adapting shadcn-compatible registry blocks: multi-file sections and screens that carry primitives, components, hooks, demo data and sometimes a page. Covers primitive-base compatibility, dependency and source review, target placement, token conversion, CSS-variable merging and install verification without duplicating general supply-chain method."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shadcn-ui
  category: web-frontend
  kind: capability
---

# shadcn/ui blocks

## Purpose and activation

Use a block from a shadcn-compatible registry without importing another design
system's assumptions along with it. A block is multi-file copied source: primitives,
components, hooks, demo data and sometimes a whole page. The deliverable is a reviewed
install that matches the project's primitive base, Tailwind major, aliases, token
system and shell ownership, with the source and every local adaptation recorded.

Activate when:

- a registry block, section, screen or dashboard is being evaluated or installed;
- a third-party registry namespace must be configured or an item URL resolved;
- an installed block imports missing files, the wrong primitive library or raw colors;
- block files landed in the wrong directory or collided with owned components;
- a block's `cssVars`, dependencies or `target` paths must be reviewed before merging;
- a demo or reference page is being assembled from registry items.

## When not to use

- A single primitive or a one-file component: use `shadcn-ui` or `shadcn-ui-registry`.
- Publishing, authenticating or operating a registry: use `shadcn-ui-registry`.
- Theming an already-installed component: use `shadcn-ui-customization`.
- Test strategy or visual regression for installed code: use `shadcn-ui-validation`.
- General dependency inventory, SBOM, provenance or vulnerability triage: use
  `security-supply-chain`; this skill supplies the block-specific payload review.
- Replacing an application shell, sidebar or navigation: that is an application
  architecture decision, not a block install.
- Component API design independent of where the code came from: use
  `frontend-components`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Config | `components.json`: `style` (base + variant), `rsc`, `tsx`, Tailwind CSS entry, base color, CSS variables, aliases, icon library, `registries` map |
| Primitive base | `@base-ui/react`, `radix-ui`/`@radix-ui/*`, or `react-aria-components` in the manifest and in actual imports; never infer from the registry name |
| Installed set | `shadcn info`; existing `ui` primitives; prior blocks and their local divergence |
| Tailwind | Installed major, CSS entry, `@theme` usage, dark variant, any v3 config |
| Shell ownership | Layout, header, sidebar, navigation and providers that blocks must not replace |
| Placement conventions | The `ui` alias, namespace folders, page-local component folders, hooks and lib aliases |
| Tokens | Semantic variables in light and dark, plus any existing `cssVars` from earlier installs |
| Tooling | Package manager, lockfile, typecheck, lint, build and test commands |
| Working tree | Branch, uncommitted work, last known-good commit and rollback path |
| Acceptance | Routes, viewports, themes and states that prove the block works |

Read the resolved item, not only its catalog card. A healthy catalog entry can still
serve a different base, Tailwind major or dependency set than the project uses.

## Workflow

1. **Record the baseline.** Branch, lockfile, `components.json`, installed CLI version
   and files at likely target paths. Note uncommitted work so a later failure can be
   attributed.
2. **Resolve deliberately.** Prefer a namespace or address pinned to a tag or commit.
   Confirm the registry URL pattern, whether `{style}` is supported, and that the item
   type is a block or component you actually need.
3. **Inspect the payload.** Run `shadcn view <item>` and read `type`, every
   `files[].path/type/target`, `registryDependencies`, `dependencies`,
   `devDependencies`, `cssVars`, `css`, `envVars`, `docs` and `meta`. Walk registry
   dependencies transitively, including cross-registry ones.
4. **Gate compatibility.** Check the table below. If a check fails, stop or choose a
   base-aware source; do not install and patch blindly.
5. **Review the source.** Search the payload for a second primitive library, internal
   import paths, asset imports, `"use client"`, raw palette classes, hardcoded colors,
   network calls, HTML sinks, secret access and environment variables.
6. **Preview the write.** `shadcn add <item> --dry-run`, then `--diff` for every file
   that will change. Confirm the resolved targets and the CSS merge.
7. **Install one item at a time.** Default to no overwrite. If a target exists, diff it
   and decide: keep, merge, wrap or deliberately replace. Never let `--all` decide.
8. **Place the files.** Keep primitives in the `ui` alias, namespaced library code in
   its namespace folder, and page-only examples in the page's own `components/`
   folder. Move them after install if the CLI's default is wrong; do not create fake
   folders to satisfy an item's internal imports.
9. **Adapt deliberately.** Repair imports, convert raw colors to semantic tokens,
   merge only genuinely missing CSS variables, keep `data-slot` and variant helpers,
   and avoid editing vendored files when a wrapper works.
10. **Integrate at the page level.** Compose the block inside the routed page, not in
    the shell. Do not add navigation entries, providers or global styles implicitly.
11. **Verify and record.** Run the project checks, exercise keyboard and both themes,
    review the final diff, and record registry, item, version/ref, CLI version, date,
    files and local divergence.

### Compatibility gate

| Check | Pass condition | On failure |
|---|---|---|
| Primitive base | Item imports only the project's base library | Reject, or find a style-aware build for the same base |
| Style placeholder | Registry serves the project's `{style}`, or item is plain markup | Fetch the item and inspect; do not assume |
| Tailwind major | Item syntax matches the installed major | Reject or port deliberately; never mix v3 config advice into v4 |
| Framework/RSC | Client/server directives and hooks fit the app boundary | Move the boundary or reject |
| Aliases and targets | Every target resolves inside owned directories | Reject items targeting the shell, config, CI or outside the project |
| Dependencies | No second primitive library, duplicate motion libs, `next-*` in a non-Next app, unexpected postinstall | Reject or replace with an equivalent already in the project |
| Tokens | `cssVars` do not overwrite existing semantic tokens | Merge only the missing variables, in light and dark |
| Shell | Block contains no sidebar app shell or layout replacement | Reference only; never install |

### What to do with a block

| Need | Prefer | Avoid |
|---|---|---|
| A full section with many composed parts | Registry block, reviewed and adapted | Rebuilding every part from scratch |
| One control or primitive | The primitive item | Installing a whole dashboard for one button |
| A product-unique layout | Compose project primitives | Forcing a marketing block into an app shell |
| A block that ships its own shell | Read it as reference | Installing it over the existing shell |
| An existing target file | Diff and merge | Blanket `--overwrite` |
| A page-only demo | Page-local `components/` | Leaving it in the shared `ui` folder |
| Third-party primitive | Its namespace folder | Mixing it into base-nova `ui` source |

## Correctness, security and operations

**Correctness**

- `target` is authoritative for `registry:page` and `registry:file` and can redirect a
  file away from its declared type. Placeholders (`@ui/`, `@components/`, `@lib/`,
  `@hooks/`) resolve from the consuming project's `components.json`.
- File deduplication is by target path and the last resolved item wins. A transitive
  dependency can override an earlier file; inspect resolution order.
- Registry dependency names are addresses, not semver ranges. Pin tags or commit SHAs
  when reproducibility matters; refs are not inherited by dependencies.
- `style` and the item's actual content can disagree. Compare the source, not only the
  config.
- A block copied from another base may compile but behave incorrectly: `asChild` vs
  `render`, `data-state` vs `data-open`, portal and animation APIs differ.

**Security**

- Treat every registry as untrusted code. The CLI does not execute it, but copied
  source, hooks, CSS and npm dependencies run in the project afterwards.
- Inspect for network calls, credential access, `eval`, dynamic imports, raw HTML
  sinks and postinstall scripts in added packages.
- Reject `envVars` requesting production secrets. Use ignored local files and the
  project's secret manager.
- Use HTTPS and least-privilege read-only tokens; never put a token in a query string.
- Verify license and attribution before redistributing. Registry health scores
  reliability and schema compliance, not code quality or security.
- Do not let a block add a second library for a role the project already has.

**Accessibility**

- A primitive supplies keyboard behavior and focus management, not accessible names,
  headings, error text or reading order.
- Dialogs and sheets still need titles and descriptions; menus and selects need
  labels; icon-only buttons need names.
- Verify focus return, Escape, outside click, scroll lock, target size and contrast
  after any wrapper, token or layout change. Test both themes.
- Respect reduced motion; many blocks are motion-heavy by default.

**Performance**

- Blocks bring large dependency trees and duplicate primitives. Prefer the smallest
  item that meets the need and check what it imports.
- Watch for duplicated motion libraries (`motion` and `framer-motion`), icon packages
  and chart libraries.
- Measure the bundle or route cost after install; lazy-load heavy demo-only regions.

**Maintainability**

- Copied code is owned code. Keep local divergence small, documented and preferably
  outside the copied file (wrapper, token, call-site).
- One `cn` implementation, one variant helper style, one primitive library.
- Record provenance so a future upgrade or rollback is possible. An unowned copied
  block is effectively unmaintained.

**Operations**

- Install one item per change on a branch; review the diff; keep a rollback commit.
- Do not run bulk installs or update scripts unreviewed on a shared branch.
- Capture visual evidence in the states and viewports that matter, with development
  fixtures only; never capture secrets or real personal data.

Version-dependent advice: the registry schema, item types, `target` placeholders, CLI
flags, `cn` packaging and default primitive base changed across 2025–2026. Read the
installed CLI help and current schema before relying on a remembered flag.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong primitive base | Missing module or broken behavior after install | Revert; install the base-matched build or port the primitive deliberately |
| Internal import path | `@/components/<vendor>/...` or `@/assets/...` does not exist | Repoint to the project's real file or add the asset; never create a fake folder tree |
| CSS-variable collision | Existing theme changes after install | Compare the stylesheet; restore overwritten tokens; add only missing ones |
| Unexpected target | A file appears in the shell, config or outside the project | Stop, delete it, reject or redirect the item |
| Block ships a shell | Duplicate sidebar, header or provider | Uninstall; use it as reference only |
| Raw palette colors | Block ignores theme or breaks in dark mode | Replace with semantic tokens before merging |
| Duplicate dependency | Two motion, icon or primitive libraries | Choose one; remove the extra; retest |
| Local edits overwritten | Customized file replaced | Restore from git, reapply the small diff, switch to wrapper/token |
| Floating version drift | Same command yields a different diff | Pin a tag, SHA or version parameter; record it |
| Missing namespace or auth | CLI says registry not configured or 401 | Configure the namespace/token in an ignored env file; verify `{name}` |
| Unlisted dependency | Build fails on an import the item did not declare | Treat as an item defect; add only after review or report upstream |
| Secret requested | `envVars` asks for a live key or database URL | Refuse; use a local placeholder or separate secret workflow |
| Hydration or theme mismatch | Flicker, wrong theme, server/client error | Fix the boundary and theme boot; do not suppress blindly |
| Inaccessible composition | Unlabeled control, trapped focus, invisible ring | Add names/titles; test the keyboard path; fix or replace the block |

If the registry cannot be fetched, authenticated or resolved, report the exact URL,
status and missing configuration. Do not substitute a file from an unknown source.

## Verification and completion criteria

Complete when:

- the registry, item, version/ref, CLI version and date are recorded;
- the resolved payload was inspected before writing: files, targets, registry and npm
  dependencies, CSS variables, CSS and environment variables;
- only the expected files, lockfile entries and CSS variables changed, and any
  overwrite was intentional and diff-reviewed;
- the project still uses one primitive library, one `cn` helper and one shell;
- typecheck, lint, build and the relevant component tests pass, or pre-existing
  failures are shown separately;
- the block renders in the real theme, in light and dark, at the target viewports;
- keyboard operation, focus return, labels, roles and overlay behavior were exercised;
- the final diff contains the block, its required primitives and the reviewed
  adaptations only;
- provenance, local divergence and a rollback path are stated.

Never report a block as usable because it installed without error.

## Related first-party skills

Load only what the task needs.

- `shadcn-ui` (family): copy-in ownership model, CLI and primitive-base decisions.
- `shadcn-ui-registry`: registry schemas, namespaces, authentication, publishing and
  version pinning.
- `shadcn-ui-customization`: tokens, variants, wrappers and dark mode after install.
- `shadcn-ui-validation`: behavior, accessibility and upgrade regression testing.
- `frontend-components`: component contracts and composition independent of source.
- `frontend-accessibility`: keyboard, focus, contrast and assistive-technology method.
- `tailwindcss` / `tailwindcss-configuration`: Tailwind major, CSS entry and theming.
- `react` or `nextjs`: framework boundaries and client/server behavior.
- `security-supply-chain`: SBOM, provenance, signing and vulnerability triage beyond
  the block payload.

## External recommendations

None. The parent `shadcn-ui` family records the two optional recommendations
(`shadcn-official`, `shadcn-community`); this capability adds none. They are advisory,
disabled by default and never bundled, and they do not replace reviewing the resolved
payload.

## Sources

- shadcn/ui, *Registry*, *Namespaces*, *Registry Directory*, *registry-item.json*,
  *components.json*, *CLI*. Accessed 2026-12-21. <https://ui.shadcn.com/docs>
- shadcn/ui registry directory index. Accessed 2026-12-21.
  <https://ui.shadcn.com/r/registries.json>
- Base UI documentation. Accessed 2026-12-21.
  <https://base-ui.com/react/overview/quick-start>
- ReUI, *Registry* and *Get Started*. Accessed 2026-12-21. <https://reui.io/docs>
- Watermelon UI, *Install Components with the shadcn CLI* and *shadcn Registry
  Guide*. Accessed 2026-12-21. <https://ui.watermelon.sh/cli>
- shadcnblocks, *Primitive Libraries*. Accessed 2026-12-21.
  <https://www.shadcnblocks.com/docs/primitive-libraries/overview>
- themes.dev, *Choosing a shadcn/ui primitive base*. Accessed 2026-12-21.
  <https://www.themes.dev/help/shadcn/choosing-a-primitive-base/>

## Reference map

| File | Load when |
|---|---|
| [Registry and block selection](references/registry-and-block-selection.md) | Choosing a block versus a primitive versus hand composition; reading catalog and item metadata |
| [Compatibility and placement](references/compatibility-and-placement.md) | Checking primitive base, Tailwind, RSC and aliases; deciding where files belong |
| [Adaptation and tokenization](references/adaptation-and-tokenization.md) | Relocating files, repairing imports, converting colors and pruning CSS variables |
| [Failure modes](references/failure-modes.md) | An install broke the build, overwrote work, added the wrong dependency or is inaccessible |
| [Sources](references/sources.md) | Checking exact shadcn and registry documentation with its version boundary |
