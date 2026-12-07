# Upgrade validation

## When to load this reference

Load before upgrading the shadcn CLI, a copied component, a primitive base, Tailwind, icons, a preset or a registry item; or when a visual or behavioral diff appears after an upgrade and must be classified as intended or regressive.

## What counts as an upgrade

| Change | Why it can break copied code |
|---|---|
| New component or block version | Markup, props, `data-slot`, dependencies or CSS targets change |
| CLI major | Install layout, flags, aliases, registry resolution or defaults change |
| Tailwind major | Theme syntax, variants, preflight and utility output change |
| Primitive base | Focus, composition, `asChild`, positioning and ARIA differ |
| Icon library migration | Imports, sizes and decorative semantics change |
| Preset or theme application | Tokens, fonts and possibly components are replaced |
| `cn` / `tailwind-merge` migration | Class merge behavior can change overrides |
| RTL migration | Physical properties, spacing and icon orientation change |
| Framework major | Client boundaries, refs and hydration behavior change |

One upgrade can include several rows. Validate each explicitly instead of treating it as a dependency bump.

## Baseline before changing anything

Record:

- CLI invocation and version, `components.json`, and the primitive/Tailwind/framework versions;
- the installed registry item, tag or SHA for each copied component;
- local modifications against the registry version;
- the current test suite result, including pre-existing failures;
- light/dark visual baselines for the affected screens;
- the rollback commit or previous lockfile.

Without a baseline, a regression cannot be separated from a pre-existing defect.

## Inspect the candidate

Use the installed CLI's read-only paths before writing:

```bash
pnpm dlx shadcn@latest info
pnpm dlx shadcn@latest view <item>
pnpm dlx shadcn@latest add <item> --dry-run
pnpm dlx shadcn@latest add <item> --diff <path>
```

Flags and output vary by CLI version; confirm against the installed help. The rule is to see the payload and the diff before any overwrite.

Classify the diff:

| Diff category | Questions |
|---|---|
| Files and targets | Are files added, removed or moved? Does any target escape the expected directory? |
| Markup and `data-slot` | Did structure, slots or state attributes change? Do local selectors depend on them? |
| Props and types | Are names, defaults, variants or controlled behavior different? |
| Dependencies | Are packages added, removed, renamed or version-bumped? |
| CSS and tokens | Are variable names, utilities or global rules changed? |
| Server/client boundary | Did a file gain or lose a client directive, import or server dependency? |
| Accessibility | Did roles, names, focus or keyboard behavior change? |
| Docs and migration notes | Is there a required manual step or deprecation? |

### Tailwind v4 changes that commonly alter copied output

| v3 | v4 | Effect on shadcn/ui |
|---|---|---|
| `@tailwind base/components/utilities` | `@import "tailwindcss"` | The CSS entry must be migrated, not just the dependency |
| `shadow-sm` / `shadow` | `shadow-xs` / `shadow-sm` | Cards, buttons and popovers can shift elevation |
| `ring` | `ring-3`; default ring color is `currentColor` | Focus rings can become thinner or change color |
| `outline-none` | `outline-hidden` | Removing focus outlines can regress accessibility |
| Default border color `gray-200` | `currentColor` | Uncolored borders can disappear or change |
| Buttons use `cursor: pointer` | `cursor: default` | Interaction affordance changes unless restored |

These are migration facts from the Tailwind upgrade guide, not proof that a specific project is affected. Confirm the installed major and inspect the built CSS.

## Apply safely

1. Work on a branch with a clean baseline.
2. Upgrade one item or one dimension at a time. Do not combine a Tailwind migration, a base migration and a theme preset in one commit.
3. Install without overwrite first. Merge or reapply local customizations deliberately.
4. Keep tokens and wrappers as the stable layer; if an upgrade erases a local variant, move the durable part out of the copied file.
5. Inspect the lockfile and every generated CSS change.
6. Run type-check, lint, build and the component tests before opening the browser.
7. Run the state, accessibility and visual matrix.
8. Commit with the old and new versions and a short risk note.

## Visual regression

A useful visual test is deterministic:

- fixed browser and viewport per case;
- pinned fonts and no external network;
- animations and transitions disabled;
- seeded data, fixed dates and locale;
- stable theme and direction;
- masks only for genuinely unstable regions, documented.

Snapshot each meaningful public state, not every internal variation. At minimum: default, hover/focus where visual, disabled, invalid, loading, empty, error, dark, narrow width, RTL if supported.

Review every diff. A threshold that hides small changes can hide a lost border, a clipped label or an invisible focus ring. Accept a diff only with an explanation (token change, intended spacing, new variant) and update the baseline in the same commit.

Avoid snapshotting portals by clipping them out of the viewport; capture the overlay in its real position or use a dedicated component screenshot.

## Behavior regression

Re-run the matrix from `shadcn-ui-validation`:

- public variants, sizes and states;
- keyboard and focus paths for interactive components;
- forms, errors, pending and failure states;
- responsive reflow and zoom;
- announcements and accessibility-tree state;
- dark mode and scoped brand.

A component can look identical and still regress keyboard behavior, error association or focus return.

## Rollback

Rollback is part of the upgrade plan:

- revert the upgrade commit and reinstall from the previous lockfile;
- if only one item regressed, revert that item and keep the rest;
- if a preset changed many files, revert the whole apply rather than repairing selectively;
- verify the rollback with the same matrix;
- record why the upgrade was reverted and what must change before retrying.

Do not leave the repository in a half-upgraded state across a release.

## Failure patterns

| Symptom | Likely cause | Response |
|---|---|---|
| Component renders but keyboard is broken | Primitive or composition changed | Stop; restore the previous item; verify the primitive API |
| Visual diff everywhere | Tailwind preflight, font or radius change | Separate the global change from the item change; review token diffs |
| Only one theme regressed | Token override missing in `.dark` | Recheck the pair; do not accept a light-only baseline |
| Focus ring disappeared | Ring token or outline reset changed | Restore a visible ring and test on every surface |
| Build fails after upgrade | Dependency or import path changed | Inspect the lockfile and item payload; do not add a package blindly |
| Snapshot compares unstable output | Fonts, dates, animation or data | Fix determinism before accepting a new baseline |
| Local variant vanished | Overwrite during install | Reapply the minimal diff or move it to a wrapper/token |
| Tests pass but users report a bug | Matrix misses the real state | Add the missing state and a regression case |

## Sources

- shadcn/ui, *CLI*, accessed 2026-12-07. <https://ui.shadcn.com/docs/cli>
- shadcn/ui, *Registry: Getting Started*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/getting-started>
- shadcn/ui, *registry-item.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/registry-item-json>
- shadcn/ui, *components.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- shadcn/ui, *Theming*, accessed 2026-12-07. <https://ui.shadcn.com/docs/theming>
- Tailwind Labs, *Upgrade guide*, accessed 2026-12-07. <https://tailwindcss.com/docs/upgrade-guide>
- npm, *shadcn 4.24.1 package metadata*, published package inspected 2026-12-07. <https://registry.npmjs.org/shadcn/latest>
