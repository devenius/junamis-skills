# Severity and findings

A useful review is actionable. Severity tells the author what must change before merge; evidence lets them verify the claim without re-deriving your reasoning.

## Severity definitions

| Severity | Meaning | Merge impact |
|---|---|---|
| Blocker | A realistic path to data loss, security compromise, outage, or a wrong result in normal use | Must fix or the change must not merge |
| High | A real defect or contract break on a plausible path, with a workaround or limited blast radius | Should fix before merge; needs explicit acceptance otherwise |
| Medium | A defect on an edge path, a missing failure-path test, or a maintainability risk that will cause future bugs | Fix soon; may merge with a tracked follow-up |
| Low | A small correctness or clarity improvement with little risk | Optional; author decides |
| Nit | Preference, wording, or style the formatter does not own | Optional; do not block on it |

Choose severity from **impact** and **likelihood**, not from how confident or annoyed you feel. A wrong result that requires a contrived input is not a blocker; a missing authorization check on a normal route is, even if the diff is small.

## Writing a finding

Every finding needs:

1. **Location** — file and line, or the narrowest range.
2. **Observed behavior** — what the code does now, concretely.
3. **Why it matters** — the user, data, or contract affected.
4. **Smallest fix** — the minimal change that resolves it, not a redesign.
5. **Evidence** — a traced call path, a test gap, a specification quote, or a reproducible observation.

Shape:

```text
[High] src/orders/refund.ts:142 — refund accepts a negative amount
Observed: amount is read from the request and passed to the provider without a sign check.
Impact: a caller can reverse the direction of a transfer.
Fix: reject amount <= 0 before the provider call and add a failure-path test.
Evidence: request amount is unvalidated in the handler; no test covers negative input.
```

Keep each finding to one problem. If a fix requires three unrelated changes, it is three findings.

## Evidence standards

- **Traced**: you followed the input or call from entry point to effect. State the path.
- **Test gap**: you can name the behavior with no test, and why the existing suite does not catch it.
- **Specification**: the project or an upstream contract states the required behavior; cite it.
- **Reproduced**: you observed it without modifying data or attacking a live system. Say how.

Not evidence: "this looks wrong", "probably breaks", "I would have done it differently", or a pattern you have seen in other codebases. If you cannot verify it, write a **question**, not a finding.

## Questions versus findings

Use a question when the intent is unclear, the behavior depends on context you lack, or the author may have a reason you cannot see. Questions do not carry severity and do not block merge by themselves.

```text
[Question] src/sync/worker.ts:88 — is dropping the duplicate event intentional?
If duplicates must be processed, this loses one; if they are expected, the comment should say so.
```

## Verdict policy

- **Request changes**: at least one blocker, or a high finding the author has not addressed.
- **Approve with comments**: no blockers; highs have an agreed follow-up or a clear reason to defer.
- **Approve**: no blocker or high; remaining comments are low or nit and optional.

State the verdict explicitly. Do not bury it in a list of comments.

## What not to report

- Formatting, import order, and naming the linter or formatter owns.
- Personal preference presented as a defect.
- Unrelated pre-existing problems in untouched code; record them separately as follow-ups.
- Duplicate findings for the same root cause; one finding, many locations if needed.
- Hypothetical issues with no reachable path.

## Review summary

End with a compact summary:

```text
Verdict: request changes
Blockers: 1 (authorization bypass on the new admin route)
High: 2 (missing failure-path test; unbounded retry)
Medium: 3
Not verified: load behavior under concurrent refunds; production migration timing
```

The summary must match the findings. Do not claim a concern was checked if it was not.
