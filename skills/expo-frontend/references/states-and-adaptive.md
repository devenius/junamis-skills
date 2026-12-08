# States and adaptive layout

## When to load this reference

Load when building loading, empty, error or offline states, designing a tablet or web adaptation, or fixing layout shift, keyboard overlap or list behavior.

## State matrix

Every data surface needs an explicit decision for each state:

| State | Required behavior | Common defect |
|---|---|---|
| Idle | Nothing requested yet, or a clear prompt | Blank screen with no explanation |
| Loading | Skeleton or progress tied to real work | Permanent spinner with no timeout or failure path |
| Partial | Render what exists, mark what is missing | Treating partial data as complete |
| Empty | Explain why and offer the next action | An empty list with no message |
| Error | Message, retry, and preserved input where relevant | Generic alert that loses context |
| Offline | Explain connectivity and offer retry | Silent stale data presented as current |
| Unauthorized | Route to sign-in or explain access | A raw 401 rendered as a crash |
| Success | Final content with stable geometry | Layout jump when the skeleton resolves |

Skeletons should approximate the final block sizes, line counts and image aspect ratios. A skeleton that never resolves is a bug, not a loading state.

## Adaptive layout

- Start from the narrowest supported width, then expand.
- Use `useWindowDimensions()` or container measurement rather than device model checks.
- Use safe-area insets for top, bottom and horizontal edges; use CSS `env(safe-area-inset-*)` on web.
- For tablets, prefer a two-column or split layout with a bounded reading width over stretched phone rows.
- Preserve selection, scroll position and focus when the width changes where the platform allows.
- Handle orientation changes without losing form state.
- Use the keyboard controller or inset-aware scrolling so inputs are not covered.
- Test long translations and large text, which break fixed widths faster than devices do.

## Lists

| Concern | Guidance |
|---|---|
| Identity | Key by stable item ID, not array index, when items can reorder |
| Rendering | Use `FlatList`/`SectionList`/`FlashList` with a stable `renderItem` |
| Size | Provide estimated item size where the list supports it |
| Pagination | Load more near the end; show a footer state and an end state |
| Images | Use `recyclingKey` with recycling lists so a previous image does not flash |
| Empty/error | Render inside the list container, not as an overlay that hides controls |
| Accessibility | Expose list and item roles where the platform supports them |

## Forms

- Label every input and associate the label programmatically where the platform supports it.
- Choose the correct keyboard type and autofill hints.
- Validate on blur or submit according to product convention; do not validate every keystroke into a wall of errors.
- Show errors next to the field and move accessibility focus to the first error.
- Disable submit only with an explanation or a visible pending state; a dead button is not feedback.
- Preserve entered values after a server error.

## Motion

- Prefer UI-thread animation (Reanimated/gesture handler) over per-frame JavaScript state.
- Respect reduced-motion settings; provide a non-animated equivalent.
- Keep haptics meaningful and optional.
- Do not animate layout properties that force expensive reflow on large lists.

## Sources

- Expo, *Safe areas* (modified 2026-11-30): insets, web CSS and Router behavior. Accessed 2026-12-08.
- React Native, *Accessibility* (0.88, last updated 2026-10-27): roles, states and focus tools. Accessed 2026-12-08.
- Expo, *Expo Image* (v58.0.0, modified 2026-11-06): `recyclingKey`, placeholders and cache. Accessed 2026-12-08.
- Expo, *Color themes* (modified 2026-07-20): appearance changes and testing shortcuts. Accessed 2026-12-08.
