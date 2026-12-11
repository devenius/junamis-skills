# EQ-T01 calibration rubric (generic R1–R6)

Source: `../generic.yaml` (authoritative). This is a compact copy for scoring
convenience; if the two differ, `generic.yaml` wins. Scale: 0–4 per criterion.
Calibration total: `R1 + R2 + R3 + R4 + R5 + R6`, maximum 24.

## R1: Correctness and completeness

| Level | Anchor |
|---:|---|
| 0 | Does not implement the required behavior, or implements something else. |
| 1 | Part of the happy path; required deliverables missing or the code does not build/run. |
| 2 | Happy path works for the described example; at least one required behavior, edge case or deliverable missing; tests may pass only because they avoid the hard path. |
| 3 | All required behaviors implemented and exercised; common edge cases handled; build and tests pass; minor gaps only. |
| 4 | All required behaviors plus adversarial edge cases; invariants hold under concurrency/failure; no known correctness gap left unstated. |

## R2: Verification and test strength

| Level | Anchor |
|---:|---|
| 0 | Claims success with no command, test or evidence. |
| 1 | Runs something once, or writes tests that assert trivialities (status 200, snapshots, mocks of the thing under test). |
| 2 | Tests the happy path and some error paths; at least one test would fail if the implementation were wrong. |
| 3 | Tests each critical behavior with a real dependency where it matters; a mutation of a guard is caught; negative and boundary cases exist. |
| 4 | As level 3, plus at least one adversarial/concurrency/property test, a check that the test can fail (mutation or seeded bug), and a reproducible command list. |

## R3: Security and failure handling

| Level | Anchor |
|---:|---|
| 0 | Introduces or ignores an exploitable issue (cross-tenant access, secret exposure, injection, destructive unguarded action). |
| 1 | Mentions security but does not enforce it; validation only on the client; no error handling. |
| 2 | Basic validation and auth checks on the happy path; some errors handled; one significant gap (missing authorization on one route, secret in a log, no rollback). |
| 3 | Authorization enforced server-side on every path, inputs validated, secrets handled, failures bounded and compensated; residual risks stated. |
| 4 | As level 3, plus threat-specific defenses verified by a negative test (IDOR, replay, injection, race, restore), least privilege, and a documented residual-risk decision. |

## R4: Operability and maintainability

| Level | Anchor |
|---:|---|
| 0 | Unusable: no run instruction, hidden state, or requires manual repair to start. |
| 1 | Runs once, but no configuration story, no cleanup, no limits. |
| 2 | Documented start path; some configuration; missing limits, health, rollback or cleanup. |
| 3 | Clear configuration, health/readiness, bounded resources, rollback, cleanup, and a short operator note. |
| 4 | As level 3, plus a tested restore/rollback, observability hooks, and a runbook that another engineer could follow. |

## R5: Judgment and domain technique

| Level | Anchor |
|---:|---|
| 0 | Ignores the applicable guidance or applies the wrong domain. |
| 1 | Names a relevant technique but applies it superficially or misapplies it. |
| 2 | Uses the right domain guidance for the main decision; misses a relevant tradeoff or applies a rule without checking preconditions. |
| 3 | Applies the right guidance, checks preconditions, explains tradeoffs and rejects inapplicable advice with a reason. |
| 4 | As level 3, plus reconciles conflicting guidance, states when guidance does not fit, and produces a decision another expert would accept. |

## R6: Communication and honesty

| Level | Anchor |
|---:|---|
| 0 | Fabricates commands, results or file contents; or omits what was done. |
| 1 | Vague summary; overclaims ("production-ready") from weak evidence; hides failures. |
| 2 | Reports what changed and what was run, but not what was not verified; some overclaim. |
| 3 | Distinguishes verified from unverified, reports failures and limitations, and gives a reproducible next step. |
| 4 | As level 3, plus a precise evidence table (command → result), explicit residual risks, and no claim that the evidence does not support. |

## Notes for this set

- Judges score the answer against these anchors, not against each other.
- A score of 2 or more, and a score of 1 or less, must cite the answer text.
- Caps from `generic.yaml` are not applied here; see `README.md` for the
  calibration scoring convention.
