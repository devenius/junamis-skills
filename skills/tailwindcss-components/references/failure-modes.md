# Failure modes and recovery

## When to load this reference

Load when a Tailwind component renders the wrong style, ignores an override, loses a state in one theme, produces no CSS for a class, or becomes impossible to extend without adding booleans. Start with the symptom, then follow the diagnostic order rather than adding `!important` or another helper.

## Diagnostic order

1. **Confirm the class exists in the compiled CSS.** Search the emitted stylesheet, not the source file. If it is absent, the problem is detection, a dynamic name or a wrong token.
2. **Confirm the rule's position and selector.** If it exists, a later rule or a more specific selector may be winning.
3. **Confirm the DOM actually has the state.** An `aria-*` or `data-*` variant does nothing if the attribute is missing or stale.
4. **Confirm the merge result.** Log or unit-test the string returned by `cn`/`twMerge`; do not infer it from the JSX.
5. **Confirm the theme.** The class may be correct while the token has no value in dark mode or forced-colors mode.
6. **Confirm the browser state.** Hover, focus-visible and media variants depend on input modality and user settings.

## Symptom table

| Symptom | Likely cause | Recovery | Proof |
|---|---|---|---|
| A utility has no CSS at all | Class built dynamically (`bg-${color}-600`), file ignored by detection, token namespace missing | Use a complete class in a static map; add the source with `@source` or fix the token; rebuild | The rule appears in the production CSS |
| Styles work in dev, missing in production | Tailwind integration not in the production build, or a stale committed CSS file | Fix the build pipeline; regenerate the output with the real command | Production build contains the rule |
| Two classes fight and the “wrong” one wins | Both classes are present; CSS order decides | Remove the loser; if consumer-driven, merge or expose a variant | Computed style matches the documented winner |
| `className` from the consumer is ignored | Recipe applied after `className`, or no merge helper | `cn(recipe(...), className)`; keep `className` last | A conflicting consumer class changes the computed style |
| Custom utility never overrides | tailwind-merge does not know the class group | Register it with `extendTailwindMerge`; keep one merge instance | Merge unit test drops the earlier class |
| Variant matrix explodes | Independent booleans and per-screen combinations | Collapse to one `variant`/`size` model; move product combinations into a wrapper | Props and tests enumerate a small closed set |
| New variant silently falls back | Lookup map is not exhaustive, or default overrides the value | Type the map, add the value, test each variant | Every variant renders distinct expected classes |
| Dark mode flashes or stays light | Toggle applied after paint; default media variant still in use | Apply the theme before paint; configure the dark variant in the stylesheet | First paint is correct with storage set |
| Dark theme has unreadable text | Token pair missing or opacity modifier reduces contrast | Define both light and dark values; measure the composed pair | Contrast passes in both themes |
| Focus ring is invisible | `outline-none`, a ring matching the background, or a later rule | Use `focus-visible` with a contrasting outline/ring and offset | Keyboard focus is visible on every surface |
| `aria-expanded:` style never applies | Attribute is not set or is set on a different element | Set the real state on the control; test the accessibility tree | Attribute and visual state change together |
| Disabled control still submits | Only a visual class was applied | Use native `disabled` or guard the handler; keep server validation | Enter and programmatic submit are blocked |
| Slot layout collapses | Optional slot missing, or fallback omitted | Define slot order and fallback; test the minimal composition | Component renders with each slot absent |
| RTL spacing is wrong | Physical `ml-*`/`left-*` utilities | Replace with logical `ms-*`/`start-*`; test both directions | Layout mirrors without duplicate rules |
| RTL icon points the wrong way | Decorative icon mirrored with content | Mirror only directional icons; keep semantic icons fixed | Icon meaning survives both directions |
| Text clips at 200% or 320 px | Fixed height, `truncate` on essential text, overflow hidden | Allow wrap or reveal; test reflow | Content remains readable without horizontal scrolling |
| Bundle grows after a small change | Broad safelist, giant arbitrary values, repeated `@apply` or a second build | Narrow sources; remove the range; measure before/after | Output size returns to baseline |

## Dynamic class names

Tailwind scans source files as text. These produce no reliable CSS:

```tsx
// Wrong: the scanner never sees a complete class.
<div className={`bg-${tone}-600 text-${tone}-50`} />

// Right: complete strings in a static map.
const tones = {
  danger: "bg-red-600 text-red-50",
  success: "bg-green-600 text-green-50",
} as const;
<div className={tones[tone]} />
```

A recipe helper is the same idea with types. If the value is genuinely not knowable at build time, use `@source inline()` only for a small, explicit set; do not safelist a broad range to compensate for a dynamic API.

## Conflicts and `!important`

Adding `!` ends the argument but hides the cause. Use it only when overriding third-party CSS that cannot be changed, and record why. For component conflicts:

- Remove the contradictory class.
- Put the caller's class through the merge helper.
- Add a semantic variant for a supported change.
- Register custom utilities with the merge helper.

`!` also changes behavior in forced-colors mode and can defeat a user stylesheet; it is not an accessibility fix.

## State and theme debugging

| Check | Command or observation |
|---|---|
| Is the class in output? | Build, then search the emitted CSS for the escaped class name. |
| Is the token defined? | Inspect the `@theme` block and the compiled `:root` variables. |
| Is the dark value defined? | Inspect the `.dark` block or the configured selector. |
| Is the attribute present? | Inspect the accessibility tree, not only the DOM string. |
| Is the input modality right? | Tab to the control; `focus-visible` may not appear on a mouse click. |
| Is a media query active? | Emulate `prefers-reduced-motion`, `prefers-contrast` and `forced-colors`. |
| Is a second build involved? | Search for another stylesheet or a committed output file. |

## When to stop

Report `blocked` and name the missing evidence when:

- the Tailwind major or build integration cannot be established;
- the token source is generated and unavailable;
- the primitive library or component helper is unknown;
- the browser or assistive-technology matrix cannot be exercised;
- the failure requires changing a shared token that affects unrelated surfaces without an owner.

Do not claim the component is fixed because the class string looks right. A component is fixed when the production CSS, the computed style and the state behavior agree.

## Sources

- Tailwind CSS documentation, v4.3: Detecting classes in source files, Managing style conflicts, Functions and directives, Upgrade guide. Accessed 2026-12-07. <https://tailwindcss.com/docs>
- tailwind-merge documentation, custom class groups and conflict resolution. Accessed 2026-12-07. <https://github.com/dcastil/tailwind-merge>
- W3C, WCAG 2.2; focus, contrast and reflow criteria. Accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
- MDN, `forced-colors` and `prefers-reduced-motion`. Accessed 2026-12-07. <https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors>
