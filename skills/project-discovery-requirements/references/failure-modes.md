# Failure modes

Requirement work fails quietly: a guess looks like a fact, a criterion looks testable, and scope grows one reasonable addition at a time. These are the patterns to catch.

## Capture failures

| Failure | Symptom | Cause | Recovery |
|---|---|---|---|
| Paraphrased into a solution | The brief names files or libraries instead of outcomes | Jumping to implementation | Rewrite as observable behavior; keep the solution as a suggestion |
| Inference presented as fact | "The user wants X" with no basis | No classification step | Label `inferred`, cite evidence, or move to `open` |
| Requester's words lost | The original request is not quoted | Summary replaced the source | Restore the quote and diff the brief against it |
| Current behavior mistaken for requirement | Criteria describe what the code does today | Reading code before asking what should be true | Ask what should hold; mark current behavior separately |
| Single stakeholder | One voice treated as the whole requirement | No owner identified | Name the decision owner and other affected parties |
| Missing policy | Error, retry, deletion or retention behavior unstated | Only the happy path captured | Ask; or record an explicit default |

## Criterion failures

| Failure | Symptom | Recovery |
|---|---|---|
| Unfalsifiable | "Robust", "clean", "fast", "works" | Name the failure and expected behavior, or add a measure |
| Compound | One criterion with three "and"s | Split into independent criteria |
| Implementation-locked | Criterion names a function or file | Restate as behavior unless it is a contract |
| Duplicated | Two criteria test the same thing | Merge or drop one |
| Orphan | Criterion no evidence can satisfy | Add evidence or remove it |
| Non-deterministic | Flaky test is the only evidence | Define the workload, seed or tolerance |
| Hidden dependency | Criterion only passes after another | Order them or make each independent |

## Constraint failures

| Failure | Symptom | Recovery |
|---|---|---|
| Preference dressed as must | Everything is `must` | Require a source and a consequence for each `must` |
| Constraint with no source | "We always use X" | Cite the requester, file or policy; else demote to `should` |
| Constraint ignored | The plan violates a manifest or CI rule | Re-read the repository constraints before planning |
| Version assumed | Advice targets a runtime the project does not use | Cite the discovered version |
| License or policy skipped | A dependency or contribution rule is missed | Check the license and contribution files explicitly |

## Scope failures

| Failure | Symptom | Recovery |
|---|---|---|
| Kitchen sink | Every adjacent improvement included | Write non-goals; split deliverables |
| Non-goal disguised question | An undecided item is listed as excluded | Move it to open questions with an owner |
| Silent scope growth | "Also" appears mid-change | Re-open the brief; require acceptance for the addition |
| Premature split | Two deliverables that must ship together | Merge if criteria are coupled |

## Ambiguity failures

| Failure | Symptom | Recovery |
|---|---|---|
| Default smuggled in | A guess is implemented without a record | Record default, basis and revisit trigger |
| Blocking item deferred | Work proceeds on an irreversible choice | Stop, present options and a default, ask |
| Question dump | Twenty low-value questions | Rank by impact and reversibility; ask only blocking ones |
| Silence treated as consent | No answer, so the default becomes "agreed" | Keep it a default, not an accepted requirement |
| Repository question asked | The answer was in a manifest | Search the repository first |

## Process failures

| Failure | Symptom | Recovery |
|---|---|---|
| Agreement assumed | Brief written, never accepted | Get explicit acceptance and record it |
| No version of the brief | Edits overwrite each other | Keep status and a change record |
| Security constraint missed | Auth, secrets or data retention absent | Add an explicit security pass |
| Unverified completion | "Done" without evidence | Tie each criterion to a check |
| Production used for clarification | A live system was probed to learn behavior | Stop; use staging or read-only artifacts |

## Reporting blocked work

When the brief cannot be completed:

```markdown
Blocked: <what is unresolved>
Why: <missing access, decision or evidence>
Options: <a, b, c with trade-offs>
Default if forced: <choice and why>
Owner: <who can decide>
```

Never fill a gap with a confident-sounding requirement. A labelled unknown is more useful than an invented certainty.
