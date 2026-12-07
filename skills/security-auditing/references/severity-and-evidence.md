# Severity and evidence

Severity answers one question: how bad is this for this system, if an attacker with the stated capability acts on it? It is not the scanner's label, the CWE's reputation, or the number of affected lines.

## Rate in this order

1. **Impact.** What can be lost or changed? Confidentiality (whose data, how much), integrity (what decision or record), availability (for how long), and scope (one user, one tenant, all tenants, the platform).
2. **Reachability.** Can the path be reached by an anonymous user, a normal account, an admin, a partner integration, or only someone with local access? Is the vulnerable code actually called?
3. **Preconditions.** What must be true first: a feature flag, a specific configuration, a race, a second bug, a valid account, user interaction?
4. **Controls that survive.** Does a compensating control (a gateway rule, an allow-list, a sandbox, monitoring with fast rollback) reduce likelihood or blast radius? Verify it exists in this deployment, not in theory.
5. **Data sensitivity.** The same bug is worse over regulated personal data, credentials or money than over public content.

Write the rating as a sentence: "High — any authenticated user can read another tenant's invoices by changing the path ID; no additional precondition; the gateway does not normalize the path." A rating without this sentence is not reviewable.

## Anchor levels

| Level | Impact | Reachability | Examples |
|---|---|---|---|
| Critical | Full system compromise, mass disclosure, persistent control, or safety impact | Anonymous or trivially reachable, or a single normal account with no barrier | Authentication bypass to admin; SQL injection returning all tenants' data; remote code execution; committed production root key with broad permissions |
| High | Significant disclosure, modification or outage; privilege or tenant escape | Normal account, or anonymous with a modest precondition | IDOR across tenants; stored XSS in an admin view; missing authorization on a destructive action; offline-crackable password storage |
| Medium | Limited disclosure or modification; bypass of one defense layer | Requires a specific role, configuration, interaction, or chained condition | Reflected XSS requiring a crafted link; verbose errors exposing internals; permissive CORS on a non-sensitive endpoint; weak rate limit on a low-value action |
| Low | Small information leak, hygiene gap, or defense-in-depth weakness | Difficult, or impact only in combination with another flaw | Missing `HttpOnly` on a non-session cookie; stack trace in a staging-only response; outdated dependency with no reachable path |
| Informational | No demonstrated security impact | n/a | Hardening suggestion; inconsistent header; question for the owner |

Rules of thumb:

- A finding that needs another vulnerability to matter is usually one level lower than the combined story, not the maximum of both.
- A finding in dead code is not a finding. Confirm the path is registered, routed or invoked.
- A finding behind a control you verified is lower; a finding behind a control you assumed is not.
- When two levels are defensible, choose the lower one and state the assumption that would raise it. Owners can escalate with context; they cannot easily undo alarm fatigue.

## Evidence bar

A finding must contain:

- **Location.** `path:line` for code, or the exact key path for configuration, at a named revision.
- **Reachability.** The route, job, event or command that reaches it, and who can trigger it.
- **Proof.** The smallest artifact that demonstrates the issue: a code excerpt, a traced data flow, a local reproduction, a test result, or command output. Redact secrets and personal data.
- **Impact.** What the attacker gains, in data and capability terms.
- **Precondition.** Account level, configuration, feature flag, timing.
- **Remediation direction.** One concrete change, not a full patch. Say whether a compensating control exists.
- **Retest.** The exact step that would prove the fix.

If you cannot supply location and proof, do not file it as a finding. Record it under "unverified observations" with the reason, or drop it.

## False-positive filters

Before writing a finding, check all of these:

1. **Is the sink actually dangerous in this context?** Escaped output in an HTML attribute is different from escaped output in a script block. Parameterized queries behind a string-built helper may still be safe; string concatenation with a strict numeric cast may be safe. Read the call path.
2. **Is the source actually attacker-controlled?** A value from a trusted internal service, a signed token, or a compile-time constant is not user input.
3. **Does the framework version already handle it?** Auto-escaping, CSRF tokens, cookie flags and ORM parameterization vary by version and by configuration. Verify the installed version and the active config.
4. **Is there a compensating control?** Gateway normalization, an allow-list, a sandbox, a read-only credential. Confirm it applies to this path.
5. **Is the code reachable?** Check route registration, feature flags, build inclusion and dead-code status.
6. **Is the test data real?** A reproduction against a mock that bypasses the real middleware proves less than one against the integration path.

Mark anything that survives only part of this list as "needs confirmation", not as a confirmed finding.

## CVSS and other scores

CVSS is a communication aid, not a decision. If the requester requires a vector:

- Score the base metrics from the actual deployment, and state the environmental assumptions explicitly.
- Do not let a high base score override verified compensating controls, or a low score hide a business-critical asset.
- Keep the vector and the plain-language impact sentence together. A vector alone is not a finding.
- Different CVSS versions are not comparable. Record the version used.

The same applies to scanner severity: record the tool and version, then translate to the scale the owner asked for.

## Retest criteria

A retest is a new observation, not a restatement of the fix.

- Compare the same reproduction on the fixed revision, with the same preconditions.
- Pass: the original behavior is no longer observable and a denial or safe behavior is observed instead.
- Partial: the direct path is closed but a variant remains; file the variant separately.
- Fail: the original behavior still reproduces; the finding stays open, with the observed output.
- Regression: the fix closed the issue but broke a legitimate path or introduced a new exposure; report both.

Record the revision tested, the command or step, the result, and who performed it. If the fix cannot be retested because the environment is unavailable, mark it "pending retest" and keep the finding open.
