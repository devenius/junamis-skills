# Breakpoints and fluid layout

## When to load this reference

Load when choosing breakpoints, deciding between media and container queries, writing fluid type or spacing rules, or moving a layout from device-based to intrinsic.

## Breakpoints

A breakpoint is a threshold where the design changes because the previous layout no longer works. It is not a device category.

- Derive breakpoints by resizing the real content until something breaks: a line too long, a column too narrow, controls colliding, a table unusable.
- Keep the set small. Three or four are common; dozens indicate a fragile layout.
- Name them by role (`compact`, `medium`, `expanded`) rather than by device (`iphone`, `ipad`).
- Store them as tokens so design and code share the values.
- Prefer range syntax (`@media (width >= 40rem)`) over overlapping `min`/`max` pairs to avoid gaps.

## Media versus container queries

| Question | Use |
|---|---|
| Does the page shell change (nav, columns, sidebar)? | Media query |
| Does a reusable component change based on its slot? | Container query |
| Does behavior depend on the input device? | `hover`, `pointer`, `any-pointer` |
| Does it depend on user preference? | `prefers-*` features |
| Does it depend on the container's size, not the viewport? | `@container` |

Container queries require a containment context on an ancestor (`container-type: inline-size`), and query the nearest eligible container. They let the same card be compact in a sidebar and wide in a main column without the card knowing the page width.

## Intrinsic layout first

Many "responsive" needs are solved by layout that adapts to available space:

```
grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr));
```

- `auto-fit`/`auto-fill` with `minmax()` creates as many columns as fit.
- `min(16rem, 100%)` prevents overflow when the container is narrower than the minimum.
- `flex-wrap: wrap` lets rows break naturally.
- `min-height` instead of `height` lets text grow.

Add a media or container query only when intrinsic layout cannot express the change.

## Fluid type and space

```
font-size: clamp(1rem, 0.9rem + 0.5vw, 1.25rem);
```

- The minimum must stay legible at the narrowest width and with large user font settings.
- The maximum should be at least twice the minimum where the text must survive 200% zoom.
- Prefer `rem` for the minimum and maximum so user font preferences scale the whole range.
- Do not make body text purely viewport-based; it becomes too small on phones and too large on wide screens.
- Apply the same approach to spacing, but keep critical spacing (target separation) at safe minimums.

## Viewport meta

```
<meta name="viewport" content="width=device-width">
```

`initial-scale=1` is often unnecessary and can prevent the browser from zooming out to fit overflowing content. Do not disable zoom with `user-scalable=no` or a restrictive `maximum-scale`; that blocks low-vision users and fails WCAG.

## Images and media

- Use `srcset` and `sizes` so the browser picks an appropriate source.
- Use `aspect-ratio` to reserve space and avoid layout shift.
- Use `<picture>` for genuine art direction, not for every breakpoint.
- `max-width: 100%; height: auto;` remains the safe default for images.

## Safe-area and embedding

- Use `env(safe-area-inset-*)` with `viewport-fit=cover` for notches.
- Test embedded contexts (iframe, widget, sidebar) with container queries rather than assuming full-viewport width.
- Keep interactive content clear of fixed headers and footers.

## Checklist

- [ ] Breakpoints are derived from content, documented and tokenized.
- [ ] Intrinsic layout is used before queries.
- [ ] Components use container queries when their space depends on placement.
- [ ] Fluid type has a legible minimum and a safe maximum.
- [ ] Viewport meta does not disable zoom.
