# Failure modes: stuck changes, red checks, oversized diffs

Load this when an implementation is not converging or a check will not go green.

## Symptom -> likely cause -> fix

| Symptom | Likely cause | Diagnose | Fix |
|---|---|---|---|
| Diff keeps growing | Several concerns bundled | List the concerns in the diff | Split by seam; land the first slice |
| Test passes without the change | Test does not exercise the behavior | Revert the change and rerun | Strengthen or rewrite the test |
| Test edited to go green | Expectation changed implicitly | Compare test diff with intent | Revert; confirm the behavior change first |
| Red baseline blamed on you | Pre-existing failure | Run checks on a clean checkout | Report it as pre-existing with output |
| Flaky check | Nondeterminism, shared state, timing | Rerun once; record both results | Fix or report the flake; never delete the test |
| Merge conflicts every day | Long-lived branch | Check branch age | Merge base often; shorten the branch |
| Flag never removed | No owner or expiry | List flags with owners | Add removal task; delete the branch |
| Consumers break on rollout | Contract before migrate | Check who reads the old shape | Finish migrate; restore the old shape |
| Migration irreversible | Destructive step too early | Check the down path | Snapshot first; stage expand/contract |
| Cannot reproduce CI locally | Runtime or env mismatch | Compare versions and container | Match the CI image or mark not run |
| Rollback fails when needed | Never rehearsed | Rehearse on a staging copy | Fix the reversal step before shipping |
| Scope creep from drive-by fixes | Opportunistic edits | Review `git diff` | Revert extras; record findings |
| Commit contains secret or artifact | No diff review | Scan the staged diff | Remove, rotate if exposed, add a guard |

## When a check is red

1. Read the full failure before editing anything.
2. Decide: wrong change, wrong test, or pre-existing failure.
3. Fix the cause, or revert the increment.
4. Do not weaken, skip, quarantine, or delete the check to get green.
5. Rerun once to distinguish a flake; record both results.
6. If it cannot run here, mark **not run** and say why; do not substitute a weaker check and call it equivalent.

## When the change is stuck

- Restate the acceptance criterion; maybe it was ambiguous.
- Shrink the change to the smallest slice that produces observable progress.
- Add a characterization test to see what the code actually does.
- If the cause is unknown, stop implementing and switch to debugging.
- If a decision is missing (product, schema, rollout), report `needs-decision` with options and consequences.

## Destructive or shared actions

Stop before anything that deletes, rewrites, deploys, publishes, migrates shared data, or changes permissions. Show the exact command, its effect, what cannot be undone, how you will verify, and how it can be rolled back; act only after explicit approval for that action. Flags such as `--force`, `--yes`, or skipped hooks are not approval.

If such an action already had an unintended effect: stop, state what ran and where, preserve logs and artifacts, propose the smallest safe recovery, and ask before running it.

## Reporting blocked work

Use `status: blocked` with:

- What was attempted and the exact commands.
- The precise blocker: missing access, dependency, environment, data, or decision.
- What was verified despite it.
- The smallest action that would unblock.
