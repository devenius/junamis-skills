# Theming and composition

## When to load this reference

Load when defining the project's wrapper layer, mapping design tokens into a library theme, choosing a provider, or deciding which composition and escape-hatch patterns are allowed.

## Token layers

| Layer | Example | Owner | May product code use it? |
|---|---|---|---|
| Primitive palette | `blue-600`, raw hex | Design system | No |
| Semantic token | `background`, `foreground`, `danger`, `ring` | Design system | Yes |
| Component token | `button-height-sm`, `dialog-radius` | Component owner | Only inside the component |
| Vendor theme key | Library-specific color or spacing slot | Wrapper layer | No |

The wrapper maps semantic tokens to vendor theme keys once. Product code uses semantic or component tokens. This keeps a library swap from touching every feature.

## Provider design

- One provider at the application root unless the framework requires a nested provider for streaming or a client boundary.
- The provider must be safe to render on the server; avoid reading `window`, `localStorage`, or `matchMedia` during render.
- Theme switching must not flash the wrong theme on first paint. Persist the choice and apply it before hydration where the framework supports it.
- Nested providers are a warning sign: two theme roots usually mean two libraries, two token systems, or an embedded widget with its own styles.
- A provider is not a security or authorization boundary; never put secrets or privileged data in theme context.

## Composition ladder

Prefer the least powerful pattern that removes real duplication:

1. **Children** for content and layout.
2. **Compound subcomponents** when parts share state and keyboard behavior.
3. **Named slots or render props** when the caller must control a region.
4. **`asChild` or `as`** when a primitive must adopt another element's semantics.
5. **Vendor slot/component overrides** when a supported extension point exists.
6. **Fork** only with an owner, a patch log, and an exit plan.

Each step down the ladder increases coupling and the cost of the next upgrade.

## Escape-hatch policy

| Hatch | Allow when | Require |
|---|---|---|
| `asChild` / `as` | The rendered element must change semantics or compose two primitives | A focusable, correct element; props spread; ref forwarded |
| `components` / `slots` override | A supported extension point covers the need | Wrapper-level abstraction, not scattered call sites |
| `sx` / style prop | A local, token-based adjustment is needed | Tokens only; no raw palette or magic numbers |
| `unstable_*` API | No stable equivalent exists and the risk is accepted | Named owner, version pin, removal date |
| Direct DOM query or CSS override | Never as the primary strategy | Document why, scope it, test the next upgrade |
| Fork | Upstream is unresponsive and the bug is blocking | Patch log, security watch, quarterly review |

An escape hatch without an owner becomes permanent. Record every approved hatch in the wrapper documentation.

## Styling isolation

- Prefer the library's documented theming surface over specificity wars.
- Use cascade layers or a documented order when project CSS and library CSS compete.
- Scope global resets; a reset that changes heading or list styles can break library internals.
- Portals render outside the component's DOM subtree. Theme and direction context must still reach them; verify with a real overlay.
- Check z-index as a system, not per component. A modal, popover, tooltip, and toast need a documented order.
- RTL and logical properties are part of the theme, not a later patch.

## Wrapper contract checklist

- Project-owned prop names and types; vendor types do not appear in public props.
- Required accessible name or label path is explicit.
- Forwards `className`, `style`, `id`, `aria-*`, and `data-*` deliberately.
- Forwards or merges refs where the underlying control needs them.
- Maps variants to semantic tokens, not raw colors.
- Documents controlled and uncontrolled behavior if both exist.
- Declares which vendor props are intentionally unsupported.
- Has a contract test for the rendered role, name, and keyboard path.

## Sources

- Radix Primitives, *Composition* — `asChild`, prop spreading, ref forwarding; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/guides/composition
- Headless UI, *Dialog* — portal, title/description association, controlled state; accessed 2026-12-08: https://headlessui.com/react/dialog
- Chakra UI, *Next.js App* — Provider composition and streaming style registry; accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- W3C WAI, *ARIA Authoring Practices Guide* — roles, names, keyboard patterns; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/
