# Failure modes

## When to load this reference

Load when a visual language looks inconsistent, inaccessible or noisy, and you need to diagnose it.

## Symptoms and causes

| Symptom | Likely cause | Recovery |
|---|---|---|
| Page feels flat | No hierarchy, uniform weight and size | Rank importance, use whitespace and one emphasis |
| Page feels noisy | Everything emphasized | Remove emphasis, reduce colors and weights |
| Low-contrast text | Palette chosen for looks, not tested | Measure the pair, adjust value |
| Brand color unreadable as text | Brand mapped to all roles | Keep brand for fills, use accessible variant for text |
| Error not noticed | Color-only signal | Add text, icon and a persistent message |
| Inconsistent spacing | No scale | Adopt a scale, group by proximity |
| Icons look mixed | Multiple families or weights | Choose one set, normalize size and stroke |
| Heavy, dated depth | Too many shadows | Reduce to semantic levels |
| Dark theme fails | Inverted light theme | Re-check contrast and elevation per theme |
| Chart unreadable | Color-only series, similar lightness | Add patterns, labels, distinct lightness |

## Common mistakes

- **Decorating before structuring.** Choosing fonts and colors before deciding what matters.
- **Using size alone.** Big headings without whitespace or weight control.
- **Trusting a contrast checker on the wrong pair.** The pair is foreground on the actual background, in the actual state.
- **Copying a brand palette into UI roles.** Brand guidelines are not a UI color system.
- **Icon meaning without text.** Especially for destructive or ambiguous actions.
- **One theme.** Dark, high-contrast and forced-colors modes are where visual systems usually break.
- **Over-tokenizing.** A token for every shade without roles.

## Triage

1. Screenshot the surface at real content and in each theme.
2. Squint or blur to see the actual hierarchy.
3. Sample the dominant text/background pairs and measure contrast.
4. List the type sizes, weights, colors, spacings, icons and shadows in use; duplicates are the finding.
5. Reduce and re-test.

## Reporting blocked work

Stop and report when brand guidelines, actual assets, the target WCAG level or the support matrix are unavailable. State what was inspected, what was assumed, and what decision is needed. Never claim contrast or theme coverage that was not checked.
