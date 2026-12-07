# Failure modes and recovery

## When to load this reference

Load when a shadcn/ui component does not render, loses styles after an install, imports the wrong primitive, resists an update, breaks after a wrapper change, or produces an accessibility regression. Start from the config and imports; do not guess from the visible symptom.

## Diagnostic order

1. **Read `components.json` and the CSS entry.** Confirm `tailwind.css`, `tailwind.config`, `baseColor` and `cssVariables`.
2. **Read the component's imports.** Identify the primitive base, the `cn` helper and every local alias.
3. **Confirm the Tailwind major.** A v4 project needs the CSS-first entry and `@theme inline`; a v3 project needs its JS config.
4. **Inspect the resolved item.** Use `view`, `--dry-run` or `--diff`; confirm file targets, registry dependencies and npm dependencies.
5. **Check the build output.** Missing utilities and theme variables are visible in the emitted CSS.
6. **Check the rendered behavior.** Focus, portal, overlay and keyboard failures are not CSS problems.
7. **Check provenance.** Which registry, tag/SHA and CLI version produced the file, and which local edits exist.

## Symptom table

| Symptom | Likely cause | Recovery | Proof |
|---|---|---|---|
| Component renders unstyled | Tailwind entry not imported, `shadcn/tailwind.css` missing, or content source does not include the file | Fix the CSS entry/source; rebuild | Utilities and token variables exist in output |
| Token utilities have no value | `@theme inline` mapping missing, or `:root`/`.dark` variables absent | Add the mapping and both theme blocks | `bg-primary` resolves to the intended color |
| `cn` is not exported | The project switched to the `cn` package, or the local helper was removed | Choose one convention and update imports/re-export | Type-check and render pass |
| Primitive import cannot resolve | Base UI, Radix or React Aria mismatch; missing unified `radix-ui` package | Install the matching item/base or adapt the component deliberately | Build resolves every import |
| “Cannot find module @/…” | `components.json` aliases and `tsconfig`/package imports disagree | Align aliases and resolver config | Type-check and CLI placement agree |
| `asChild` does nothing | Base UI uses a different composition API, or the primitive does not support it | Read the installed component and use its supported API | The rendered element has the intended role and behavior |
| Dialog/menu has no accessible name | Composition omitted a title/label | Add a visible or `sr-only` title and description | Accessibility tree exposes the name |
| Focus is lost after close | Wrapper replaced the primitive's trigger or portal handling | Compose the primitive; forward props and refs | Focus returns to the trigger |
| Dark mode flashes | Theme applied after paint, or the dark variant does not match the class | Fix boot script and `@custom-variant dark` | First paint is correct |
| `add` replaced local edits | `--overwrite` used without a diff | Restore from git, reapply edits, switch to diff/wrap | Local change is present and documented |
| Update changes behavior | Upstream item changed; dependency major moved | Diff, read changelog, rerun behavior/visual tests | Matrix passes against the baseline |
| New component looks unlike siblings | Different style/preset or diverged copied file | Compare with upstream and project convention | Tokens, radius, focus and density align |
| `style`/`baseColor` cannot change | Initialization choice is immutable | Re-initialize or migrate deliberately | Baseline and snapshots reviewed |
| Registry install runs unexpected code | Untrusted item, install script or unlisted dependency | Stop, remove, review payload and lockfile | No unexplained network or secret access |

## Missing styles after `add`

Check in this order:

1. Does the CSS entry import Tailwind and the shadcn CSS layer?
2. Does `components.json` point to that exact file?
3. Does the build actually include the file that contains the new component?
4. Is the class dynamic or absent from the scanned sources?
5. Is the token defined in `:root` and `.dark`, and mapped through `@theme inline`?
6. Is a second Tailwind build or stale CSS file being served?

A common failure is a correct component in a project whose CSS entry was never updated. Another is a v4 component placed in a v3 token/config setup.

## Mixed primitives

Symptoms include duplicate overlay roots, inconsistent `asChild` behavior, two versions of the same primitive and conflicting focus management. Recovery:

- Choose one base for the component tree.
- Reinstall the item from the matching style/base, or adapt it explicitly.
- Remove the unused primitive dependency only after searching all imports.
- Re-test focus, Escape, outside click and portal clipping.

Do not maintain a translation layer that maps every prop between bases unless the project has deliberately chosen that architecture.

## Update and overwrite recovery

If `--overwrite` removed local work:

1. Stop further installs.
2. Restore the file from version control or the last known commit.
3. Reapply the local change in the smallest layer (call site, wrapper, token).
4. Compare the upstream item with the restored file and document the divergence.
5. Add the file and the behavior to the validation matrix.
6. Use `--dry-run` and `--diff` before the next update.

If the local change is substantial and recurring, consider a wrapper or a maintained fork with an explicit owner instead of reapplying a patch forever.

## Accessibility regressions

| Regression | Cause | Fix |
|---|---|---|
| Dialog title missing | Composition omitted `DialogTitle` | Add a visible or `sr-only` title and description |
| Icon-only button unnamed | Copy removed the label or `aria-label` | Restore a name; keep the icon decorative |
| Focus ring removed | Style override used `outline-none` | Restore `focus-visible` with a visible ring/outline |
| Escape does not close | Wrapper intercepted the key or replaced the primitive | Compose the primitive and forward handlers |
| Overlay focus escapes | Portal/`asChild` misuse or a custom wrapper | Use the primitive's focus management; test Tab |
| Error not announced | Field not connected to `aria-describedby`/`aria-invalid` | Wire the form state; use `frontend-forms` |
| RTL layout broken | Physical margins in a copied older item | Use logical properties and test both directions |

A primitive's accessibility guarantees end at the behavior it implements. The composition still owns names, content and state wiring.

## When to stop

Report `blocked` and name the missing evidence when:

- the primitive base or Tailwind major cannot be determined;
- the registry source, version/tag or resolved payload is unavailable;
- the project has uncommitted local edits and no baseline;
- the failure requires a dependency major upgrade or a full re-initialization;
- accessibility behavior cannot be exercised in the available browser or assistive technology.

Do not claim an update is safe because the file compiles. It is safe when the diff, behavior, theme and accessibility checks have evidence.

## Sources

- shadcn/ui CLI, `components.json`, installation, theming and changelog. Accessed 2026-12-07. <https://ui.shadcn.com/docs>
- shadcn/ui registry item schema and file targets. Accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/registry-item-json>
- Base UI, Radix UI and React Aria composition and accessibility documentation. Accessed 2026-12-07. <https://base-ui.com/react/overview/quick-start>, <https://www.radix-ui.com/primitives/docs/overview/introduction>, <https://react-spectrum.adobe.com/react-aria/>
- W3C, WCAG 2.2; focus, contrast and name/role/value requirements. Accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
