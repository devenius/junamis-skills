# Requirement method

This reference is the working method behind the brief: how to classify statements, write criteria that can fail, separate constraints from criteria, and record assumptions.

## Classification

Every statement about the work gets one label. The label is not decoration; it tells a reader how much to trust the item.

| Label | Meaning | Test |
|---|---|---|
| `stated` | The requester said or wrote it | Quote the source |
| `inferred` | You concluded it from the repository, domain or another stated item | Cite the basis |
| `open` | Not knowable yet, or a choice only the owner can make | Name who can answer |

Rules:

- Do not upgrade `inferred` to `stated` because it feels obvious.
- Do not leave an item unlabelled; unlabelled items read as facts.
- Re-classify when new evidence arrives, and show the change.
- An `open` item with a default is still `open`; the default is not a decision.

## Outcome versus solution

| Request | Type | Why |
|---|---|---|
| "Users can reset a password by email" | Outcome | Observable behavior |
| "Add a Redis queue" | Solution | A way to achieve something |
| "Must keep the existing REST contract" | Constraint | A rule on the solution |
| "Should be fast" | Vague | Needs a measure or a workload |
| "Use the same auth library as the billing service" | Constraint (stated) | Fixed by the requester |

When the requester fixes a solution, record it as a `stated` constraint and keep the underlying outcome visible. If the solution cannot meet the outcome, the brief should show the conflict rather than silently rewriting the goal.

## Acceptance criteria

A good criterion is:

- **Observable.** Someone can see whether it holds without reading the implementation.
- **Testable.** There is a command, test, review step or measurement that would fail if it were missing.
- **Independent.** It does not depend on another criterion passing first.
- **Outcome-level.** It describes behavior, not a file or a library, unless the file is part of the contract.
- **Stable.** It will still make sense after refactoring.

Patterns:

```text
AC-1 (stated): Given an unauthenticated request, when it calls GET /orders, then it receives 401
               and no order data. Evidence: integration test.
AC-2 (stated): Given a user with role viewer, when they open the admin page, then they see a
               forbidden message and no admin actions. Evidence: e2e test + screenshot review.
AC-3 (inferred): Given the existing CLI contract, when --json is omitted, output stays human-readable.
               Basis: README + existing tests. Evidence: snapshot test.
```

Anti-patterns:

| Anti-pattern | Problem | Fix |
|---|---|---|
| "Should be robust" | Cannot fail | Name the failure and expected behavior |
| "Use React" | Solution, not outcome | State the user-visible behavior; keep React as a constraint if fixed |
| "No bugs" | Unfalsifiable | State specific behaviors and error paths |
| "Same as before" | References an unstated baseline | Quote the baseline or link it |
| "Fast" | No measure | Add a workload, metric and threshold, or mark unset |
| "Improve everything" | Not independent | Split into separate criteria |
| Criterion mirrors the code | Locks in today's behavior | Ask what should be true |

## Constraints

Split constraints by strength, and give each a source.

| Tier | Meaning | Example |
|---|---|---|
| `must` | Violating it makes the result unacceptable | Must run on Node 20; no new database |
| `should` | Strong default; deviating needs a stated reason | Prefer the existing test framework |
| `may` | Optional or nice to have | Add a metric if cheap |

Sources are as important as tiers: requester, `package.json` `engines`, CI workflow, license file, security policy, platform limit, or law. A constraint with no source is a preference.

Use uppercase MUST/SHOULD/MAY only when you mean BCP 14 semantics ([RFC 2119](https://www.rfc-editor.org/rfc/rfc2119), clarified by [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)). In ordinary prose, write "must" in lowercase.

## Non-goals

A non-goal is a decision to exclude, not a thing you forgot. Good non-goals are specific and slightly tempting:

- "Does not migrate existing data; a separate task handles backfill."
- "Does not change the public API; no new endpoints."
- "Does not support Windows in this change."
- "Does not fix the unrelated flaky test."

If nobody would have assumed the excluded thing, it is not worth listing.

## Assumption ledger

```markdown
| ID | Assumption | Basis | If wrong | Verify |
|---|---|---|---|---|
| A-1 | The staging DB is disposable | Stated by requester | Destructive test is unsafe | Ask owner |
| A-2 | Node 20 is the production runtime | CI workflow | Advice targets the wrong major | Read deploy config |
```

Prefer checking an assumption over recording it when the check is cheap and read-only. A high-impact assumption that cannot be checked is a stop-and-ask item.

## Brief template

```markdown
# Requirement brief: <title>

Status: draft | accepted
Owner: <who decides>
Source request: "<quote>"

## Outcome
<one paragraph, no solution>

## Acceptance criteria
| ID | Label | Criterion | Evidence |
|---|---|---|---|
| AC-1 | stated | ... | ... |

## Constraints
| ID | Tier | Constraint | Source |
|---|---|---|---|

## Non-goals
- ...

## Assumptions
| ID | Assumption | Basis | If wrong | Verify |
|---|---|---|---|---|

## Open questions
| ID | Question | Impact | Options | Default | Blocking | Owner |
|---|---|---|---|---|---|---|

## Accepted by
<name, date, what changed>
```

## Review checklist

- Could an independent engineer implement from this brief?
- Can each criterion fail?
- Is every constraint sourced, and every inference labelled?
- Are the non-goals real decisions?
- Does each open question have an owner and a blocking flag?
- Did the owner actually accept it?
