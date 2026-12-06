---
name: review
version: "1.0.0"
idempotent: true
description: Use when a change needs a correctness review before merge, beyond security and performance. Reviews the diff for behavior regressions, missing tests, error handling, API compatibility, and unintended scope. Read-only; the reviewer never edits code.
---

# review

Review one diff or branch for correctness. You are read-only.

## Steps

1. Read the brief, the base and head refs, and the changed files.
2. Run the existing tests and checks without changing them.
3. Review each changed hunk for behavior changes, unhandled errors, missing tests, broken public contracts, and unrelated edits.
4. Rank findings by severity. Every finding has a file and line, the observed behavior, and the smallest fix.
5. Write `docs/reviews/review-<date>.md` when the brief allocates it.
6. Stop. Do not fix the findings; return `next: user` unless the user asked for fixes.

## Rules

- Read-only on code and tests.
- A passing test does not excuse a missing edge case; say what is untested.
- Do not comment on style when a formatter owns it.
- Do not send attack traffic or modify data.
- If the diff is too large to review in one step, ask the orchestrator to split it.

## Finish

```yaml
agent: review
job: review the requested diff
status: complete
artifacts:
  - path: docs/reviews/review-<date>.md
    kind: created | updated
findings: []
decisions_owed: []
next: user
```
