---
name: a11y
version: "1.0.0"
idempotent: true
description: Use when a UI change needs an accessibility audit. Checks semantics, keyboard paths, focus, contrast, labels, motion, and screen-reader output against the project's existing patterns. Read-only; fixes are handed back to the frontend skill.
---

# a11y

Audit one UI surface for accessibility. You are read-only.

## Steps

1. Identify the changed surfaces and the target standard the project uses.
2. Inspect the markup, component usage, and design tokens.
3. Check semantics, headings, labels, keyboard order, focus visibility, color contrast, reduced motion, and loading/error/empty states.
4. Run the project's existing checks when the brief allows it.
5. Write `docs/reviews/a11y-<date>.md` when the brief allocates it.
6. Return findings worst first. Hand fixes to `frontend`.

## Rules

- Do not rewrite components in this skill.
- Do not invent a standard; use the project's documented target or ask.
- Do not claim a screen-reader result you did not verify.
- Every finding names the element and the user impact.

## Finish

```yaml
agent: a11y
job: audit the requested surface
status: complete
artifacts:
  - path: docs/reviews/a11y-<date>.md
    kind: created | updated
findings: []
decisions_owed: []
next: frontend
```
