# Audit report template

A report is evidence for a decision. Keep it reproducible, worst-first and honest about coverage.

## Report skeleton

````markdown
# Security audit — <system or repository> — <YYYY-MM-DD>

Scope: <diff, path, repository version or configuration set>
Revision: <commit SHA or build identifier>
Requested by: <role or owner>
Rules of engagement: <read-only; what was excluded; approvals granted>

## Method

- <what was read, which commands ran, which tools and versions>
- <environments used, or "no environment was run">
- <manual categories reviewed>

## Summary

| Severity | Count |
|---|---:|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 0 |
| Informational | 0 |

<One or two sentences on the overall risk posture and the most urgent item.>

## Findings

### [severity] <short title>

**Where:** `<path>:<line>` or `<configuration key>`
**Revision:** `<commit>`
**Reachable by:** <anonymous / authenticated user / other tenant / admin / local>
**Precondition:** <role, flag, configuration, interaction, or "none">

**Impact:** <what the attacker gains, in data and capability terms>

**Evidence:**

```text
<minimum code excerpt, trace, or command output with secrets and personal data redacted>
```

**Why it is real:** <source to sink, version behavior checked, absence of compensating control>

**Suggested remediation:** <one concrete change, not applied>

**Retest:** <the exact step that proves the fix>

**Related:** <CWE/CVSS if requested, prior finding ID, accepted-risk reference>

## Unverified observations

- <candidate issue, why it could not be confirmed, what access or evidence would settle it>

## Coverage and limitations

- Reviewed: <paths, categories, tools>
- Not reviewed: <paths, history, environments, dependency classes>
- Not run: <commands and the reason>
- Assumptions: <deployment model, data sensitivity, threat model>

## Retest record

| Finding | Fixed revision | Method | Result | Date |
|---|---|---|---|---|
| <id> | <commit> | <step> | pass / partial / fail / pending | <date> |
````

## Writing a finding

- Title says the defect and the effect, not the tool: "Any authenticated user can read another tenant's invoice" rather than "IDOR".
- Location is exact and still valid at the stated revision. Re-check after any edit.
- Evidence is the minimum that proves the point. Do not include full payloads, customer records or credential values.
- Impact names the asset and the attacker gain. "Confidentiality impact" alone is not an impact.
- Precondition is explicit. "Requires an account" is a precondition; hiding it inflates severity.
- Remediation is a direction the owner can evaluate, not an unrequested patch. If there are two viable approaches, name both briefly.
- Retest is a step someone else can follow. "Verify the fix" is not a retest.

## Counts and ordering

- Order findings by severity, then by reachability and data sensitivity.
- Count only confirmed findings in the summary table. Keep suspected items under "Unverified observations".
- If a finding is a duplicate or a variant of another, link it and keep one canonical entry.
- If the owner has accepted a risk in writing, reference that decision and note whether the conditions still hold; do not silently drop it.
- Keep a stable ID per finding so a retest can refer to it.

## Handoff note

End with a short handoff: the highest-priority item, what the owner must decide, and what the auditor could not verify. Do not apply fixes in the audit step. If fixes are requested, they are a new task with their own review and retest.
