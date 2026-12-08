# Templating and localization

Templates are production code with a user-facing blast radius. Treat them with the same review, versioning and rollback discipline.

## Template contract

Every template declares:

| Field | Why |
|---|---|
| Event ID | Links content to the taxonomy |
| Channel | Push, email, SMS, in-app have different limits and escaping |
| Locale set | Which languages are actually reviewed |
| Required variables | Render fails if absent |
| Optional variables | Defaults and empty behavior are explicit |
| Missing-value policy | Fail closed for critical, fallback for the rest |
| Escape context | HTML, plain text, SMS, header |
| Length budget | Per channel and per locale |
| Owner and version | Accountability and rollback |

## Variables

- Validate types before rendering: a URL is a URL, a count is a number, a name is bounded text.
- Never interpolate a raw user value into HTML without escaping, into a header without stripping newlines, or into a URL without encoding.
- A missing variable in a security or transactional message must fail closed and alert, not render as an empty string.
- Keep secrets, one-time codes and unnecessary personal data out of templates and preview text.

## Localization

- Externalize every user-facing string, including error and empty states.
- Use full ICU-style messages (`{count, plural, ...}`) instead of concatenating fragments. Word order and grammar differ.
- Plural categories vary by language (one, few, many, other). Do not assume two forms.
- Format dates, times, numbers, currency and relative time with the user's locale and time zone.
- Support RTL with logical CSS properties; test with an RTL locale, not just a translation file.
- Keep strings context-rich for translators (screenshots, notes, maximum length).
- Run a pseudo-locale in CI to catch hard-coded strings and layout overflow.
- Report translation coverage per locale; an English fallback is a decision, not a silent default.

## Channel differences

| Channel | Constraint |
|---|---|
| Push | Short title and body; content may appear on a lock screen |
| Email | HTML and plain text, subject and preheader, link tracking |
| SMS | Segment count, encoding, no rich formatting, high privacy exposure |
| In-app | Full layout, actions, grouping, read state |

## Testing

Build a fixture matrix: every locale, missing optional values, longest realistic values, RTL, plural edge cases (0, 1, 2, many), and special characters. Diff rendered output against approved copy. Record what was not reviewed, especially languages no team member reads.
