# Consistency and content

Load this when auditing whether a product behaves and speaks the same way across surfaces, or judging copy clarity.

## Consistency layers

| Layer | Question | Evidence |
|---|---|---|
| Internal | Do the same things look and behave the same within the product? | Screen comparison |
| Design system | Are documented tokens and components used, or one-offs? | Token and component inventory |
| Platform | Does it follow OS and browser conventions? | Platform guidelines |
| Language | Is one concept one word everywhere? | Copy inventory |
| Interaction | Does the same gesture do the same thing? | Flow walkthrough |

Inconsistencies are not all equal: one that misleads a user is a defect; one that merely differs in polish is low severity.

## Terminology audit

- Build a glossary of core terms and their definitions.
- Search the interface for synonyms used for the same concept (for example "delete", "remove", "discard").
- Decide one canonical term per concept and one verb per action.
- Note where inconsistency changes meaning, not just style.

## Component and pattern audit

- List repeated patterns (buttons, dialogs, forms, empty states).
- Compare their variants across screens.
- Identify patterns reinvented per screen.
- Check that documented exceptions are real exceptions, not drift.

## Visual consistency

- Spacing follows a scale.
- Type uses a defined hierarchy.
- Color comes from tokens with semantic meaning.
- Icons share a family and stroke style.
- Alignment and grid are respected.

Visual issues belong to `ui-ux-design-visual-design` and `ui-ux-design-design-system`; this review notes them and routes them.

## Content clarity

Assess copy on:

- **Clarity:** is the primary task obvious, in plain language?
- **Specificity:** do labels and errors say exactly what they mean?
- **Tone:** consistent, respectful, appropriate to the moment (errors are not cute).
- **Concision:** no filler, no redundant instruction.
- **Actionability:** errors and empty states tell the user what to do.
- **Reading level:** appropriate for the audience.
- **Localization:** survives translation, expansion and RTL.
- **Accuracy:** no stale or contradictory content.

## Microcopy checklist

- Page and section titles describe the content.
- Buttons use a specific verb, not "OK" or "Submit" everywhere.
- Links make sense out of context.
- Empty states explain and offer a next step.
- Error messages say what happened, why, and what to do.
- Confirmation dialogs name the object and the consequence.
- Loading and success messages are honest.

## Inclusivity

- Language is neutral and avoids assumptions about ability, gender, age or culture.
- Idioms and humor survive translation or are avoided.
- Instructions do not assume a mouse, a fast connection or perfect vision.

## Reporting

Group consistency findings by pattern, not by screen, so one fix addresses all occurrences. Pair content findings with the exact before/after copy.
