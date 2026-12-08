# Spacing, icons and elevation

## When to load this reference

Load when setting a spacing rhythm, choosing or auditing an icon family, or defining depth and layering.

## Spacing

Spacing encodes relationships. Use a small, consistent scale:

```
4, 8, 12, 16, 24, 32, 48, 64
```

- Base unit: pick one (4 or 8) and derive the scale.
- Proximity: elements that belong together are closer than elements that do not. This is the primary grouping signal, stronger than borders.
- Vertical rhythm: consistent gaps between sections make long pages scannable.
- Density: define compact and comfortable values for data-dense contexts, but keep controls at their target-size floor.
- Use logical properties (`margin-inline`, `padding-block`) for RTL and vertical writing.
- Do not mix arbitrary values; if the scale has no value, question the need before adding one.

## Iconography

- One family, one stroke weight, one corner style, one optical size per context.
- Align icons to the text baseline and to a consistent box (e.g. 16, 20, 24).
- Meaningful icons need an accessible name; decorative icons are hidden from assistive technology.
- Do not use an icon alone to convey a critical meaning; pair with text or a tooltip that is itself accessible.
- Icons should stay recognizable at the smallest size you use; test at 16px.
- Prefer a vetted open icon set over hand-drawn one-offs, and record the license.

## Elevation and depth

Elevation expresses layering, and layering should match interaction reality:

| Level | Use | Typical treatment |
|---|---|---|
| Base | Page content | Flat surface |
| Raised | Cards, popovers | Subtle shadow or border |
| Overlay | Modals, dialogs | Stronger shadow plus scrim |

- Two to four levels are enough.
- Shadows need contrast against their surface to read; a shadow on a dark theme may need a lighter border instead.
- Do not use elevation decoratively to make things "pop".
- Elevation implies stacking order: a raised element must actually be above the content it covers, and focus must not be trapped behind it.

## Borders, radii and states

- Borders are cheap separation; use them when proximity is not enough.
- Radius should follow one scale and match the system's personality.
- Focus rings must be visible against both the control and the surrounding surface; do not rely on a color that disappears on one background.
- Hover, active and disabled states need their own values, not an opacity guess.

## Checklist

- [ ] Spacing uses one scale and expresses grouping.
- [ ] Logical properties are used for direction-agnostic layout.
- [ ] One icon family, consistent weight and size.
- [ ] Icons have names or are hidden appropriately.
- [ ] Elevation levels are few and semantic.
- [ ] Focus and state styles are defined per theme.
