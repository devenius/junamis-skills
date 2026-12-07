# Accessibility in Tailwind components

## When to load this reference

Load when a Tailwind component's focus, contrast, disabled, loading, invalid, dark-mode, RTL or forced-colors treatment is being designed or reviewed. Use it to wire the visual layer to real semantics. The audit method, keyboard model and assistive-technology evidence belong to `frontend-accessibility`.

## The rule behind the class

Tailwind changes syntax, not obligations. A component is accessible because of its element, name, state and keyboard behavior; classes only make that state perceivable. Never style an `aria-*` variant unless the component sets the attribute.

| Visual need | Correct basis | Wrong basis |
|---|---|---|
| Keyboard focus | `:focus-visible` on the real control | A `hover:` style that also looks like focus |
| Invalid field | `aria-invalid="true"` or native `:invalid` | A red border with no state or message |
| Disabled control | Native `disabled` or managed `aria-disabled` | `pointer-events-none` alone |
| Selected tab | `aria-selected="true"` | A `data-active` class with no ARIA state |
| Open menu | `aria-expanded="true"` / `data-state="open"` | Rotating an icon without updating state |
| Loading | `aria-busy="true"` plus a status message | A spinner with no announcement |

## Focus that survives

```html
<button
  class="rounded-md px-3 py-2 outline-none focus-visible:outline-2
         focus-visible:outline-offset-2 focus-visible:outline-ring
         disabled:opacity-50"
>
  Save
</button>
```

- Prefer `focus-visible` over `focus` for pointer-heavy interfaces; keyboard focus remains visible while a mouse click does not leave a ring.
- Keep a real outline or ring. `outline-none` removes the indicator; in Tailwind v4 the compatibility utility for the old invisible-outline behavior is `outline-hidden`, not `outline-none`.
- Do not rely on a color change alone. A ring plus offset, or an outline plus background change, survives low vision and forced-colors mode better.
- Check the indicator against both the component and the surrounding surface. A ring that matches the background is not a focus indicator.
- Sticky headers and scroll containers can obscure focus. Add `scroll-mt-*` to targets or `scroll-padding` on the container, then test with Tab. `focus-within` is a container cue, not a child indicator.

### Focus in overlays

Tailwind cannot move focus. The component must move focus into a portal, keep it there while open, close on Escape where appropriate and return focus to the trigger. Style `data-[state=open]` only after that behavior exists; otherwise a polished overlay is still a keyboard trap.

## Contrast and color

- Use semantic token pairs (`bg-background`/`text-foreground`, `bg-primary`/`text-primary-foreground`) so both themes are designed together.
- Meet at least 4.5:1 for normal text and 3:1 for large text; non-text boundaries such as input borders and focus rings need 3:1 against adjacent colors.
- Opacity modifiers are convenient and easy to misuse: `text-muted-foreground/70` may fall below contrast, and `bg-primary/10` may disappear on a dark surface. Measure the composed result, not the token in isolation.
- Never encode status with color alone. Add text, an icon with an accessible name, a pattern or a programmatic state.
- Disabled text is still text users may need to read. If it carries information, do not drop it below a readable contrast; use `aria-disabled` and keep the control discoverable.
- Charts need a non-color encoding and a text or table alternative; `text-chart-1` through `text-chart-5` are theme hooks, not a guarantee of distinguishability.

## Disabled, busy and readonly

| State | Native approach | Focusable alternative |
|---|---|---|
| Cannot act yet | `disabled` on the control | `aria-disabled="true"` with the action blocked in the handler |
| Submitting | `disabled` or `aria-disabled` plus `aria-busy="true"` | Keep the control focusable if users need the status |
| Read-only value | `readonly` on the input | Do not use `disabled` for data the user must copy |
| Loading region | `aria-busy="true"` on the updated region | Announce completion with a status message |

`disabled:pointer-events-none disabled:opacity-50` is a visual convention, not a submission guard. A keyboard Enter press or a programmatic submit can still fire unless the handler and server guard it. Keep the guard in behavior; keep the class for appearance.

## Forms and errors

```html
<label for="email" class="text-sm font-medium">Email</label>
<input
  id="email"
  aria-invalid="true"
  aria-describedby="email-error"
  class="h-10 rounded-md border border-input px-3
         aria-invalid:border-destructive aria-invalid:ring-2
         aria-invalid:ring-destructive/20"
/>
<p id="email-error" class="text-sm text-destructive">Enter a valid email address.</p>
```

- `aria-invalid` changes appearance only when the attribute is present and the message is connected by `aria-describedby`.
- Do not use `placeholder:text-*` as the only label; keep a persistent visible label.
- Error text must identify the field, describe the problem and suggest a correction. Color alone is not an error indicator.
- Use `sr-only` for text that assistive technology should read; `hidden` and `display:none` remove it.
- Prefer at least 24×24 CSS pixels for pointer targets, larger for primary actions. `size-*`, `min-h-*` and `pointer-coarse:` help, but spacing must not create overlapping hit areas.

## Motion and preference

```html
<div class="transition motion-reduce:transition-none motion-reduce:transform-none">
  …
</div>
```

- Put non-essential motion behind `motion-safe:` or remove it with `motion-reduce:`.
- Do not animate layout properties that cause jank; prefer transform and opacity, and measure on a low-end device if performance is a concern.
- `prefers-reduced-motion` reduces motion, not all feedback. Keep an instant state change where the transition was carrying meaning.
- Loading spinners need a text status; `animate-spin` alone is not an announcement.
- Avoid flashing more than three times per second; no Tailwind class makes that acceptable.

## Dark mode and system preferences

- The default `dark` variant follows `prefers-color-scheme`. A class or data-attribute toggle requires a custom variant at the stylesheet level, plus a pre-paint boot script to avoid a flash.
- Use `color-scheme` so native controls, scrollbars and form widgets match the theme.
- Check popovers, menus, tooltips, inputs, disabled states, focus rings, charts and destructive actions, not only the page.
- A darker palette is not automatically higher contrast; recheck token pairs.
- Test `prefers-contrast: more` and `forced-colors: active` where the project supports them. In forced-colors mode, use system colors and preserve borders, focus and icons; do not rely on background images or subtle tints.

## Direction and reflow

- Use logical utilities for spacing and positioning: `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `border-s-*`, `rounded-s-*`.
- Use `rtl:`/`ltr:` only for exceptions that logical properties cannot express; do not mirror every icon blindly.
- Test at 320 CSS pixels and 200% text size. Fixed heights, `truncate` on essential text and `overflow-hidden` on focus rings are common clipping causes.
- Content that must remain readable should wrap; reserve `truncate` and `line-clamp-*` for secondary text with a way to reveal the full value.
- A responsive layout that collapses a table into cards must preserve header associations or provide an equivalent accessible structure.

## A compact verification matrix

| Surface | Check |
|---|---|
| Focus | Tab/Shift+Tab; ring visible, not obscured; overlay returns focus |
| State | Selected, expanded, invalid, disabled, loading and empty announced |
| Contrast | Text, borders, icons and focus ring in both themes, high contrast and forced colors |
| Forms | Label, description and error connected; `aria-invalid` present; not color-only |
| Motion | Reduced-motion run removes non-essential movement; status remains |
| Reflow | 320 CSS px, 200% text, long translation and RTL if supported |
| Target | Pointer and touch targets large enough; no overlapping hit areas |

Automated scanners cover only a subset; a clean scan does not prove the keyboard path, focus order or announcements.

## Sources

- W3C, WCAG 2.2, W3C Recommendation 12 December 2024; focus appearance, contrast, target size and reflow criteria. Accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
- W3C WAI, ARIA Authoring Practices Guide, keyboard patterns for dialogs, menus, tabs and comboboxes. Accessed 2026-12-07. <https://www.w3.org/WAI/ARIA/apg/>
- MDN, `forced-colors` media feature and `prefers-reduced-motion`. Accessed 2026-12-07. <https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors>
- Tailwind CSS documentation, v4.3: Hover, focus and other states; Dark mode; Upgrade guide (`outline-hidden`). Accessed 2026-12-07. <https://tailwindcss.com/docs/hover-focus-and-other-states>
- shadcn/ui registry button example, `focus-visible`, `aria-invalid` and token-pair conventions. Accessed 2026-12-07. <https://ui.shadcn.com/docs/components/button>
