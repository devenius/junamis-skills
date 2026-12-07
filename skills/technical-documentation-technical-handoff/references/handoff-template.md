# Handoff template

## When to load this reference

Load when writing a handoff and you need a concrete section layout, or when reviewing one for missing evidence and an ambiguous next step.

## Template

```markdown
# Handoff: <short task name>

Updated: <YYYY-MM-DD HH:MM TZ>
Author: <name or role>
Repository: <path or URL>
Branch: <branch>
Commit: <full or unambiguous SHA>
Status: in progress | blocked | ready for review | done

## Goal

<One sentence. The outcome, not the activity.>

## Current state

- Done: <what changed, with paths and commit SHAs>
- In progress: <what is partially applied and where it stops>
- Not started: <what remains>

## Evidence

- `<command>` → <result, exit status, date>
- <test suite or CI run> → <passed/failed/skipped, link or identifier>
- <review or issue> → <current state, link>

## Decisions in force

- <Decision> — <link to record or one-line reason>. Do not reopen without <owner>.
- None.

## Limitations and unverified work

- <Known broken behavior, assumption, skipped environment or untested path>.

## Open questions

- <Question> — needs <person or role>.

## Next step

Action: <one concrete action>
Owner: <person, role or skill>
Expected result: <observable outcome>
Stop when: <condition>

## Do not

- <What a fresh reader would otherwise repeat, reopen or break>.
```

## Filled example

Illustrative only: the paths, commit and test results are placeholders.

```markdown
# Handoff: pagination fix for the audit log

Updated: 2026-12-07 16:40 UTC
Author: backend pairing session
Branch: fix/audit-pagination
Commit: 4f2a9c1
Status: in progress

## Goal

The audit log returns the correct page when rows are inserted during browsing.

## Current state

- Done: cursor encoding in `src/audit/cursor.ts`; unit tests in `test/audit-cursor.test.js`; commit `4f2a9c1`.
- In progress: repository query in `src/audit/repository.ts` still uses offset pagination.
- Not started: API contract note and changelog entry.

## Evidence

- `pnpm test test/audit-cursor.test.js` → 12 passed, 0 failed, 2026-12-07.
- `pnpm test test/audit-repository.test.js` → 2 failed: duplicate row on insert, 2026-12-07.
- CI run 1841 → failed at the same two tests.

## Decisions in force

- Keep the public response shape unchanged; add the cursor as an opaque string. Reason: clients cannot migrate this release. Owner: API review.

## Limitations and unverified work

- Not tested against PostgreSQL 13, the oldest supported version.
- The cursor is not yet validated for tampering; security review has not run.

## Open questions

- May we change the default page size from 50 to 25? Needs product owner.

## Next step

Action: replace the offset query with keyset pagination on `(created_at, id)`.
Owner: backend contributor.
Expected result: `test/audit-repository.test.js` passes and a manual insert during paging does not duplicate rows.
Stop when: both repository tests pass and the cursor tamper test is written.

## Do not

- Do not change the response JSON field names.
- Do not squash commits; the pairing history is intentional.
```

## Writing rules

- Put the next action at a predictable place; do not bury it in prose.
- Use a commit SHA, not a moving branch, for anything that must be reproducible.
- State failures plainly. A handoff that hides a red test costs the next reader hours.
- Keep the file under roughly 80 lines. Move long logs to a link.
- Never paste environment values. Name the variable.
- Mark the handoff stale when a newer one supersedes it; do not keep two live copies.

## Review checklist

- Goal is one sentence and outcome-shaped.
- State names files or commits, not just areas.
- Evidence includes commands and results.
- Limitations are explicit, including checks that did not run.
- One next action with owner and expected result.
- No secrets, tokens or customer data.
- Reader can summarize it in five lines.

## Sources

- Repository handoff contract, schema version 1, reviewed 2026-12.
- Git documentation, https://git-scm.com/doc, checked 2026-12.
