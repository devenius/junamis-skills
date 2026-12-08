# Components and naming

## When to load this reference

Load when deciding what is a primitive versus a component, designing a variant matrix, or settling a naming convention that must stay consistent across design and code.

## Primitive versus component

| Concept | Definition | Owns | Example |
|---|---|---|---|
| Primitive | Single-purpose building block with no product meaning | Appearance, states, a11y contract | `button`, `input`, `icon`, `badge` |
| Component | Composes primitives into a product concept | Layout, data, behavior | `search-field`, `pagination`, `data-card` |
| Pattern / block | Reusable product section | Composition and content rules | `empty-state`, `auth-form` |

Rules:

- A component composes primitives; it does not fork them to get one look.
- A primitive has no product-specific copy or data.
- If two "components" differ only in color, they are variants of one component, not two.

## Variant matrix

Model variants as a small set of orthogonal axes, in a fixed order:

| Axis | Examples | Notes |
|---|---|---|
| Intent | primary, secondary, ghost, danger | Changes emphasis or meaning |
| Size | sm, md, lg | Changes density, not semantics |
| Tone | neutral, accent, success, warning, danger | Changes color meaning |
| State | default, hover, focus-visible, active, disabled, loading, selected | Every interactive component needs these |

Guidance:

- Every state in the matrix must be designed, including `focus-visible`, `disabled` and `loading`. A missing state is a bug.
- Disabled is not a substitute for validation. Prefer an explanatory error state where the user can act.
- Do not multiply axes: if `size` and `tone` never interact, keep them independent; if they do, document the combinations that are valid.
- Reject a variant that exists only because one team wanted a color. That is a token override, not a new variant.
- Keep the number of variants small enough to test. A matrix of 3 intents x 3 sizes x 4 tones x 7 states is 252 combinations; state which are actually supported.

## Naming

- One name in design and code. If the design file says "Secondary / Small", the code should expose the same words.
- Name by role and intent, not by appearance or author: `danger`, not `red` or `teamX`.
- Use the same casing and separator everywhere; do not mix `ButtonPrimary` and `button-primary`.
- Slots and parts get stable names (`leadingIcon`, `trailingIcon`, `label`, `helperText`) so composition is predictable.
- Boolean props read as states: `isLoading`, `isDisabled`, `hasError`.

## Documentation per component

Each component page should contain:

1. Intent and when to use it.
2. When not to use it, with the alternative.
3. Anatomy and slots.
4. Variant table with a visual for each supported combination.
5. States, including focus, disabled and error.
6. Content guidance: label length, tone, capitalization.
7. Accessibility notes: role, name, keyboard model, announcements.
8. Do/don't examples with the reason.
9. Tokens consumed.
10. Owner and change history.

## Primitives versus ad-hoc UI

When a team builds a one-off control, ask:

- Does an existing primitive cover the need with tokens or composition?
- Is this genuinely new behavior, or a new look?
- If it is new, should it live in the system or in the product?

New behavior belongs in the system; a one-product look belongs in product code using system tokens. Document the decision either way.

## Checklist

- [ ] Primitive/component/pattern boundary is documented.
- [ ] Variant axes are orthogonal and the supported combinations are listed.
- [ ] Every state is designed and testable, including focus, disabled and error.
- [ ] One name is used in design and code.
- [ ] Each component page has intent, usage, anatomy, states, a11y and do/don't.
