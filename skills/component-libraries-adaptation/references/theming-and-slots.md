# Theming and slots

## When to load this reference

Load when implementing dark mode, high contrast, RTL, portal theming, compound composition, slots, or the escape-hatch policy.

## Theme matrix

| Mode | What changes | What must stay invariant |
|---|---|---|
| Light | Surface, text, border, focus pairs | Roles, names, keyboard behavior |
| Dark | Inverted surfaces, adjusted accents | Contrast and focus visibility |
| High contrast / forced colors | System colors may override | Boundaries and focus remain perceivable |
| Reduced motion | Transitions and animations removed | State changes still communicated |
| RTL | Direction, logical spacing, icon mirroring | Reading order and keyboard order |
| Compact/dense | Spacing and control height | Target size and touch operability |

Test each mode the product claims. A theme that only swaps colors can still break focus, disabled, and error states.

## Dark mode

- Drive from semantic tokens, not a second component implementation.
- Apply the persisted choice before first paint; a flash is a correctness issue for photosensitivity and trust.
- Verify contrast for text, borders, disabled text, focus rings, and overlays.
- Do not invert images, logos, or illustrations blindly; provide assets or a documented exception.
- Keep the `<html>` color-scheme and theme class consistent so native controls match.
- Avoid reading storage during server render; use a cookie, a server-resolved value, or a pre-hydration script with a documented tradeoff.

## Portal theming

Portals escape the component's DOM subtree but not React context. Verify:

- theme and direction context still reach the portal;
- font and CSS variables are inherited or re-applied at the portal root;
- z-index follows the documented role order;
- the portal root is inside the element that carries the theme class, or the theme is passed explicitly;
- server rendering does not emit an empty portal that shifts layout.

## Composition and slots

| Pattern | Use when | Watch |
|---|---|---|
| Children | Content and layout belong to the caller | Wrapper must not assume a fixed child count |
| Compound parts | Parts share state and keyboard behavior | Required ordering must be documented or enforced |
| Named slot | A specific region needs caller content | Fallback and empty-state behavior |
| Render prop | Caller needs state or handlers to render | Function identity and memoization |
| `asChild` / `as` | The primitive must adopt another element's semantics | Child spreads props, forwards ref, stays focusable and correct |
| Vendor `components`/`slots` | A supported extension point exists | Keep it inside the adapter, not in features |

A compound API that silently renders `undefined` when a provider is missing is a defect. Throw a clear error or make ordering irrelevant.

## Escape-hatch register

| Field | Example |
|---|---|
| Hatch | `Dialog.Content` `asChild` with a custom panel |
| Reason | The panel must be a form element for native submission |
| Owner | Design system team |
| Scope | One wrapper file, not feature code |
| Risk | Ref merge and focus behavior |
| Removal condition | Vendor supports a form-compatible panel or the form moves outside |
| Review date | Next major upgrade |

Keep the register in the repository. A hatch that cannot name an owner or a removal condition should be rejected.

## Styling order

1. Library base styles.
2. Theme or token variables.
3. Wrapper variants.
4. Caller `className` or `style`.
5. Documented escape hatch, scoped and reviewed.

If the order is unclear, specificity wars follow. Use cascade layers or a documented import order, and test a caller override against a library default.

## Sources

- Chakra UI, *Next.js App* — provider, theme, streaming style registry; accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- Headless UI, *Dialog* — portal, title/description association, focus behavior; accessed 2026-12-08: https://headlessui.com/react/dialog
- Radix Primitives, *Composition* — `asChild` and accessibility responsibility; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/guides/composition
- W3C WAI, *ARIA Authoring Practices Guide* — roles and keyboard patterns for compound widgets; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/
