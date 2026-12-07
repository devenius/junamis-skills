---
name: shadcn-ui-validation
description: "Use when verifying installed shadcn/ui components: behavior and state matrices, responsive layouts, accessible composition, forms and errors, visual regression, upgrade diffs, copied-code security review and test strategy. Covers project-native evidence without re-teaching audit or supply-chain method."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shadcn-ui
  category: web-frontend
  kind: capability
---

# shadcn/ui validation

## Purpose and activation

Prove that copied shadcn/ui components still work after a theme, variant, dependency, framework or registry upgrade. The deliverable is a test matrix tied to actual component states, deterministic visual and behavioral evidence, a copied-code review, and an explicit list of what was not exercised.

Activate when:

- a copied component or block was added, customized, upgraded or migrated;
- a Tailwind, primitive-base, icon, preset or shadcn CLI change could alter rendering or behavior;
- a form, dialog, menu, tabs, table or other interactive component needs behavior and accessibility verification;
- visual snapshots changed and someone must decide whether the diff is intentional;
- an upgrade must be validated before merge, release or a production rollout;
- copied registry code needs a security and dependency review before entering the repository.

## When not to use

- Building the component or defining its API: use `frontend-components`.
- Full accessibility audit method, assistive-technology programme or WCAG conformance claim: use `frontend-accessibility`; this skill applies that method to shadcn/ui surfaces.
- General form design, validation policy or submission lifecycle: use `frontend-forms`; this skill verifies the shadcn/ui wiring.
- Supply-chain inventory, SBOM, provenance and vulnerability triage: use `security-supply-chain`.
- Choosing, theming or extending components: use `shadcn-ui-customization`.
- Consuming or publishing a registry: use `shadcn-ui-registry`.
- A one-off visual diff with no component or dependency change: review it with the project's normal visual process.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Install state | CLI version, `components.json`, copied files and `data-slot` attributes, primitive base and variant helper. |
| Change under test | New install, theme edit, dependency bump, preset, Tailwind migration, icon migration or local wrapper. |
| Test stack | Unit/component runner, DOM environment, user-event utilities, accessibility scanner, visual regression tool and browser matrix. |
| Rendering surface | Framework and major, SSR/CSR/RSC boundary, hydration mode, portals and route transitions. |
| Design states | Variants, sizes, themes, density, RTL, zoom and the states the component documents. |
| Forms | Form library, schema library, validation timing, server error shape and submission idempotency. |
| Baseline | Existing snapshots, known visual diffs, accessibility exceptions, browser support and flaky tests. |
| Security context | Registry source and pinned version, dependency diff, env vars, data sinks and server/client boundary. |
| Acceptance | The components, states, themes, viewports, browsers and assistive technologies that must pass. |

Read the diff before writing tests. A test that snapshots the component's implementation detail can pass while its public behavior regresses.

## Workflow

1. **Define the change and baseline.** Record what changed, the item or file versions and the commands used. Run the existing suite first so pre-existing failures are not attributed to the change.
2. **Build a state matrix.** For each affected component, enumerate variants, sizes, themes, disabled/loading/invalid/empty states, controlled and uncontrolled modes, keyboard and pointer paths, and RTL or long-content cases. Test the public interface, not internal class names.
3. **Verify behavior.** Exercise open/close, selection, navigation, focus return, Escape, arrow keys, typeahead, selection persistence and double-submit guards as the component's pattern requires. Use role and accessible name queries.
4. **Verify responsive layout.** Check 320 CSS px reflow, 200% zoom, container-constrained layouts, sticky headers, portal clipping and overflow. Confirm dialogs, popovers, menus and tables remain usable at the narrowest supported width.
5. **Apply the accessibility method.** Check names, roles, states, error associations, focus order, visible focus and announcements; run the project's automated scan, then perform the keyboard and assistive-technology checks a scanner cannot replace. Use `frontend-accessibility` for the audit method.
6. **Verify forms and states.** Confirm labels and descriptions are associated, invalid fields expose `aria-invalid`, errors are announced and preserved, pending state is single-flight, server field errors map back to controls, and failure never clears the draft.
7. **Run visual regression.** Use a deterministic environment: fixed viewport, pinned fonts, disabled animations and stable data. Snapshot each meaningful variant and state in light and dark, then review every diff instead of accepting a threshold.
8. **Validate the upgrade.** Read the changelog and the resolved diff; use `shadcn info`, `view`, `add --dry-run` and `add --diff` where the installed CLI supports them. Apply on a branch, keep local customizations, rerun the matrix and compare against the previous version.
9. **Review copied code and dependencies.** Inspect new or changed source for network calls, dynamic imports, raw HTML sinks, URL handling, secret access and server-only assumptions. Compare the dependency and lockfile diff; delegate the full supply-chain method.
10. **Report.** State the exact components, states, browsers, assistive technologies and commands exercised, the visual diffs reviewed, and anything unverified or blocked.

### Minimum matrix by component type

| Component type | Must exercise |
|---|---|
| Button, link, toggle | Variants, sizes, disabled, loading, focus-visible, keyboard activation, icon-only name |
| Dialog, sheet, alert dialog | Open/close, Escape, focus trap and return, scroll lock, narrow viewport, destructive confirmation |
| Menu, popover, tooltip, hover card | Trigger keys, arrow navigation, Escape, outside click, collision/clipping, touch behavior |
| Tabs, accordion, collapsible | Selection, arrow/Home/End keys where applicable, hidden panel focus, deep link state |
| Select, combobox, command | Typing, filtering, empty state, keyboard selection, form value, screen-reader name |
| Input, textarea, checkbox, radio, switch | Label, description, invalid/error, required, disabled, autofill/paste, value in form submission |
| Table, data table | Header semantics, sort state, empty/loading, overflow, row actions, keyboard access |
| Toast, sonner, alert | Announcement, dismissal, action, no focus theft, duplicate suppression |
| Chart | Theme tokens, legend/table alternative, color-only meaning, reduced motion |

## Correctness, security and performance

**Correctness**

- Snapshot the public rendering and behavior, not a private helper. A copied component's internals can change on upgrade without changing its contract.
- Test both light and dark because token overrides can break one theme while the other passes.
- Portal content is outside the component's DOM subtree; query the document, and verify focus and stacking in the real overlay.
- Hydration differences are defects: unstable IDs, date/locale output, random values and theme reads during render must be resolved.
- A passing type-check does not prove runtime behavior; a passing screenshot does not prove keyboard or screen-reader behavior.

**Security**

- Copied code is first-party code once installed: review it like any change, even though the registry CLI validates the payload schema.
- Reject unexpected network calls, `eval`, dynamic code loading, obfuscated strings, credential reads, `dangerouslySetInnerHTML` with untrusted input and unvalidated `href`/`src` values.
- Confirm `envVars` are development examples, not production secrets, and that new dependencies are expected, spelled correctly and constrained.
- Server components and route handlers included in a block inherit normal authorization and data-minimization rules; hidden UI is not authorization.
- Do not use production credentials, data or traffic in tests. Redact evidence that contains personal data or internal URLs.

**Performance and accessibility**

- Measure only with project tooling and realistic data; do not claim bundle or runtime numbers without a reproducible measurement.
- Watch for duplicated primitive packages, oversized blocks and animations that ignore `prefers-reduced-motion`.
- Automated accessibility scans catch only a subset of issues. Record the scanner, its version and the manual checks performed.
- Keyboard, focus, zoom, reflow, contrast and announcement checks are mandatory for interactive components; a green scan is not a conformance claim.
- Visual tests should fail on unintended geometry and color changes without becoming flaky on font rendering or animation timing.

Version-dependent advice: component markup, `data-slot` names, primitive behavior, CLI flags and test tooling differ across shadcn/ui, primitive and Tailwind versions. Record the installed versions and gate upgrade advice on the resolved changelog and diff.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Only the default state tested | Variant or disabled state breaks in production | Expand the matrix; add one case per public variant and state |
| Light-only verification | Dark mode has invisible text or focus | Re-run every case in both themes; inspect token pairs |
| Snapshot accepted blindly | Visual regression becomes permanent | Review the diff, explain the intended change, update the baseline deliberately |
| Flaky visual test | Random failures block the suite | Pin fonts, viewport, animations and data; mask only unstable regions |
| Portal queried in the wrong tree | Dialog/menu test cannot find content | Query the document or the documented portal root; verify focus separately |
| Focus not returned | Keyboard user is stranded after closing | Restore trigger focus and test Escape and outside close |
| Form error not announced | Screen reader misses the failure | Wire `aria-invalid` and `aria-describedby`; verify the message exists before the update |
| Double submission | Two records or charges | Add a single-flight guard and a server idempotency key; test Enter and double click |
| Upgrade overwrote customization | Local variant or wrapper disappeared | Restore from git, reapply the minimal diff, and move stable changes to tokens or wrappers |
| Unreviewed dependency added | Build or security review fails late | Compare lockfile and imports; remove or pin after review |
| Copied code contains a sink | Potential XSS or data leak | Stop, remove or sanitize, add a negative test, report the finding |
| Test suite already red | Change is blamed for old failures | Capture the baseline first; separate pre-existing failures in the report |

When a browser, assistive technology or environment is unavailable, mark that cell unverified. Do not convert an untested path into a pass.

## Verification and completion criteria

Complete when:

- the change, versions, commands and baseline results are recorded;
- every affected public variant, size, state and theme has behavioral evidence;
- keyboard operation, focus visibility and focus return are verified, with at least one assistive-technology pass where the project requires it;
- narrow width, 200% zoom, long content and RTL or translated text do not clip or trap content;
- form errors, pending states, server failures and duplicate submission are covered;
- visual diffs were reviewed and justified, not bulk-accepted;
- the upgrade diff and dependency/lockfile changes were inspected, with supply-chain checks delegated;
- type-check, lint, build, component tests, accessibility checks and visual tests pass, or pre-existing failures are shown;
- unverified browsers, assistive technologies and environments are listed.

Report exact commands, component states, browser and assistive-technology versions, visual baselines, and the scope that was not tested.

## Related first-party skills

Load only what the task needs.

- `shadcn-ui` (family): install model, CLI, primitive base and family decisions.
- `shadcn-ui-customization`: theme, variant and wrapper changes that trigger validation.
- `shadcn-ui-registry`: registry source, version pinning and install/overwrite review.
- `frontend-accessibility`: audit method, keyboard model, focus policy and assistive-technology evidence.
- `frontend-forms`: validation policy, error summaries and submission lifecycle.
- `frontend-components`: component contract, states and composition patterns.
- `frontend-feedback`: loading, empty, error and announcement patterns outside forms.
- `react` and `nextjs`: SSR/hydration, client boundaries and framework test setup.
- `security-supply-chain` and `security-web-security`: dependency provenance and sink-specific security review.
- `testing` (planned): overall test strategy; this skill supplies the shadcn/ui matrix.

## External recommendations

None. The parent `shadcn-ui` family records the two optional catalog recommendations (`shadcn-official` and `shadcn-community`); this capability adds none. They are optional, disabled by default and never bundled, and they do not replace project-native evidence.

## Sources

- shadcn/ui, *CLI*, accessed 2026-12-07. <https://ui.shadcn.com/docs/cli>
- shadcn/ui, *React Hook Form*, accessed 2026-12-07. <https://ui.shadcn.com/docs/forms/react-hook-form>
- shadcn/ui, *Button*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components/radix/button>
- shadcn/ui, *Registry: Registry Health*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/health>
- shadcn/ui, *components.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- Tailwind Labs, *Dark mode*, accessed 2026-12-07. <https://tailwindcss.com/docs/dark-mode>
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, Recommendation 12 December 2024; accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07. <https://www.w3.org/WAI/ARIA/apg/>
- npm, *shadcn 4.24.1 package metadata*, published package inspected 2026-12-07. <https://registry.npmjs.org/shadcn/latest>

## Reference map

| File | Load when |
|---|---|
| [Accessibility](references/accessibility.md) | Verifying names, keyboard, focus, overlays, announcements or assistive-technology behavior in components |
| [Forms and states](references/forms-and-states.md) | Testing Field/Form wiring, validation, errors, pending, empty and failure states |
| [Upgrade validation](references/upgrade-validation.md) | Planning an upgrade, reading the diff, running visual regression or rolling back |
| [Security and tests](references/security-and-tests.md) | Reviewing copied code and dependencies, or designing the test matrix and CI evidence |
