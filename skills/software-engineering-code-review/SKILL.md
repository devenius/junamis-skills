---
name: software-engineering-code-review
description: "Review a diff or branch for correctness before merge, producing evidence-backed findings ranked by severity. Use when an existing change needs an independent correctness review covering behavior regressions, error handling, missing tests, API compatibility, and unintended scope. The review is read-only: findings are reported and the code is never edited."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-engineering
  category: foundation
  kind: capability
---

# Software engineering: code review

## Purpose and activation

Assess whether a change does what it claims, without breaking what already worked. The output is a ranked list of findings with file and line evidence, a verdict, and an explicit statement of what was not verified. The reviewer is read-only.

Activate when:

- A pull request, branch, commit range, or patch needs a correctness review before merge.
- The user asks "is this safe to ship", "review this change", or "what could break".
- A change touches behavior, error handling, data shape, or a public contract and needs an independent read.
- A previous review needs a second pass after substantial revisions.

This skill is correctness-first. It flags security, performance, and operational risks with evidence, but deep security or performance work belongs to the specialists named below.

## When not to use

- Security assessment, threat modeling, or exploit analysis belongs to the `security` family and `security-auditing`; this review flags and hands off.
- Performance profiling and optimization belong to `performance-profiling` (planned) and `performance-optimization` (planned).
- Style, formatting, and lint nits belong to the project's formatter and linter, not to a review comment.
- Architecture and boundary decisions belong to `software-architecture`.
- Authoring the fix belongs to `software-engineering-implementation` (planned); a reviewer who starts editing loses independence.
- Dependency advisory triage and lockfile upgrades belong to `software-engineering-dependency-management`.

## Project discovery

Before reading the diff:

1. **Intent**: the issue, brief, or acceptance criteria; what the author says changed and why.
2. **Range**: base and head refs, commit list, and total diff size. If it is too large to review in one pass, ask for a split.
3. **Checks**: the project's test, type-check, lint, and build commands; current CI status; which checks are required.
4. **Context**: the surrounding code for each changed hunk, not only the diff lines.
5. **Contracts**: public API, schemas, events, config keys, migrations, and anything consumed outside the repository.
6. **Risk areas**: authentication, authorization, money, personal data, concurrency, migrations, and irreversible operations.
7. **Conventions**: project instruction files, error and logging conventions, and review policy.

If the intent is unclear, ask before reviewing. A review against the wrong intent produces confident but useless findings.

## Workflow

1. **Restate the change.** One paragraph: what it does, where, and the claimed behavior. Correct the restatement if the diff does not match the description.
2. **Read the whole diff first.** Do not comment while reading the first time; build a model of the change.
3. **Read the surrounding code** for each hunk. A line can be correct in isolation and wrong in context.
4. **Run the existing checks read-only.** Record the commands and results. Never modify tests or configuration to get a green run; if a check cannot run, mark it not run.
5. **Examine each hunk** against the checklist below. For every suspected problem, verify it before writing it down: re-read the call path, trace the input, or reproduce the logic.
6. **Rank findings by severity** using the definitions in `references/severity-and-findings.md`. Severity reflects impact and likelihood, not reviewer annoyance.
7. **Write each finding** with location, observed behavior, why it matters, the smallest correct fix, and evidence.
8. **State the verdict** and the unverified areas. Stop. Do not fix.

### Hunk checklist

**Behavior**

- Does the change match the stated intent, and only the stated intent?
- Are defaults, ordering, and boundary conditions preserved or intentionally changed?
- Are empty, null, zero, negative, maximum, and malformed inputs handled?
- Do error paths still produce the documented type, message, and status?
- Is there an off-by-one, a wrong operator, or an inverted condition?

**Contracts**

- Do public functions, routes, events, schemas, and config keys keep their shape?
- Are serialized fields, nullability, and formats unchanged?
- Is a migration reversible, and does it work with the previous application version during rollout?

**Resources and state**

- Are files, connections, locks, and subscriptions released on every path?
- Can a retry duplicate an effect? Is the operation idempotent where it must be?
- Is shared mutable state accessed safely, and is cancellation propagated?

**Tests**

- Does a test exercise the changed behavior, including the failure path?
- Would the test fail if the change were reverted? If not, it proves nothing.
- Are tests asserting implementation details that make safe refactors brittle?

**Security and data**

- Is input validated at the trust boundary?
- Is authorization checked on the new path, not only the old one?
- Are secrets, tokens, or personal data written to logs, errors, fixtures, or URLs?
- Does the change widen permissions, disable a check, or add an unvetted dependency?

**Operations**

- Is there a rollout and rollback for schema, config, or infrastructure changes?
- Will a failure be visible in logs, metrics, or alerts?
- Does the change alter startup order, health checks, or resource limits?

**Scope and maintainability**

- Are there unrelated edits, debug leftovers, commented-out code, or dead branches?
- Is generated or vendored code edited by hand?
- Is a new abstraction justified by more than one use, or does it duplicate an existing one?
- Are names and comments accurate after the change?

## Correctness, security and operations

- **Correctness** is the primary lens. A green suite does not excuse an untested edge case; say what is untested.
- **Security**: flag missing validation, authorization gaps, injection paths, secret exposure, and unsafe deserialization. Do not run attack traffic, modify data, or attempt exploitation; route deeper analysis to `security-auditing`.
- **Performance**: flag obvious regressions such as repeated queries in a loop, unbounded growth, or synchronous work on a hot path. Measurement belongs to `performance-profiling` (planned).
- **Accessibility**: when the diff changes user-facing markup or interaction, flag missing labels, focus handling, or keyboard paths; deep review belongs to the accessibility skills.
- **Maintainability**: flag duplication of an existing abstraction, misleading names, dead branches, and comments that now contradict the code. Do not block on personal style.
- **Operations**: migrations, flags, rollout order, observability, and rollback are part of correctness for a production change.
- **Version-dependent advice**: framework and language idioms vary by major version. Confirm the discovered version before calling an idiom wrong.

## Failure modes and recovery

| Failure | Consequence | Recovery |
|---|---|---|
| Reviewing style the formatter owns | Noise hides real findings | Drop the comment; run the formatter instead |
| Speculative findings without evidence | Author cannot act; trust drops | Verify the call path or omit the finding |
| Missing the intent | Confident review of the wrong thing | Restate intent first; ask if unclear |
| Rubber-stamping green CI | Regressions merge behind a passing suite | Read the untested paths and the diff itself |
| Reviewing only added lines | Deleted guards and changed context missed | Read removed lines and surrounding code |
| Severity inflation | Everything looks like a blocker | Apply the severity definitions consistently |
| Demanding unrelated refactors | Scope creep and stalled review | Record as a follow-up, not a blocker |
| Commenting on generated files | Wasted effort, wrong fix location | Find the source and review that |
| Reviewing a diff too large to hold | Missed interactions | Ask for a split before reviewing |
| Editing code to "show" a fix | Breaks read-only independence | Describe the fix; do not apply it |

If the diff cannot be reviewed safely (missing context, unavailable checks, unclear intent), report `blocked` with the specific gap instead of guessing.

## Verification and completion criteria

The review is complete when:

- Every changed hunk has been read in context, including removed lines.
- Each finding has a location, observed behavior, impact, smallest fix, and evidence.
- Each finding was verified or explicitly marked as a question.
- The checks that were run are listed with results; unrun checks are named.
- The verdict is one of: approve, approve with comments, or request changes.
- The unverified areas and residual risks are stated.

Read-only proof: the working tree is unchanged by the review, and no test, fixture, or configuration was modified.

Never report that checks passed unless they were run and their output was seen.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `software-engineering` — parent workflow, risk classes, and reporting conventions.
- `security-auditing` — when a finding needs impact analysis, exploitability, or remediation evidence.
- `performance-profiling` (planned) — when a suspected regression needs measurement.
- `testing` (planned) and `testing-regression` (planned) — when the review must judge test strategy or coverage.
- `git` (planned) — for commit ranges, blame context, and safe history inspection.
- `technical-documentation-technical-handoff` — when the review is one step in a larger handoff.

## External recommendations

None. Correctness review depends on the project's intent, contracts, and checks; no reviewed external skill improves on reading the diff against the stated behavior.

## Sources

- `library/skills/review/SKILL.md` version 1.0.0 — read-only rule, severity and evidence requirement, missing-test and scope checks, split-large-diff guidance. Read 2026-12-07.
- `library/SAFETY.md` — read-only exemption and the prohibition on sending attack traffic or modifying data during review. Read 2026-12-07.
- OWASP *Code Review Guide* v2.0 (2017) — security-oriented review questions used in the hunk checklist.
- `docs/composition.md` — canonical home for correctness review and severity. Read 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| `references/review-checklist.md` | Reviewing a large or high-risk diff, or when a structured pass over every concern is needed |
| `references/severity-and-findings.md` | Ranking findings, writing a finding, or deciding the verdict |
