# Severity and reporting

Load this when classifying findings or writing the review deliverable.

## Severity model

Score three factors, then assign a band.

| Factor | Question |
|---|---|
| Frequency | How often does it happen to real users? |
| Impact | How badly does it block or harm them? |
| Persistence | Does it repeat every time, or only in an edge case? |

| Band | Definition | Typically |
|---|---|---|
| Critical | Blocks a core task, causes data loss, or is a serious barrier for many users. | Fix before release |
| High | Significant difficulty or frequent error on an important task. | Fix before release or accept risk explicitly |
| Medium | Noticeable friction with a workaround. | Fix soon |
| Low | Minor polish or edge case. | Backlog |
| Positive | Works well and should be preserved. | Keep |

Severity is about user impact, not reviewer taste or effort to fix.

## Finding template

```
ID:        DR-014
Title:     Payment error clears the card fields
Location:  Checkout > Payment, error state
Observed:  On a declined card, all fields reset to empty.
Affected:  Anyone with a declined card (common), keyboard users especially.
Criterion: Heuristic 9 (error recovery); WCAG 3.3.1 (error identification)
Impact:    Re-entry of card data; abandonment.
Severity:  High
Evidence:  Steps 1-5 + screenshot; manual walkthrough.
Recommend: Keep values, mark the field invalid, show the decline reason and retry.
```

## Evidence types

- **Automated:** scanner or linter output.
- **Manual:** keyboard walkthrough, contrast measurement, inspection.
- **Expert inference:** reasoned from the design without a user.
- **User test:** observed behavior with participants.

State the type for each finding and never upgrade inference to observation.

## Report structure

1. **Summary:** scope, method, standard, headline risks, and count by severity.
2. **What was reviewed:** artifacts, states, roles, devices, dates, version.
3. **Findings:** table plus detail, ordered by severity.
4. **Positives:** what works and should be preserved.
5. **Open questions:** what needs user testing or AT.
6. **Limitations:** what was not reviewed or could not be verified.
7. **Recommendations:** prioritized next steps.

## Summary table

| ID | Finding | Area | Severity | Evidence |
|---|---|---|---|---|
| DR-014 | Payment error clears fields | Interaction | High | Manual |

## Calibration

- Reconcile severities between reviewers; differences reveal missing context.
- Avoid inflation: if everything is critical, nothing is.
- Do not downgrade a finding because it is hard to fix. Record effort separately.
- Do not upgrade a finding because the stakeholder dislikes the feature.

## Tone

Write for the team that will fix it: factual, specific, respectful, and free of blame. Describe the problem and the user impact; propose a feasible alternative.

## Verification after fixes

Re-open each finding against the same evidence and mark it fixed, partially fixed, not fixed, or regressed. Update the summary count. Do not declare the review passed unless every critical and high finding is resolved or explicitly accepted.
