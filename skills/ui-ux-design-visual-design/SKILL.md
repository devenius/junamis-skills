---
name: ui-ux-design-visual-design
description: "Use when shaping a visual language: typography and type scales, color and contrast, spacing and rhythm, visual hierarchy, iconography, elevation and depth, and translating a brand into a usable system. Covers design decisions and their accessibility constraints, not component code."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ui-ux-design
  category: web-frontend
  kind: capability
---

# UI/UX visual design

## Purpose and activation

Define a coherent visual language that communicates hierarchy, guides attention and stays legible for real users, then express it as reusable decisions rather than one-off styling. The deliverable is a documented set of type, color, spacing, icon and elevation choices, each with an intent, a constraint and an accessibility check.

Activate when:

- a surface looks flat, cluttered or hard to scan and needs a hierarchy;
- a brand must be translated into product UI without breaking legibility;
- type, color, spacing or icon decisions are inconsistent or ad hoc;
- a design needs a contrast and visual-accessibility review before implementation;
- icons, elevation or density need a consistent rule.

## When not to use

- Verifying WCAG conformance in rendered code: use `frontend-accessibility`; this skill chooses, that skill tests.
- Token file structure and governance: use `ui-ux-design-design-system`.
- Breakpoints and adaptation: use `ui-ux-design-responsive-design`.
- Interaction, motion and state transitions: use `ui-ux-design-interaction`.
- Component implementation: use `frontend-components`.
- Broad product discovery: use `ui-ux-design-discovery`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Brand | Logo, palette, typefaces, voice, any mandated guidelines and their legal limits. |
| Existing UI | Current colors, type, spacing, icons, elevation, screenshots of real screens. |
| Target standard | WCAG version and level; contrast and target-size expectations. |
| Platform | Web, native, email; each has different font and color capabilities. |
| Content | Text lengths, languages, RTL, numeric and tabular data. |
| Themes | Light, dark, high-contrast, brand variants. |
| Assets | Icon set, illustrations, fonts and their licenses. |
| Acceptance | What "visually done" means: review by whom, against what. |

Do not invent a brand palette or a type scale from memory. Read the actual brand assets and current UI first.

## Workflow

1. **Establish intent.** What should the user notice first, second and third on a representative screen? Hierarchy is a ranking of importance, not a stack of font sizes.
2. **Set the type system.** Choose a small scale (for example a body size plus a handful of steps), define line height, measure (line length), weight and letter-spacing rules. Pair at most two families unless there is a reason. Use relative units so user font settings work.
3. **Set the color system.** Define roles, not just swatches: surface, text, border, action, danger, success, warning, focus. Provide each theme's values. Check contrast for every foreground/background pairing you intend to use.
4. **Set the spacing system.** Use a consistent base unit and a small geometric or linear scale. Spacing encodes grouping: related items closer, unrelated items farther. Rhythm across sections matters as much as within a component.
5. **Build hierarchy.** Use size, weight, color, position and whitespace together. One emphasis mechanism is usually enough; three competing ones flatten the page. Keep the reading order and the visual order aligned.
6. **Choose iconography.** One family, one stroke weight, one optical size, aligned to a grid. Icons need accessible names when meaningful and must not carry meaning by shape alone without a text alternative.
7. **Define elevation.** Use shadow, border and background together to express layering. A small number of levels (for example base, raised, overlay) is enough. Elevation should match interaction reality (a modal really is on top), not decorate.
8. **Translate the brand.** Map brand color to roles, test whether it survives as text, button, focus ring and chart series, and derive tints and shades that keep hue identity while meeting contrast. Where the brand color fails as text, keep it for large fills and use a darker accessible variant for text.
9. **Document and review.** For each decision: intent, usage, do/don't, accessibility note and values. Review against real content, in every theme, at every relevant size.

### Brand-to-system translation

| Brand asset | Product use | Constraint |
|---|---|---|
| Primary brand color | Fills, accents, large surfaces | Must not carry body text unless it passes contrast |
| Secondary color | Charts, illustration, secondary emphasis | Check color-blind separation |
| Logo | Fixed asset, not a font substitute | Keep clear space; do not recolor beyond guidelines |
| Typeface | Headings only if licensed and legible at UI sizes | Provide a system fallback and check metrics |
| Voice | Microcopy tone | Follow the product's content guidelines |

Derive tints and shades that preserve hue identity, then assign them to roles. Where a brand color fails as text, keep it for fills and use a darker, contrast-passing variant for text.

### Contrast thresholds (WCAG 2.2, AA)

| Content | Minimum |
|---|---|
| Normal text | 4.5:1 |
| Large text (about 18pt, or 14pt bold) | 3:1 |
| UI components and graphical objects | 3:1 |
| Focus indicator | 3:1 against adjacent colors |

Do not round a computed ratio up to pass. 4.499:1 does not meet 4.5:1.

## Correctness, security and operations

**Correctness**

- Contrast is a property of a *pair*, including hover, focus, disabled and error states, and text over images or gradients.
- Color must never be the only carrier of meaning; add text, icon, pattern or weight.
- Disabled states are exempt from contrast in some interpretations but are still a usability problem if unreadable; prefer explaining why an action is unavailable.
- Test with the actual font at the actual size; thin or unusual fonts can read fainter than their nominal color.
- Keep line length and line height readable for the content, including long form and dense tables.

**Security and privacy**

- Fonts, icon packs and theme packages are third-party assets: check the license, pin versions and review what they load.
- Do not embed sensitive data in design files, screenshots or alt text.
- Color-only status (red/green) is both an accessibility and a safety risk in destructive or financial flows; always add text.

**Performance and operations**

- Each font family, weight and icon adds bytes. Subset fonts, prefer a small icon set, and avoid loading a full family for one weight.
- Large unoptimized images and shadows can cost more than they add; measure.
- Dark mode and high-contrast mode are not optional afterthoughts; test them.

Version-dependent advice: WCAG levels and additions, CSS color spaces (`oklch`, `color-mix()`), `prefers-color-scheme`, `prefers-contrast` and variable fonts have version-dependent support. Check the project's matrix.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Gray-on-gray text | Increase contrast; test the pair, not the color alone. |
| Everything emphasized | Rank importance and remove competing emphasis. |
| Brand color used for body text | Keep brand for fills; use an accessible variant for text. |
| Icon-only meaning | Add a visible label or accessible name and text alternative. |
| Inconsistent spacing | Adopt a scale and group by proximity. |
| Too many shadows | Reduce to a few semantic levels. |
| Color-only error state | Add text and an icon; keep the color as reinforcement. |
| One theme tested | Check every theme and state. |

If the brand guidelines, target standard or actual assets are unavailable, stop and report the blocker rather than inventing them.

## Verification and completion criteria

Complete when:

- type, color, spacing, icon and elevation decisions are documented with intent and values;
- every intended text and non-text pairing meets the target contrast in every theme and state;
- no meaning relies on color alone;
- hierarchy is demonstrated on a real screen with real content;
- icons have a consistent family and accessible names;
- brand translation is recorded, including where the brand color was not usable as-is;
- the review evidence and untested combinations are stated.

Verification methods: sample foreground/background pairs with a contrast checker, inspect rendered screens with a color-picker and at 200% zoom, check every theme and state, and review with the longest real content. Report the pairs and states checked.

## Related first-party skills

Load only what the task needs.

- `ui-ux-design`: family entry point for broad design work.
- `ui-ux-design-design-system`: turning these decisions into tokens and governance.
- `ui-ux-design-responsive-design`: how type, spacing and color behave across sizes.
- `ui-ux-design-interaction`: motion and state transitions that pair with the visual language.
- `ui-ux-design-design-review`: reviewing the finished surface.
- `frontend`: applying the visual system in code.
- `frontend-accessibility`: conformance testing of contrast, focus and color independence.

## External recommendations

None. Use official documentation and first-party guidance.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024. https://www.w3.org/TR/WCAG22/ (opened 2026-12-08).
- W3C WAI, *Understanding SC 1.4.3 Contrast (Minimum)*, updated 16 November 2026. https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html (opened 2026-12-08).
- MDN, *`clamp()` CSS function*, last modified 2026-11-12. https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/clamp (opened 2026-12-08).
- MDN, *Using CSS custom properties (variables)*, last modified 2026-08-27. https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties (opened 2026-12-08).

## Reference map

| File | Load when |
|---|---|
| [Typography and hierarchy](references/typography-and-hierarchy.md) | Building a type scale, setting measure and rhythm, or fixing a flat hierarchy |
| [Color and contrast](references/color-and-contrast.md) | Defining color roles, checking contrast, or translating a brand palette |
| [Spacing, icons and elevation](references/spacing-icons-elevation.md) | Setting spacing rhythm, choosing an icon family, or defining depth |
| [Failure modes](references/failure-modes.md) | Diagnosing a visual language that is inconsistent or inaccessible |
| [Sources](references/sources.md) | Checking the exact criterion, CSS behavior or source date |
