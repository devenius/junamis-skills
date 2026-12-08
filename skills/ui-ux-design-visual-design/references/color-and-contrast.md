# Color and contrast

## When to load this reference

Load when defining color roles, checking contrast, translating a brand palette, or supporting themes.

## Color roles, not swatches

Name colors by role so they survive a rebrand:

| Role | Examples |
|---|---|
| Surface | page, raised, overlay, sunken |
| Text | primary, secondary, muted, inverse, on-action |
| Border | subtle, strong, focus |
| Action | primary, hover, active, disabled |
| Status | danger, success, warning, info |
| Data | a categorical ramp that stays distinguishable |

Each role needs a value per theme (light, dark, high-contrast). A single palette does not serve all themes.

## Contrast

WCAG 2.2 AA thresholds:

| Content | Ratio |
|---|---|
| Normal text | 4.5:1 |
| Large text (about 18pt regular or 14pt bold) | 3:1 |
| Non-text (icons, inputs, borders that convey state, charts) | 3:1 |
| Focus indicator against adjacent colors | 3:1 |

Rules:

- Test the actual pair (foreground and background), including over images and gradients.
- Do not round up: 4.49:1 fails 4.5:1.
- Test every state: hover, focus, active, disabled, error, selected.
- Placeholder text is text and must pass.
- For text over imagery, add a scrim or use a solid backing.
- Disabled controls are often exempt from the letter of the criterion but still need to be perceivable; explain unavailability in text.

## Color is not the only channel

Never rely on color alone. Add text, an icon, a pattern, a weight or a shape. This applies to:

- errors and validation (red border + message + icon);
- required fields;
- charts (labels, patterns, direct labels);
- links in body text (underline or sufficient non-color cue);
- status (dot + label).

## Brand translation

1. Map the brand primary to a role (often action or accent), not to all roles.
2. Test it as text, as a fill behind text, as a border, and as a focus ring.
3. Derive a ramp that preserves hue identity while meeting contrast (darker for text on light, lighter for text on dark).
4. Where the brand color fails, keep it for large fills and use an accessible variant for text.
5. Check categorical colors for color-vision deficiency and for equal perceived lightness when used in charts.

## Color perception and themes

- Support `prefers-color-scheme` and, where the project requires it, `prefers-contrast` and `forced-colors`.
- Do not assume a dark theme is the light theme inverted; re-check contrast and elevation.
- Test with a color-blindness simulation for data-heavy surfaces.
- Use modern color functions (`oklch`, `color-mix()`) only where the support matrix allows.

## Checklist

- [ ] Roles are named by purpose.
- [ ] Every theme defines every role.
- [ ] Every intended pair meets the target ratio in every state.
- [ ] No meaning depends on color alone.
- [ ] Brand color is mapped to roles and has accessible variants.
- [ ] Charts are distinguishable without color.
