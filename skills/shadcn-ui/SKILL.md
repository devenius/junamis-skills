---
name: shadcn-ui
description: "Use when adopting, using or maintaining shadcn/ui components: the copy-in ownership model, components.json, CLI add/view/diff/build flow, registry items, Base UI or Radix primitives, Tailwind v4 or v3 wiring, local customization, update safety and accessibility boundaries. Acts as the family entry point and selects the customization, registry or validation child rather than duplicating it."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shadcn-ui
  category: web-frontend
  kind: framework
---

# shadcn/ui

## Purpose and activation

Use shadcn/ui as what it is: source code copied into the repository, not a runtime component package. The deliverable is a working component layer whose origin, primitive base, Tailwind major, local changes and update path are all understood, with accessibility behavior owned by the project rather than assumed from the library.

This is the family entry point. It frames the problem, checks compatibility and selects the narrowest child.

Activate when:

- a project already uses shadcn/ui and a component needs to be added, changed or upgraded;
- the team is deciding whether to adopt shadcn/ui and what ownership it implies;
- `components.json`, the CLI, a registry item or a preset is part of the task;
- copied components disagree about their primitive base, Tailwind major, `cn` helper or style;
- a local customization must survive a future `shadcn add` without silently diverging;
- someone needs to know which shadcn capability owns a request.

## When not to use

| Situation | Use instead |
|---|---|
| Component purpose, props, slots, controlled state or keyboard model | `frontend-components` |
| A dedicated accessibility audit, assistive-technology test or WCAG claim | `frontend-accessibility` |
| Theme tokens, variants, wrappers, dark mode or brand overrides | `shadcn-ui-customization` |
| Building, publishing, authenticating or consuming a registry | `shadcn-ui-registry` |
| Behavioral, visual, upgrade or copied-code test strategy | `shadcn-ui-validation` |
| Tailwind installation, `@theme`, content detection, plugins or v3→v4 migration | `tailwindcss-configuration` |
| A framework rendering, data, routing or server/client boundary issue | The detected `react`, `nextjs` or framework skill |
| A different component library, or a library-neutral contract | `frontend-components` |
| A one-off page style with no shadcn/ui component involvement | Change the call site |

The family does not replace the project's design system, accessibility programme, dependency policy or application architecture.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Install state | `components.json` exists; copied `ui` files are in the repository; the exact CLI invocation or pinned version. |
| Config | `style`, `rsc`, `tsx`, `tailwind.config`, `tailwind.css`, `tailwind.baseColor`, `tailwind.cssVariables`, `tailwind.prefix`, aliases, `iconLibrary`, `registries`. |
| Primitive base | Base UI, Radix or React Aria; the installed package and actual imports; not every style uses the same base. |
| Tailwind | Installed major; CSS entry; `@import "shadcn/tailwind.css"`; `@theme inline`; `@custom-variant dark`; v3 config if present. |
| Composition | `cn` from the `cn` package, a local `twMerge(clsx(...))` helper, CVA or another recipe; `data-slot` attributes. |
| Ownership | Which files are untouched upstream, which are locally edited, and what depends on the edits. |
| Registry/version | Item source, namespace, pinned tag or SHA, installed dependencies, lockfile and last update. |
| Tests | Component tests, visual snapshots, accessibility checks, theme and viewport coverage. |
| Constraints | Immutable choices (`style`, `baseColor`, `cssVariables`), React/framework major, browser matrix, server/client boundary. |
| Acceptance | The exact components, states, themes and update path that prove the change. |

Read-only discovery, run only where files exist:

```bash
npx shadcn@latest info --json 2>/dev/null
rg -n '"style"|"baseColor"|"cssVariables"|"aliases"|"registries"|"iconLibrary"' components.json 2>/dev/null
rg -n 'from "(radix-ui|@base-ui/react|react-aria-components|cn|@/lib/utils)"|data-slot=' src app components 2>/dev/null
rg -n '@import "tailwindcss"|shadcn/tailwind.css|@theme inline|@custom-variant dark' src app styles --glob '*.css' 2>/dev/null
```

If the CLI is unavailable, read `components.json`, the CSS entry and one copied component directly. Do not guess the primitive base or Tailwind major from a screenshot.

## Workflow

1. **Establish compatibility.** Record the CLI version, `components.json`, the primitive base, the Tailwind major and the `cn` helper. A component copied from a different base or major is not a drop-in.
2. **Classify the request.** Decide whether it is family-level setup/use, customization, registry distribution or validation. Select one child; do not load all four because the task mentions shadcn.
3. **Freeze a baseline.** Work on a branch, note local modifications, and capture the component's current behavior and appearance in the affected states and themes.
4. **Choose the smallest ownership layer.** Prefer a call-site variant, then a token or wrapper, then an edit inside the copied component, then a maintained fork. Every edit inside the file is a future merge cost.
5. **Inspect before installing or updating.** Use `view`, `add --dry-run`, `--diff` and `--view` where the installed CLI supports them. Read the target paths, registry dependencies and npm dependencies.
6. **Apply the change without silent overwrite.** Default to no overwrite. If a target exists, diff it and decide whether to merge, wrap or deliberately replace the local change.
7. **Reconnect the layers.** Confirm the component still uses the project's `cn`, token pairs, `data-slot` conventions, focus treatment and primitive base. A copy that imports a second utility or a different primitive is a regression.
8. **Verify behavior and access.** Exercise the component's keyboard path, labels, states and overlays. Primitives supply behavior, not the accessible name or the correct content.
9. **Record provenance and divergence.** Note the registry/item version, CLI version, date and every local edit that a future update must preserve.
10. **Report.** State files, primitive base, Tailwind major, commands, evidence, remaining divergence and anything not checked.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `shadcn-ui-customization` | Theme tokens, variants, wrappers, dark mode or upgrade-safe visual overrides are the concern. | The task is installing a component or reviewing a registry payload. |
| `shadcn-ui-registry` | Discovering, inspecting, publishing or installing registry items, namespaces or private registries. | The component is already installed and only needs a local change. |
| `shadcn-ui-validation` | Behavior, accessibility, visual regression or upgrade validation is the deliverable. | The task is choosing or theming a component. |
| Fallback: this family | The task spans setup, ownership and update policy, or the child is unavailable. | A child exists and matches the dominant concern. |

Load a child only if it exists. When it is unavailable, apply this family's checklist and say which specialist guidance was missing.

### Family-level decisions

| Decision | Safe default | Avoid |
|---|---|---|
| Dependency model | Keep copied source in the repository and own it | Wrapping it back into a private runtime package that hides the copy |
| Primitive base | Use the base the project initialized with | Mixing Base UI, Radix and React Aria components in one tree |
| Tailwind major | Match the CSS entry and installed major | Applying v3 `tailwind.config` advice to a v4 project |
| Composition | One `cn` implementation and one recipe style | A second `cn` or a parallel variant helper |
| Customization | Token, then call-site, then wrapper, then copied-file edit | Rewriting every copied component for a brand change |
| Update | Inspect, diff, merge, verify | `add --overwrite` on a dirty component |
| Accessibility | Verify labels, states and keyboard behavior | Assuming the primitive makes the composition accessible |
| Registry trust | Treat registry items as code and review dependencies | Installing a floating `latest` from an unknown namespace |

## Correctness, accessibility and performance

**Correctness**

- `components.json` describes the project; a copied file can still be from a different style, base or CLI version. Compare the file, not only the config.
- `style`, `tailwind.baseColor` and `tailwind.cssVariables` are initialization choices. Changing them is a re-install or migration decision, not a config edit.
- A Tailwind v4 project uses `@import "tailwindcss"`, `@theme inline`, `@custom-variant dark` and the shadcn CSS entry. A v3 project uses the JavaScript config. Mixing the two produces missing utilities and wrong tokens.
- The current registry imports `cn` from the `cn` package; older projects keep a local `twMerge(clsx(...))` helper. Both work, but one project should not use both conventions.
- `asChild`, `render` props, portals and animation APIs differ by primitive base. Read the installed component before composing.
- Local edits create a permanent merge obligation. Keep them small, documented and, where possible, outside the copied file.

**Accessibility**

- Primitives provide keyboard behavior and focus management, not accessible names, correct headings, error text or sensible reading order.
- Dialog and sheet compositions still need a title and description; menus and selects still need labels; icon-only buttons still need names.
- `asChild` changes the rendered element. Verify the resulting role and keyboard behavior rather than assuming the original primitive's semantics.
- Test focus return, Escape, outside click, scroll lock and portal clipping after any wrapper or style change.
- The family does not replace `frontend-accessibility`; it applies that method to copied components.

**Performance and operations**

- Copying components adds source and dependencies, not a runtime component bundle. Check what each item imports before assuming it is light.
- An item can add npm dependencies, CSS variables, fonts or environment variables. Review all of them, not only the visible component file.
- Keep the `cn` and recipe helpers small; avoid importing a second merge library into every copied file.
- Treat updates as releases: branch, diff, test and roll back. There is no package version that rolls the components back for you.

**Security**

- Copied code becomes your code. Review network calls, dynamic imports, raw HTML sinks, URL handling, secret access and server-only assumptions.
- A registry item is remote code plus dependency metadata. Inspect the resolved payload, dependency versions and env-var instructions before installing.
- Do not commit real secrets or production URLs from registry examples. Use development placeholders and the project's secret manager.
- Do not let an update script run unreviewed on a shared branch.

Version-dependent advice: the primitive default, CLI flags, registry schema, `cn` package and Tailwind wiring changed across 2025–2026. Discover the installed state; do not apply a remembered command or import path.

## Failure modes and recovery

| Failure | Likely cause | Recovery |
|---|---|---|
| Component imports a missing primitive | Item built for Base UI, Radix or React Aria while the project uses another base | Reinstall the matching style/base or adapt the component deliberately. |
| Styles are missing after install | Tailwind entry wrong, `shadcn/tailwind.css` not imported, or v3 config assumed in v4 | Fix the CSS entry and token imports; rebuild and inspect output. |
| `cn` is undefined or duplicated | Local helper replaced by the `cn` package, or both coexist | Choose one convention; update imports and the helper re-export. |
| `add` overwrote local changes | `--overwrite` used without a diff | Restore from git, reapply the intended change, and switch to wrap/diff workflow. |
| A new component looks different from its siblings | Different style/preset or a diverged copied file | Compare against upstream and the project convention; align tokens and primitives. |
| `style` or `baseColor` cannot be changed | Initialization choice is immutable | Re-initialize or migrate deliberately with a visual baseline. |
| Dark mode flashes or is wrong | Toggle applied after paint, wrong dark variant, or token missing | Fix the theme boot and `@custom-variant dark`; verify both themes. |
| Dialog opens without a name | Primitive supplies behavior but the composition omitted the title | Add a visible or `sr-only` title and description; test the accessibility tree. |
| Wrapper breaks keyboard behavior | `asChild`/`render` misuse or a new element without the primitive's handlers | Forward the primitive's props and refs; test the keyboard path. |
| Update changes behavior silently | Upstream registry item changed, or a dependency major moved | Use `view`/`diff`/`--dry-run`, read the changelog and run the validation matrix. |
| Registry code reaches the network or reads secrets | Untrusted item or an example wired to production | Stop, remove the sink, review the payload and dependency diff. |

If the primitive base, Tailwind major, `cn` helper or registry source cannot be established, report `blocked` and keep the recommendation conditional.

## Verification and completion criteria

- The installed CLI, `components.json`, primitive base and Tailwind major are recorded.
- Every changed component is still recognizably sourced from the registry, with local divergence listed.
- The component works in the project's actual theme, at the supported viewports and in both light and dark modes.
- Keyboard operation, focus return, labels, roles, states and overlay behavior are exercised; automated checks do not replace this.
- Type-check, lint, build and the component's tests pass, or pre-existing failures are separated.
- A dry-run or diff was reviewed before any overwrite; no unrelated files or dependencies changed.
- The registry item, version/tag and date are recorded for a future update or rollback.
- The report states what was verified, what was assumed and what remains blocked.

## Related first-party skills

Load only what the task needs; none is mandatory.

- Children: `shadcn-ui-customization`, `shadcn-ui-registry`, `shadcn-ui-validation`. Select by the table above.
- `frontend-components`: component contracts, slots, controlled state and composition.
- `frontend-accessibility`: keyboard, focus, contrast and assistive-technology method.
- `react` and `nextjs-frontend`: framework rendering, server/client boundaries and styling integration.
- `tailwindcss`: family entry point for Tailwind architecture.
- `tailwindcss-configuration`: tokens, content detection, dark mode and v3→v4 migration.
- `tailwindcss-components`: variants, `cn`/tailwind-merge and component-level Tailwind patterns.
- `security-supply-chain`: dependency, provenance and vulnerability review beyond the registry payload.

## External recommendations

- `shadcn-official` — upstream `shadcn-ui/ui`, selector `shadcn`, MIT. Conditional: optional upstream component guidance when the project already uses shadcn/ui or explicitly chooses it. The installed CLI, registry item and primitive base remain authoritative; do not copy a remembered API from the skill. Disabled by default and never bundled. First-party fallback: this family and its children.
- `shadcn-community` — `mattbx/shadcn-skills`, selectors `shadcn-component-discovery` and `shadcn-component-review`, MIT. Conditional: optional advisory help for discovering or reviewing components. It is not a source of truth for the project's registry payload, primitive base or version. Disabled by default and never bundled. First-party fallback: this family's discovery workflow plus `shadcn-ui-registry` and `shadcn-ui-validation`.

## Sources

- shadcn/ui documentation: CLI (`init`, `add`, `view`, `search`, `build`, `apply`, `info`, `migrate`), `components.json`, theming, manual installation and changelog. Accessed 2026-12-07. <https://ui.shadcn.com/docs>
- shadcn/ui registry documentation: `registry.json`, `registry-item.json`, namespaces and authentication. Accessed 2026-12-07. <https://ui.shadcn.com/docs/registry>
- Version anchor recorded at authoring: shadcn CLI 4.24.1. The current documentation also describes the 4.x `cn` package, Base UI default and unified `radix-ui` package; verify the installed versions. Checked 2026-12-07.
- Base UI documentation, quick start and component behavior. Accessed 2026-12-07. <https://base-ui.com/react/overview/quick-start>
- Radix UI Primitives documentation, accessibility and composition. Accessed 2026-12-07. <https://www.radix-ui.com/primitives/docs/overview/introduction>
- React Aria documentation, accessible component behavior. Accessed 2026-12-07. <https://react-spectrum.adobe.com/react-aria/>
- Tailwind CSS documentation, v4.3: Theme variables, Dark mode, Functions and directives. Accessed 2026-12-07. <https://tailwindcss.com/docs>

## Reference map

| File | Load when |
|---|---|
| [Copy-in model](references/copy-in-model.md) | Deciding what ownership means, where to customize, how to wrap or fork, and how to record divergence |
| [CLI and components.json](references/cli-and-components-json.md) | Initializing, adding, viewing, diffing, building or migrating, and reading every config field |
| [Primitive and Tailwind](references/primitive-and-tailwind.md) | Choosing Base UI, Radix or React Aria and wiring Tailwind v4/v3 tokens, variants and dark mode |
| [Failure modes](references/failure-modes.md) | A component lacks styles, imports the wrong primitive, resists updates or loses accessibility |
| [Sources](references/sources.md) | Checking the exact CLI, registry, primitive or Tailwind source and its version boundary |
