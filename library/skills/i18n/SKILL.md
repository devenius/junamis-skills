---
name: i18n
version: "1.0.0"
idempotent: false
description: Use when a UI needs localization, translation keys, locale routing, pluralization, or right-to-left support. Keeps source strings and layout behavior consistent with the existing app.
---

# i18n

Use when a UI needs localization, translation keys, locale routing, pluralization, or right-to-left support. Keeps source strings and layout behavior consistent with the existing app.

## Steps

1. Detect the existing i18n library and message format.
2. Extract user-facing strings into the project catalog.
3. Handle pluralization, dates, numbers, and interpolation.
4. Check locale routing, fallbacks, and right-to-left layout.
5. Run the existing checks and report missing translations.

## Rules

- Do not concatenate translated fragments.
- Do not hardcode a locale in a shared component.
- Keep keys stable and descriptive.
- Do not translate code, identifiers, or log messages.

## Finish

```yaml
agent: i18n
job: i18n task
status: complete
artifacts: []
findings: []
decisions_owed: []
next: orchestrator
```
