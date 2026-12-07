# CSS failure modes and recovery

## When to load this reference

Load when a rule is overridden, content disappears, a theme or token stops matching the design, RTL or a vertical writing mode breaks spacing, a custom property will not animate, or a widget leaks styles. Start from the computed value and the winning declaration, not from the last edit.

## Symptom to likely cause

| Symptom | Likely cause | First diagnostic |
|---|---|---|
| A layered rule loses to old CSS | Unlayered normal declarations outrank every layer | Search for unlayered rules matching the element |
| Text or borders vanish | Undefined token, invalid `var()`, transparent paint, zero size | Computed color, background, opacity, font-size, display and size |
| Dark mode or a rebrand misses one surface | Hardcoded value or duplicate token definition | Search for hex/rgb/hsl values outside the token file |
| Theme toggle does nothing | Component hardcodes a color; `color-scheme` missing, so `light-dark()` cannot switch | Toggle the attribute and inspect the computed token |
| A widget inherits page styles | Global element selector, broad attribute selector or inherited token | Inspect matched rules inside the widget boundary |

## An overridden rule

Causes, in rough order of frequency:

1. Specificity: an ID, a deeper descendant chain, or `:is()` whose strongest argument is an ID.
2. Source order: an equal-specificity rule later in the same layer.
3. Layer order: a later layer, or an unlayered rule, beating the intended layer.
4. Inline `style` on the element or applied by script.
5. An `!important` declaration, including one from a vendor stylesheet.
6. A condition: the rule lives in a media query, `@supports`, `@container` or a state selector that is not active.
7. The declaration was dropped as invalid, so it is absent rather than losing.

Diagnose in this order: Computed value, the uncrossed declaration, its origin and layer, inherited rules, then enclosing conditions.

Recover with the lowest-risk change: correct the selector or value; move the rule to the owning layer; lower the competing wrapper's weight with `:where()`; scope the component; add a narrow, commented override only when the competing rule is third-party and cannot be moved. Do not add `!important` or duplicate the rule at the end of the file to win a conflict.

## Disappearing content

A missing token usually produces a valid but wrong value, not an error. `color: var(--color-text)` with no definition becomes invalid at computed-value time, so the property falls back to its inherited or initial value. On a matching background the text can look absent.

Check, in order:

- **Paint and box:** computed `color`, `background-color`, `background-image`, `opacity`, `mix-blend-mode`, `display`, `visibility`, sizes, `overflow`, `clip-path`.
- **Position:** negative `z-index`, an overlay, a sticky header covering the element, `transform` moving it off-screen.
- **Type and content:** `font-size: 0`, `text-indent` used for hiding, `color: transparent`, a missing web font; a node rendered into an unchecked pseudo-element, canvas or shadow root.
- **Contrast:** the pair is rendered but below 4.5:1 or visually indistinguishable; measure it.

Recover by defining the token at the correct scope, adding a fallback that is valid in that context, restoring a visible size or paint, and re-checking both themes and forced-colors. Do not hide meaningful content with `display: none` as a styling shortcut.

## Token drift and theme failure

Token drift is any difference between the intended design value and the value a surface computes.

- The same token is defined twice with different values; the later definition wins silently.
- A component uses a primitive while the theme overrides only the semantic token, or a `var()` fallback contradicts the current token.
- The dark theme switches `prefers-color-scheme` in CSS but the app toggles `[data-theme]`, so one mechanism never fires.
- `color-scheme` is missing, so `light-dark()` keeps the light value and native controls do not match.

Diagnose by listing every definition of the token, then comparing the computed value in each theme:

```bash
rg -n -- '--color-[a-z-]+\s*:' src --glob '*.{css,scss,pcss}'
rg -n '#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(' src --glob '*.{css,scss,pcss}'
```

The second search is a starting point; runtime theme code can define colors too. Recover by keeping one definition per token, consuming only semantic tokens in components, and making the theme selector and `color-scheme` switch together.

## Writing-mode and RTL failure

A layout can look correct in `dir="ltr"` and break in `rtl` or `vertical-rl` even when most values are logical.

- Physical `margin-left`, `padding-right`, `left`, `right`, `border-left` or `text-align: left` on a flow-relative element.
- An icon, arrow or gradient that encodes direction but is not mirrored.
- `transform: translateX()` or a shadow offset that assumes a horizontal left-to-right flow.
- Absolute positioning with physical offsets inside a component that should follow the writing mode.

Diagnose by toggling `dir="rtl"` and `writing-mode: vertical-rl` in DevTools, then reading computed values for the inline and block axes.

Recover with logical properties (`margin-inline`, `padding-block`, `inset-inline-start`, `border-inline-end`, `inline-size`), `text-align: start`, and mirrored assets where the glyph is genuinely directional. Keep a physical property only for a physical effect such as a light source or optical alignment, and say why. Re-check icons, scroll containers, focus rings and overlays, which logical properties alone do not fix.

## Custom property and animation failure

- An unregistered custom property is not interpolable; a transition or animation on it changes discretely or not as intended. Register it with `@property` and a compatible `syntax`.
- A value that does not match the registered grammar makes the declaration invalid at computed-value time.
- A missing `initial-value` is an error unless `syntax: "*"`; without it the property cannot be used where the registration requires one.
- A cycle (`--a: var(--b); --b: var(--a)`) invalidates every property in the cycle.
- `inherits: false` stops a value leaking to children, but the element that sets it still needs a usable value.
- `@property` support is version-dependent. A critical animation needs a non-registered fallback or a different technique.

## Leaked and injected styles

Leakage is a scope defect; injection is a security defect. Treat them differently.

Leakage causes: global element selectors, a broad `[class*="..."]` selector, a reset that reaches into embedded content, or a custom property inherited into a widget that expected its own value. Recover by scoping with a component class, resetting tokens at the widget boundary, or isolating the widget in a shadow root where supported.

Injection causes: a query parameter concatenated into a `<style>` element, a stylesheet URL taken from input, an unescaped value placed in a `style` attribute, or a selector built from user text. CSS is not a security boundary: `url()` can make requests, and attribute selectors can expose attribute-dependent state through those requests. Never put secrets, tokens or personal data in class names, custom properties or `data-` attributes.

- Do not generate CSS from untrusted input. Select from a fixed set of classes or data attributes.
- If a selector must include a dynamic identifier, escape it with `CSS.escape()` rather than string concatenation.
- Set a Content Security Policy that restricts `style-src`; treat inline styles and remote stylesheets as explicit decisions.
- Sanitize any HTML that can introduce `style` attributes or `<style>` elements.
- Add a test that a payload cannot create a rule, load a remote stylesheet or read a secret from the DOM.

## Recovery ladder

1. Stop the unsafe change and preserve the computed evidence.
2. Reduce the case to one element, one property and the smallest matching rule set.
3. Name the mechanism: specificity, layer, inheritance, invalid value, token scope, writing mode or injection.
4. Apply the smallest fix at the owning layer or token.
5. Re-check the computed value in every affected state and theme.
6. Add a regression check: computed-style assertion, visual snapshot or security test.

## Blocked work

Report `blocked` when the target browser, theme, writing mode, forced-colors mode or production-like stylesheet cannot be exercised. State the exact check that could not run, the missing environment, and what remains unverified.

## Sources

- W3C CSS Cascading and Inheritance Level 5, Candidate Recommendation Snapshot 13 January 2022.
- W3C CSS Logical Properties and Values Level 1, Working Draft 4 December 2025.
- W3C CSS Color Modules Level 4 and 5, 7 December 2026 and 4 December 2026.
- W3C CSS Properties and Values API Level 1, Working Draft 26 March 2024.
- MDN, Cascade layers, 20 April 2026; Specificity, 22 September 2026; Using CSS custom properties, 27 August 2026; `@property`, 1 May 2026; Logical properties, 18 November 2025; `oklch()`, 27 August 2026.
- W3C WCAG 2.2, Recommendation 12 December 2024.
