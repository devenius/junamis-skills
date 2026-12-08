# Method: sizing, acceptance tests, conventions, and reporting

Load this when you are planning an increment or deciding whether a change is small enough.

## Sizing by blast radius

Line count is a poor proxy. Ask instead: what can break, and how hard is it to undo?

| Size | Signals | Default treatment |
|---|---|---|
| Small | One concern, one module, reversible, tests exist | One increment, focused verification |
| Medium | Several files, one public boundary, partial coverage | Two to four increments, verify each, full suite at the end |
| Large | Multiple boundaries, schema or API change, weak coverage | Split, confirm the first slice, add characterization first |
| Unbounded | Repository-wide rename, rewrite, framework migration | Write a staged plan; never attempt in one pass |

Rules of thumb:

- Above roughly ten files, or more than one public boundary, split and confirm the first slice.
- If you cannot describe the change in one sentence, it is more than one change.
- If review would need more than one sitting, split before starting.
- Behavior-preserving work is refactoring; behavior-changing work is implementation. Do not blend them.

## Deriving acceptance tests

Turn each acceptance criterion into an observable check.

1. Write the criterion as a concrete input and expected output.
2. Choose the lowest test level that can observe it (unit, integration, end-to-end).
3. Run it against the current code and confirm it fails for the right reason.
4. Implement until it passes, then keep it green.
5. Add the boundary and failure cases the criterion implies.

When test-first is impractical, say why and choose another observable proof: a recorded manual run with inputs and output, a golden file, or a migration dry run. "No test" is acceptable only with a stated reason and an alternative.

### Characterization tests

Before changing untested code, capture its current behavior with characterization tests. They are allowed to assert odd behavior: their job is to detect accidental change, not to endorse the design. After the change, decide deliberately which characterizations to keep and which to update with a documented reason.

## Matching existing conventions

- Read the nearest `AGENTS.md` or `CONTRIBUTING.md`.
- Copy the local patterns: error style, logging, module layout, naming, test structure.
- Reuse existing helpers before adding new ones.
- Follow the formatter instead of arguing about style.
- If a convention is genuinely harmful, record it as a finding; do not silently diverge in a scoped change.

## Baseline and increment loop

1. Run the checks the change could affect; record command and result.
2. If the baseline is red, report it before editing and decide: fix first, or proceed knowing which failures predate you.
3. Make one coherent change.
4. Run the fastest check that can catch a mistake.
5. If green, broaden at a checkpoint; if red, read the failure before changing anything.
6. Revert an increment whose cause you do not understand; do not stack fixes.
7. Record unrelated problems as findings.

## Verification matrix

| Concern | Evidence |
|---|---|
| Behavior | Acceptance test or a documented manual observation |
| Regression | Existing suite compared with the baseline |
| Types | Type-check output |
| Style | Lint and format check |
| Build | Build or packaging command |
| Performance | Before/after measurement on the same workload |
| Security | Trust-boundary validation, authorization, secret scan |
| Operations | Migration dry run, rollout and rollback steps |

Mark each row **passed**, **failed**, or **not run**.

## Completion report

```yaml
job: <one line: what was asked and what was done>
status: complete | blocked | needs-decision | failed
changed:
  - path: <file>
    kind: created | updated | deleted
evidence:
  - command: <exact command>
    result: passed | failed | not run
    note: <summary>
findings:
  - severity: high | medium | low
    summary: <observed problem>
    evidence: <file:line or output>
    owner: <team or follow-up skill>
decisions_owed:
  - <question the user must answer>
unverified:
  - <what could not be checked and why>
```

`complete` requires evidence for every acceptance criterion. `blocked` names the exact blocker and the smallest unblocking action. `needs-decision` names the choice and its consequences. `failed` states what failed and whether the tree was left changed. Omit empty sections rather than guessing.

## Commit hygiene

- One logical change per commit; the message says why, not just what.
- Do not commit generated noise, secrets, or unrelated formatting churn.
- Keep the branch short-lived; integrate early and often.
- Follow the project's commit and branch conventions rather than inventing your own.
