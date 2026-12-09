# CI placement, baselines and suppression budget

## Where each check runs

| Layer | Latency budget | Contents | Failure behavior |
|---|---|---|---|
| Editor | Instant | Format and a few fast rules on save | Visible to the author only |
| Pre-commit hook | Seconds | Format and autofixable lint on staged files | Blocks the commit locally; bypassable |
| Pull request CI | Minutes | Full lint, format check, dead code, on pinned versions | Required aggregate check |
| Default branch CI | Minutes | Same as pull request, plus any full-repository scan | Protects the branch after merge |
| Scheduled | Slow | Dead-code drift, baseline burn-down report, dependency audit | Opens an issue; does not block |

Hooks are feedback, not a gate: a developer can skip them with `--no-verify`. CI is the gate.

## Required-check design

- Make one aggregate job the required check, so a matrix or a path filter cannot leave the pull request pending or green with a skipped leg.
- Do not path-filter a required quality job. If it must be filtered, do not mark it required, and rely on the aggregate.
- Cache only what is safe: key the cache on runner OS, toolchain version, lockfile hash and config hash. Cross-file and type-aware rules can return stale results from a file cache; run those without the cache or on a full checkout.
- Upload the report as an artifact so a failure can be read after the logs rotate.
- Keep the CI command identical to the local one; only the file list or concurrency may differ.

## Baseline adoption

A baseline records existing violations so new ones can fail immediately. It is a debt ledger, not an exemption.

1. Capture the full report on a clean checkout; store it with the commit hash.
2. Group by rule and directory; enable correctness and security rules before style.
3. Generate the baseline with the tool, not by hand.
4. Fail on any violation not in the baseline.
5. Publish the count. Set a target date and a named owner per group.
6. Re-measure after each burn-down step and record the delta.

Anti-patterns: a baseline generated once and never regenerated; enabling a rule at `warn` and treating warnings as acceptable forever; a "grandfather" file list that grows; suppressing a rule for a directory because one file is hard.

## Suppression budget

Treat suppressions as a budget with a cap.

| Field | Why |
|---|---|
| Rule name | A bare disable hides every current and future rule on the line. |
| Reason | The next reader must know why the exception exists. |
| Owner or ticket | Someone is accountable for removing it. |
| Expiry or review date | Prevents permanent drift. |

- Report the total count and the count per rule in CI.
- Fail when the budget is exceeded, or require an explicit budget increase in review.
- Prune unused suppressions regularly; the tool can report them.
- Review the suppressions file like source code. A large diff to a baseline or suppressions file deserves scrutiny, not a rubber stamp.
- For generated code, use an ignore pattern rather than dozens of disables.

## Measurement

Track over time: total violations, violations per rule, suppression count, lint duration and the number of files covered. A rising suppression count with a flat violation count means the team is hiding work, not doing it.
