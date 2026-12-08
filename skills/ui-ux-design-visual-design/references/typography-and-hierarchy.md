# Typography and hierarchy

## When to load this reference

Load when building a type scale, choosing families, setting measure and rhythm, or fixing a screen where everything competes for attention.

## Type scale

A scale is a small set of sizes with a consistent ratio, not a new size for every need.

| Role | Typical use | Notes |
|---|---|---|
| Display | Marketing, hero | Rare in product UI |
| Heading 1–3 | Page and section structure | One H1 per page |
| Body | Default reading | The reference size |
| Body small | Secondary detail | Still must pass contrast |
| Caption / label | Metadata, form labels | Do not use for essential content only |
| Code | Technical content | Monospace with a readable size |

Guidance:

- Fewer sizes, used consistently, read better than many. Three to six steps cover most products.
- Use relative units (`rem`) so user font settings scale the whole page.
- Keep scale relationships stable across breakpoints; let fluid functions change size, not the scale's logic.
- Headings are structure, not a font-size tool. Do not pick an `h3` for its look.

## Choosing type

- Legibility at small sizes first; personality second.
- One family is often enough; a second only for a clear role (code, display).
- Check the license for web and for embedding.
- Provide a robust system-font fallback and check that metrics do not cause large layout shift.
- Variable fonts can replace many weight files, but check support and file size.

## Measure and rhythm

- Line length: roughly 45–75 characters for body text; adjust with `max-width` in `ch` or `rem`.
- Line height: larger for body (around 1.4–1.6), tighter for headings (around 1.1–1.3).
- Paragraph spacing should be proportional to line height.
- Use `text-wrap: balance` for headings and `pretty` for short body text where supported; do not rely on it for correctness.
- Align left for LTR body text; avoid justified text without hyphenation.

## Hierarchy

Hierarchy is the ranking of what to notice first. Use, in order of subtlety:

1. **Position and whitespace** — the strongest and cheapest signal.
2. **Size** — one or two steps, not five.
3. **Weight**.
4. **Color or tone**.
5. **Decoration** (borders, backgrounds, shadows) — the loudest, use last.

Rules:

- One primary element per region.
- Reduce, do not add: if everything is bold, nothing is.
- Keep visual order aligned with DOM and reading order.
- Test by squinting or blurring: the intended first element should still dominate.

## Text accessibility

- Do not use images of text where real text works.
- Respect text spacing overrides (WCAG 1.4.12): users may increase line height, paragraph spacing, letter and word spacing.
- Support 200% text resize without clipping.
- Do not justify away the user's spacing settings with fixed heights.

## Checklist

- [ ] Scale is small and documented per role.
- [ ] Units are relative.
- [ ] Measure and line height suit the content.
- [ ] Hierarchy uses one or two mechanisms, not all.
- [ ] Text survives spacing overrides and 200% resize.
