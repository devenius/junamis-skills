---
name: html-css-css
description: "Design and debug the CSS cascade: layers, specificity, custom properties, logical properties, color and theme tokens. Use when a style does not apply, a small change breaks unrelated pages, tokens or dark mode drift, writing modes need support, or a stylesheet needs a maintainable architecture. Not for page semantics and forms, Grid/Flexbox layout mechanics, or animation and reduced motion."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: html-css
  category: web-frontend
  kind: capability
---

# CSS cascade and architecture

## Purpose and activation

Make styles predictable: a rule should apply because the architecture says it should, not because someone added another selector or `!important`. This capability owns cascade order, layers, specificity, inheritance, custom properties, logical properties, color tokens and the CSS architecture that keeps them stable.

Activate when:

- A declaration is overridden, a style seems ignored, or the DevTools Styles pane shows a crossed-out rule.
- A change requires escalating specificity or `!important`.
- Tokens, themes, dark mode or contrast need a coherent contract.
- The interface must support RTL, vertical writing modes or logical spacing.
- A stylesheet needs layers, scoping or a cleanup without changing the visual result.

## When not to use

| Situation | Use instead |
|---|---|
| Document structure, labels, forms, native controls | `html-css-html` |
| Grid, Flexbox, container queries, overflow or responsive type | `html-css-layouts` |
| Transitions, keyframes, reduced motion or animation performance | `html-css-motion` |
| Component props, variants, state and framework styling conventions | `frontend-components` and the framework skill |
| A broad visual redesign or design-system decision | `ui-ux-design` (planned) |
| Build configuration, PostCSS plugins or bundler CSS splitting | The detected bundler/build skill |
| A measured performance regression from CSS size or selectors | `frontend-performance` (planned) |

## Project discovery

| Area | Evidence to collect |
|---|---|
| CSS sources | Plain CSS, Sass, PostCSS, Tailwind, CSS modules, CSS-in-JS, component library. Which layer owns global styles? |
| Cascade architecture | Import order, `@layer` declarations, reset/normalize, third-party styles, specificity conventions. |
| Tokens | Where primitives and semantic tokens live, naming convention, fallback policy, theme switching mechanism. |
| Browser matrix | Oldest supported browser and whether layers, nesting, `:has()`, `oklch()` and `@property` are available. |
| Writing modes | Languages, `dir` usage, RTL support, vertical writing, logical property adoption. |
| Color | Brand palette, contrast requirements, dark mode, forced-colors/high-contrast support, print styles. |
| Tooling | Stylelint or equivalent, visual regression, computed-style tests, CSS coverage tooling. |
| Acceptance | The computed result, affected surfaces, states and viewports that prove the change. |

Read-only discovery:

```bash
rg -n '@layer|@import|@property|:root|--[a-z]' src --glob '*.{css,scss,pcss}'
rg -n '!important|:where\(|:is\(|:has\(|margin-left|padding-right|left:|right:' src --glob '*.{css,scss,pcss}'
node -p "JSON.stringify(require('./package.json').browserslist ?? null)"
```

Do not assume that a token is unused because one grep found no reference; check the built output and runtime theme code.

## Workflow

1. **Inventory the cascade.** List stylesheet entry points in load order, every `@layer` statement and every unlayered global rule. Record which file owns resets, tokens, base elements, layout and components.
2. **Reproduce with computed evidence.** Use DevTools to confirm the winning declaration, its source, specificity, layer and inherited value. A screenshot alone does not show why a rule lost.
3. **Classify the cause.** Selector mismatch, layer order, specificity, source order, inheritance, invalid value, custom-property failure, media/support condition, shadow DOM or animation/transition override.
4. **Choose the lowest-risk fix.** Prefer, in order: correct the selector, move the rule to the right layer, lower specificity with `:where()`, fix the token, scope the component, and only then use a narrowly documented override.
5. **Declare layer order once.** Put resets, tokens, base, layout, components and utilities in a single ordered statement. Import vendor CSS into a named layer.
6. **Design the token contract.** Separate primitives from semantic tokens. Give every token a fallback where a missing definition would make content invisible. Register custom properties only when type checking, inheritance control or animation requires it.
7. **Use logical properties for flow-relative spacing and sizing.** Replace physical `left`/`right`/`margin-*` in components unless the design is genuinely physical.
8. **Verify computed styles and contrast.** Check the changed states in the browser matrix, including dark mode, forced colors, RTL and zoom.

### Layer skeleton

```css
@layer reset, tokens, base, layout, components, utilities;

@import url("./vendor.css") layer(vendor);

@layer base {
  :where(html) { box-sizing: border-box; }
  :where(*, *::before, *::after) { box-sizing: inherit; }
}

@layer components {
  .card { padding-block: var(--space-3); padding-inline: var(--space-4); }
}
```

- Normal declarations in later layers win over earlier layers.
- **Unlayered normal declarations win over all layered declarations.** Put legacy global CSS in a named layer, or it will keep winning by surprise.
- For `!important`, layer order is reversed: earlier layers beat later ones, and unlayered important styles are the weakest author-important declarations. Avoid relying on this; it is a debugging trap.
- `@import` must precede ordinary rules except `@charset` and the `@layer` statement.
- Nested layers are allowed; name them so their position is obvious.

### Specificity rules

| Construct | Specificity effect |
|---|---|
| `:where(...)` | Zero, including its arguments |
| `:is(...)`, `:not(...)`, `:has(...)` | The maximum specificity of the argument list |
| `&` in nesting | The specificity of the parent selector |
| `:root` | One pseudo-class |
| Inline `style` | Above author selectors, below important declarations |
| `!important` | Reverses layer order; a last resort |

```css
:where(.prose) :where(h2) { margin-block-start: 2rem; } /* zero + zero */
.button:is(.primary, .danger) { color: white; }          /* .button + one class */
```

Do not use `:is()` merely to add weight. A flat class selector in the correct layer is easier to maintain.

### Custom property contract

```css
:root {
  color-scheme: light dark;

  /* primitives */
  --blue-600: oklch(52% 0.17 255);
  --gray-50: oklch(98% 0.005 250);

  /* semantic */
  --color-surface: light-dark(var(--gray-50), oklch(20% 0.01 250));
  --color-text: light-dark(oklch(22% 0.02 250), oklch(96% 0.005 250));
  --space-3: 0.75rem;
}
```

- `var(--token, fallback)` uses the fallback only when the property is missing or invalid at computed-value time. It does not make an invalid token valid.
- A cycle (`--a: var(--b); --b: var(--a)`) makes both properties invalid at computed-value time.
- Custom properties inherit by default. Use `@property` with `inherits: false` when a value must not leak into children.

```css
@property --progress {
  syntax: "<number>";
  inherits: false;
  initial-value: 0;
}
```

`@property` requires `syntax` and `inherits`; `initial-value` is required unless the syntax is `"*"`. Check support before relying on it for critical rendering.

### Logical properties

`inline` is the text-flow axis; `block` is perpendicular. In `dir="rtl"` or vertical writing, the physical sides swap.

| Physical | Logical |
|---|---|
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` |
| `padding-top` / `padding-bottom` | `padding-block-start` / `padding-block-end` |
| `left` / `right` | `inset-inline-start` / `inset-inline-end` |
| `width` / `height` | `inline-size` / `block-size` |
| `border-left` | `border-inline-start` |
| `text-align: left` | `text-align: start` |

Use the shorthand (`margin-inline`, `padding-block`, `inset-inline`) when both sides match. Keep physical properties for genuinely physical effects such as shadows or a fixed optical alignment, and say why.

### Decision points

- **Layer versus specificity.** Prefer moving a rule to the correct layer over adding weight. Layers change order without changing the selector's meaning.
- **Semantic versus primitive tokens.** Components consume semantic tokens (`--color-text-muted`), not raw palette values. Themes override semantic tokens.
- **Inheritance versus explicit values.** Let typography and color inherit where that is the design; reset at component boundaries only when necessary.
- **Registered versus unregistered properties.** Register for animation, type validation or non-inheritance; otherwise keep the simpler unregistered property.
- **Global versus local theme.** Use `:root`/`[data-theme]` for application themes and a scoped custom-property block for an embedded widget.

## Correctness, security and performance

- **Correctness:** confirm the computed value, not the declared value. Check inherited values, `@supports` conditions, media queries and state selectors.
- **Maintainability:** keep specificity low, one layer order, semantic token names, and overrides documented. Delete dead rules only when ownership is clear.
- **Accessibility:** text contrast 4.5:1 (3:1 large), non-text UI 3:1; never convey state by color alone; ensure focus indicators survive forced-colors; test 200% text and 400% zoom.
- **Writing modes:** logical properties do not fix every layout. Verify icons, transforms, shadows and fixed-position elements in RTL and vertical modes.
- **Security:** CSS can make requests through `url()` and can expose attribute-dependent state through selectors. Never inject untrusted CSS or interpolate untrusted values into style attributes. Do not put secrets, tokens or personal data in custom properties or class names.
- **Performance:** large unused stylesheets, long `@import` chains and excessive `@font-face` families cost more than selector complexity. Measure with the project's tooling before optimizing selectors.
- **Version-dependent:** `@layer`, nesting, `:has()`, `@property`, `light-dark()` and `oklch()` vary by browser. Gate with `@supports` or provide a fallback; record the matrix.

## Failure modes and recovery

| Failure | Likely cause | Recovery |
|---|---|---|
| Rule is crossed out | Higher specificity, later layer, inline style or `!important` | Inspect the winning declaration; fix layer/specificity rather than escalating |
| Layered rule loses to old CSS | Unlayered normal declarations outrank every layer | Move legacy CSS into a layer or raise the intended layer |
| `!important` makes things worse | Important declarations reverse layer order | Remove the important; restructure the layer or specificity |
| Text or icon disappears | Token undefined; invalid `var()` fallback; transparent-on-transparent | Provide a fallback, check computed value, verify contrast |
| Custom property does not animate | Unregistered property is not interpolable | Register with `@property` and a compatible `syntax` |
| Theme switch does nothing | Token is hardcoded in a component; `color-scheme` missing | Consume semantic tokens; set `color-scheme`; retest both themes |
| RTL layout has wrong spacing | Physical properties or directional icons | Replace with logical properties; mirror directional assets |
| Style leaks into a widget | Global element selector or inherited custom property | Scope the selector; set `inherits: false`; isolate the widget |
| CSS injection | Untrusted value concatenated into a stylesheet or `style` | Remove dynamic CSS; use classes/data attributes and sanitize |
| Unverified contrast claim | Eyeballed color, no measurement | Measure the rendered pair; state tool and result |

## Verification and completion criteria

- Inspect the winning declaration and computed value in DevTools for each changed state.
- Run the project's lint/format checks; do not add a second style tool without agreement.
- Run visual regression or computed-style assertions for the affected surfaces.
- Check light/dark, forced-colors, RTL, 200% text and 400% zoom where supported.
- Verify contrast with a real measurement of rendered foreground and background.
- Check that no unintended global selector or unlayered rule was introduced.

Complete when the intended rule wins for the right reason, computed values match the design, themes and writing modes behave, contrast is measured, and the report names the browser and checks used.

## Related first-party skills

- `html-css` — family context and page-level quality gate.
- `html-css-html` — semantics and forms when the markup must change first.
- `html-css-layouts` — Grid, Flexbox, container queries and responsive typography.
- `html-css-motion` — transitions and animation that depend on these properties.
- `frontend-components` — component variants and styling contracts.
- `ui-ux-design` (planned) — token and visual-language decisions.
- `frontend-performance` (planned) — measured CSS and rendering cost.
- `security-web-security` (planned) — CSP and injection defense.
- `software-engineering` — scoped change and verification discipline.

## External recommendations

None. The first-party guidance plus the CSS specifications and MDN is sufficient. No external skill is required or bundled.

## Sources

- W3C CSS Cascading and Inheritance Level 5, Candidate Recommendation Snapshot 13 January 2022, accessed 2026-12-07.
- W3C CSS Logical Properties and Values Level 1, Working Draft 4 December 2025, accessed 2026-12-07.
- W3C CSS Color Module Level 5, Working Draft 4 December 2026, accessed 2026-12-07.
- W3C CSS Properties and Values API Level 1, Working Draft 26 March 2024, accessed 2026-12-07.
- MDN CSS, last modified 24 November 2026; Cascade layers (`@layer`), 20 April 2026; Specificity, 22 September 2026; Using CSS custom properties, 27 August 2026; `@property`, 1 May 2026; Logical properties, 18 November 2025; `oklch()`, 27 August 2026.
- WCAG 2.2, Recommendation 12 December 2024, accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| `references/cascade-architecture.md` | Designing layer order, debugging a cascade conflict, choosing specificity tools, or planning a token/theme architecture. |
| `references/failure-modes.md` | Diagnosing an overridden rule, disappearing content, token drift, writing-mode or injection failure. |
| `references/sources.md` | Checking specification editions, feature dates and evidence rules for version-dependent CSS. |
