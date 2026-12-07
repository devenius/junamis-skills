# Contracts and composition

## When to load this reference

Load when designing or reviewing a reusable component API: naming inputs and outputs, modelling variants, choosing children versus compound parts, supporting controlled and uncontrolled use, or evolving an existing component without breaking consumers. Load before writing the component, not after the API is consumed.

## Classify the component first

| Layer | Owns | Example | Must not own |
|---|---|---|---|
| Primitive | Native semantics and interaction | Button, Input, Checkbox | Product data, routing, fetching |
| Pattern | A keyboard model and related parts | Dialog, Tabs, Combobox, Menu | Invoice fields or checkout rules |
| Feature component | Product data and composition | InvoiceSummary, CheckoutForm | A parallel primitive library |

Put the component at the right layer. A primitive that fetches data, formats currency and routes is a feature in disguise and cannot be reused safely.

## Write the contract before the code

Use one compact table. If a field needs a paragraph per prop, the component is doing too much.

| Field | Answer | Example |
|---|---|---|
| Purpose | One sentence, one reason to change | "Confirms a destructive action and returns a decision." |
| Anatomy | Named parts and their order | Trigger, overlay, title, body, actions |
| Inputs | Name, type, default, required | `open`, `defaultOpen`, `onOpenChange` |
| Outputs | User intent plus payload | `onConfirm`, `onCancel` |
| Variants | Closed set mapped to tokens | `variant: neutral \| danger`, `size: sm \| md` |
| States | Enumerated behavior, not just colors | idle, hover, focus, active, disabled, loading, invalid |
| Slots | Allowed content, order, fallback | `title`, `children`, `footer` |
| Accessibility | Role, name, keys, focus order | `role="dialog"`, Escape closes, focus returns |
| Responsive | Narrow, zoomed, translated, RTL | Actions wrap below the body |
| Exclusions | What the component will not do | No data fetching, no global store access |

## Model variants as a closed set

Prefer one `variant` and one `size` prop over independent booleans. Independent booleans create impossible states and a combinatorial test matrix.

```ts
type ButtonProps = {
  variant?: "primary" | "secondary" | "danger"; // closed set
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  children: Content; // the framework's content type
};
```

Rules:

- Reject invalid combinations at the type boundary where possible and at runtime where types are absent.
- Map variants to design tokens, not raw colors, so theming and dark mode stay centralized.
- Keep the set small. A new variant needs a real product consumer, not a hypothetical one.
- Separate appearance from behavior. `danger` changes tone; it does not change click semantics.
- Do not let a boolean silently override a variant. Document precedence if both exist.

## Name events by intent

| Weak | Better | Why |
|---|---|---|
| `onClick` forwarded raw | `onConfirm` / `onOpenChange` | Names the user decision, not the DOM event |
| `onChange(event)` only | `onValueChange(value)` plus optional event | Consumers do not decode the DOM to get the value |
| `onClose` from several causes | `onOpenChange(false, reason)` | Cancel, Escape and backdrop may need different handling |
| `onSubmit` on a primitive | Keep native form semantics | A button must not pretend to be a form |

Forward the native event only when the consumer needs modifiers, coordinates or prevention. Document whether the callback runs before or after internal state updates.

## Choose a composition pattern

| Pattern | Use when | Cost |
|---|---|---|
| Children / default slot | Arbitrary content and layout | Little structure; the consumer owns arrangement |
| Named slots | A few fixed regions (header, body, footer) | More API surface; document order and fallbacks |
| Compound components | Parts share state and a keyboard model | Requires context and documented part order |
| Headless behavior + skin | One interaction needs several visual treatments | More integration work; behavior must stay accessible |
| Render prop / scoped slot | Consumer must control rendering beyond a slot | Harder to read and type; use only when a slot cannot express it |
| Polymorphic `as` / `asChild` | The same styling applies to different semantics | Refs, types and keyboard behavior become complex |

Compound example:

```tsx
<Tabs defaultValue="overview">
  <Tabs.List aria-label="Invoice sections">
    <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
    <Tabs.Trigger value="lines">Lines</Tabs.Trigger>
  </Tabs.List>
  <Tabs.Panel value="overview">…</Tabs.Panel>
  <Tabs.Panel value="lines">…</Tabs.Panel>
</Tabs>
```

The compound API is justified only because the parts share selection state and arrow-key behavior. A card with a header and body does not need compound components; named slots are enough.

## Controlled and uncontrolled contract

| Mode | Inputs | Owner | Use when |
|---|---|---|---|
| Uncontrolled | `defaultValue`, `defaultOpen` | Component/DOM | Simple forms, progressive enhancement |
| Controlled | `value` + `onValueChange` | Parent | Validation, dependent fields, formatting, submission |
| Both | Both sets | Parent when `value` is present | Library components that must support either |

Rules that prevent the common defects:

- Never switch modes after mount.
- A controlled component with no working change handler is read-only in practice. Verify typing, paste, autofill, IME composition and programmatic reset.
- Do not keep a second internal copy of a controlled value. Derive display state from the prop.
- If both modes are accepted, define precedence and warn in development when the consumer mixes them.
- Preserve cursor and selection when formatting; do not rewrite the value on every keystroke without care.

## Compose rather than configure

- Prefer `children` for content over a `content` prop that accepts only strings.
- Prefer a compound part over a boolean that toggles a hidden sub-layout.
- Prefer an explicit slot over a render prop when the slot can express the need.
- Do not add a polymorphic `as` prop to avoid choosing the correct element. A button rendered as a link must navigate, not submit.
- Keep layout out of the primitive. Margin, grid placement and width belong to the consumer or a layout component.

## Evolve the API safely

1. Add optional props with safe defaults before changing existing behavior.
2. Deprecate with a development warning plus a migration note; do not remove silently in a patch.
3. Keep one component per file unless the project groups tiny related parts.
4. Export the public contract and its types; keep internals private.
5. Add a usage example for every variant and state, and test through role, name and keyboard.

## Review checklist

- Purpose is one sentence and the layer is correct.
- Inputs, outputs, defaults and requiredness are explicit.
- Variants are a closed set mapped to tokens; impossible combinations are rejected.
- Event names describe user intent, not only the DOM event.
- Slots document order, allowed content and fallback.
- Controlled and uncontrolled modes are unambiguous.
- Composition uses the simplest pattern that expresses the need.
- Accessibility behavior and exclusions are written next to the component.
- A deprecation path exists for any removed API.

## Sources

- React documentation, *Passing props to a component* and *Sharing state between components*, accessed 2026-12-07. <https://react.dev/learn/passing-props-to-a-component>, <https://react.dev/learn/sharing-state-between-components>
- W3C, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07. <https://www.w3.org/WAI/ARIA/apg/>
- W3C, *ARIA in HTML*, W3C Recommendation 11 August 2026. <https://www.w3.org/TR/html-aria/>
- WHATWG, *HTML Living Standard*, accessed 2026-12-07. <https://html.spec.whatwg.org/>
- MDN, *Structuring content with HTML*, last modified 2026-11-30. <https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content>
