# Discovery, sizing, and reporting workflow

Use this reference when the main workflow needs concrete checkpoints: what to read during discovery, how to size a change, how to capture a baseline, and how to write a report another engineer can reproduce.

## Discovery checklist

Read, do not assume. Record versions and commands as you find them.

### Runtime and toolchain

- Language runtime version from the toolchain file, manifest, or CI image.
- Framework major version from the lockfile or manifest, not from memory.
- Package manager and its version; whether the lockfile is committed and which one.
- Engines, peer constraints, and platform requirements.

### Build and checks

- Build, test, type-check, lint, and format commands from the manifest scripts or the task runner.
- The project's canonical way to run one test file versus the full suite.
- Required CI checks and any check that is advisory only.
- Generated files and directories that must not be hand-edited.

### Conventions

- Project instruction files at the closest level to the code being changed.
- Formatter and linter configuration, including ignored paths.
- Module layout, naming, error and logging conventions.
- Commit, branch, review, and release policy relevant to the task.

### Constraints and risk

- Whether production or shared systems are reachable from the working environment.
- Data sensitivity: personal data, credentials, financial records, health data.
- Registry or network restrictions, private packages, offline builds.
- Licensing constraints for new dependencies or copied code.

### Acceptance

- The observable behavior that defines success.
- The environment and data needed to observe it.
- Who confirms completion, and what evidence they expect.

## Task sizing

Size by blast radius, not by line count.

| Size | Signals | Default treatment |
|---|---|---|
| Small | One concern, one module, reversible, tests exist | One increment, focused verification |
| Medium | Several files, one public boundary, partial test coverage | Two to four increments, verify each, full suite at the end |
| Large | Multiple boundaries, schema or API change, weak coverage | Split, confirm the first slice, add characterization where needed |
| Unbounded | Repository-wide rename, rewrite, framework migration | Write a staged plan; never attempt in one pass |

Rules of thumb:

- Above roughly ten files, or more than one public boundary, split the work and confirm the first slice.
- If you cannot describe the change in one sentence, it is more than one change.
- If review would need more than one sitting, split before starting.
- Behavior-preserving work follows the refactoring skill; behavior-changing work follows implementation. Do not blend them.

## Baseline capture

Before editing:

1. Run the checks that the change could plausibly affect.
2. Save the exact command and the summary result.
3. If a check fails, capture the failure and its file locations.
4. Decide explicitly: fix the baseline first, or proceed knowing which failures are pre-existing.

A baseline that is not written down cannot later prove your change did not cause the failure.

## Increment loop

1. Make one coherent change.
2. Run the fastest check that can catch a mistake in it.
3. If green, run the next broader check at a natural checkpoint.
4. If red, read the failure before changing anything. Distinguish a wrong change from a wrong test.
5. Revert the increment if the cause is not understood; do not stack fixes.
6. Record anything unrelated you noticed as a finding instead of fixing it.

## Verification matrix

| Concern | Evidence |
|---|---|
| Behavior | Acceptance test or a documented manual observation with inputs and output |
| Regression | Existing suite result compared with the baseline |
| Types | Type-check output |
| Style | Lint and format check, if the project owns them |
| Build | Build or packaging command, when the change can affect it |
| Performance | Before/after measurement on the same workload and environment, when in scope |
| Security | Trust-boundary validation, authorization, secret scan of the diff, when in scope |
| Operations | Migration dry run, rollout and rollback steps, when in scope |

Mark each row **passed**, **failed**, or **not run**. Never leave a row implicit.

## Completion report

Use a compact, stable shape so a reader can compare reports:

```yaml
job: <one line: what was asked and what was done>
status: complete | blocked | needs-decision | failed
changed:
  - path: <file>
    kind: created | updated | deleted
evidence:
  - command: <exact command>
    result: passed | failed | not run
    note: <summary or link to output>
findings:
  - severity: high | medium | low
    summary: <observed problem>
    evidence: <file:line or command output>
    owner: <team or follow-up skill>
decisions_owed:
  - <question the user must answer>
unverified:
  - <what could not be checked and why>
```

Rules for the report:

- `complete` requires that every acceptance criterion has evidence.
- `blocked` names the exact blocker and the smallest unblocking action.
- `needs-decision` names the choice and the options with consequences.
- `failed` states what failed and whether the tree was left changed.
- Omit empty sections rather than filling them with guesses.

## Handling a red or flaky check

- Rerun once to distinguish flake from failure, and record both results.
- Do not quarantine, skip, or delete a test to get a green run.
- If a test is genuinely flaky, report it with the observed failure rate and treat it as a finding.
- If a check cannot run in this environment, mark it **not run** and say why. Do not substitute a weaker check and call it equivalent.
