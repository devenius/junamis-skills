---
name: ui-ux-design-design-system
description: "Use when defining, extending or auditing a design system: design tokens and their naming, primitive-versus-component layers, component variants, documentation, versioning, adoption governance, and drift between design sources and shipped code. Covers token format and semantic layering, not component implementation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ui-ux-design
  category: web-frontend
  kind: capability
---

# UI/UX design system

## Purpose and activation

Turn repeated visual and interaction decisions into a shared, versioned vocabulary so that designers and engineers make the same choice for the same reason. The deliverable is a small set of named decisions (tokens), a layered structure (primitives, then components), documentation that explains intent, and a governance path for change.

Activate when:

- a product has inconsistent colors, spacing, type or states and needs a token layer;
- a team is starting a design system or adding a new component family;
- design files and code disagree and someone must decide which is authoritative;
- tokens, themes or component variants need naming, versioning or deprecation;
- an existing library must be adopted, extended or audited for drift.

## When not to use

- Implementing a specific component's markup, states or API: use `frontend-components`.
- A conformance audit against WCAG: use `frontend-accessibility`; this skill designs the tokens, that skill tests the rendered result.
- Broad product discovery, personas or information architecture: use `ui-ux-design-discovery`.
- Layout adaptation across viewports: use `ui-ux-design-responsive-design`.
- Type, color and spacing aesthetics as a standalone question: use `ui-ux-design-visual-design`.
- Overall usability review of a finished surface: use `ui-ux-design-design-review`.

## Project discovery

Establish these before proposing tokens or structure.

| Area | Evidence to collect |
|---|---|
| Existing system | Token files, component library, theme files, package versions, who maintains them. |
| Source of truth | Which artifact is authoritative: design file, token JSON, code constants, or a documentation site. |
| Token format | DTCG-style JSON, Sass/SCSS maps, CSS custom properties, Style Dictionary or another pipeline. |
| Consumers | Web, native, email, embedded; each platform's constraints differ. |
| Theming | Light/dark, brand variants, high-contrast, density modes already required. |
| Naming | Existing prefixes, layers (global/alias/component) and deprecated names still in use. |
| Governance | Reviewers, release cadence, versioning scheme, adoption policy, deprecation process. |
| Drift | Known mismatches between design source and shipped code, and how they are tracked. |
| Acceptance | What "done" means: token count, migration coverage, documentation, zero visual regressions. |

Do not assume a token format from memory. Read the manifest and the token files, and confirm the current spec version before generating output.

## Workflow

1. **Inventory before inventing.** Collect every color, spacing, radius, shadow, type and motion value in use, with where each appears. Duplicates with near-identical values are the first finding.
2. **Fix the layers.** Separate three layers and keep them distinct:
   - *Primitive* (option) tokens: raw palette and scales, e.g. `blue-600`, `space-4`.
   - *Semantic* (decision) tokens: purpose, e.g. `color-text-primary`, `surface-raised`.
   - *Component* tokens: a component's own contract, e.g. `button-primary-background`.
   Components consume semantic tokens; semantic tokens alias primitives. A component that points straight at a primitive hard-codes the decision again.
3. **Name for meaning, not appearance.** `color-danger` survives a rebrand; `color-red` does not. Keep names stable and case-consistent, and never encode the raw value in the name.
4. **Model the token.** Use a typed token with a value and, where the format allows, a description, type and deprecation flag. Prefer references (aliases) over duplicated literals so a change propagates once.
5. **Define primitives versus components.** A primitive is a single-purpose building block (button, input, icon). A component composes primitives and owns behavior. Document the boundary so teams do not fork a primitive to get one variant.
6. **Design variants as a matrix.** Enumerate intent (primary/secondary/ghost), state (default/hover/focus/active/disabled/loading), size and tone. Use a consistent axis order and reject variants that differ only by color without a semantic reason.
7. **Document each decision.** For every token group and component: intent, when to use, when not to, do/don't example, accessibility notes, and owner. Documentation that only shows swatches is a palette, not a system.
8. **Version deliberately.** Treat tokens as a public API. Semantic-version major for renames or removals, minor for additions, patch for value corrections. Record a changelog and a migration note for every breaking change.
9. **Govern adoption.** Define who can add, change or remove tokens; require a deprecation window; publish an allowlist of approved components; measure adoption by counting consumers of old names.
10. **Watch drift.** Compare the design source, the token file and the rendered code on a schedule. Drift is expected; unmeasured drift is the failure.

### Token layering example

```
primitive:  blue-600 -> #2f6feb
semantic:   color-action -> {blue-600}
component:  button-primary-bg -> {color-action}
```

A theme override touches the semantic layer, not the component. A rebrand touches the primitive layer, not the semantic names.

## Correctness, security and operations

**Correctness**

- One decision, one token. Two semantic tokens with the same value and different names invite divergence later.
- Keep the alias graph acyclic; validate references at build time.
- Every component token must resolve to a semantic token, never to a raw literal, unless documented as an exception.
- Contrast is a property of the *pairing* of foreground and background tokens, not of a color alone. Record intended pairs and test them.

**Security and privacy**

- Theme and token bundles are executable input to build pipelines. Treat third-party token packages and plugins as untrusted code, pin versions and review scripts.
- Do not embed secrets, environment URLs or tenant identifiers in token metadata.
- Documentation screenshots can leak unreleased features or personal data; review before publishing.

**Performance and operations**

- Thousands of unused custom properties still ship bytes and can defeat minification. Generate only consumed tokens per target.
- A token rename is a breaking change across every consumer. Stage it with an alias period and a codemod, not a single commit.
- Keep the build reproducible: pinned toolchain, committed lockfile, generated output marked as generated.

Version-dependent advice: the DTCG format is a Final Community Group Report, not a W3C Recommendation, and tool support for `$type`, aliases and composite tokens varies. Verify what the installed toolchain actually parses before relying on a feature.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Palette exposed as the system | Add a semantic layer and migrate components to it. |
| Two tokens, one value, different names | Pick one canonical name, alias the other, then deprecate. |
| Component points at a primitive | Repoint to a semantic token; keep the visual result identical. |
| Token renamed without a window | Restore the old name as a deprecated alias and publish a migration note. |
| Variant explosion | Collapse axes that do not change meaning; document why each remaining variant exists. |
| Docs drift from code | Generate documentation from the token source, or add a check that fails on mismatch. |
| Design and code disagree | Name the authoritative source explicitly and reconcile with a diff, not by opinion. |
| Unvalidated third-party theme | Pin, review and sandbox before it enters the pipeline. |

If the token format, toolchain version or source of truth cannot be established, stop and report the blocker rather than inventing a structure.

## Verification and completion criteria

Complete when:

- every in-scope value maps to a named token, and the alias graph validates without cycles or dangling references;
- primitives, semantic tokens and component tokens are separated and the boundary is documented;
- component variants are enumerated with intent, state, size and tone, with no color-only duplicates;
- each token group has intent, usage, do/don't and an owner;
- a versioning and deprecation policy exists, with a changelog entry for the change;
- adoption is measurable (list of consumers of deprecated names);
- drift between design source, token file and rendered code is measured and reported.

Verification methods: run the project's token build and lint, diff generated output against the committed artifacts, render the affected surfaces in every theme and compare visually, and check contrast for each documented foreground/background pair. Report what was checked and what was not.

## Related first-party skills

Load only what the task needs.

- `ui-ux-design`: family entry point for broad design work.
- `ui-ux-design-visual-design`: type, color, spacing and hierarchy decisions that feed the tokens.
- `ui-ux-design-responsive-design`: how tokens behave across breakpoints and containers.
- `ui-ux-design-design-review`: reviewing a surface against the system.
- `frontend`: interface fundamentals and capability selection.
- `frontend-accessibility`: contrast, focus and target-size conformance of the rendered tokens.
- `frontend-components`: implementing the components that consume these tokens.

## External recommendations

- `anthropic-ui` — upstream `anthropics/skills`, selectors `frontend-design` and `theme-factory`. Conditional: optional design and theming heuristics when the client already provides it; it does not replace the token layering or governance process here. Disabled by default and never bundled. First-party fallback: this skill and `references/governance-and-drift.md`.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024. https://www.w3.org/TR/WCAG22/ (opened 2026-12-08).
- W3C WAI, *Understanding SC 1.4.3 Contrast (Minimum)*, updated 16 November 2026. https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html (opened 2026-12-08).
- Design Tokens Community Group, *Design Tokens Format Module 2025.10*, Final Community Group Report 28 October 2025. https://www.w3.org/community/reports/design-tokens/CG-FINAL-format-20251028/ (opened 2026-12-08).
- Design Tokens Community Group, specification overview. https://www.designtokens.org/ (opened 2026-12-08).
- MDN, *Using CSS custom properties (variables)*, last modified 2026-08-27. https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties (opened 2026-12-08).

## Reference map

| File | Load when |
|---|---|
| [Tokens](references/tokens.md) | Designing the token layers, naming scheme, types, aliases or theming model |
| [Components and naming](references/components-and-naming.md) | Defining primitives versus components, variants, or a naming convention |
| [Governance and drift](references/governance-and-drift.md) | Setting review, versioning, deprecation, adoption or drift-detection policy |
| [Failure modes](references/failure-modes.md) | Diagnosing an inconsistent or unmaintainable design system |
| [Sources](references/sources.md) | Checking the exact spec version, criterion or source date |
