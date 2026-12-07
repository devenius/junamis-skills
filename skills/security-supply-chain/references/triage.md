# Reachability, exposure and safe remediation

## When to load this reference

Load when an advisory, scanner or researcher reports a dependency issue and you must decide whether this system is exposed, what evidence supports that decision, and which response is safe. The goal is an evidence-backed disposition, not a scanner label and not a silent suppression.

## Triage order

1. **Identify the exact component and version** from the lockfile and the artifact, not from the manifest.
2. **Open the advisory** and confirm the affected range, the vulnerable function, the fixed version and the preconditions.
3. **Locate the call path** from an entry point to the affected code, or establish that it is not reachable.
4. **Determine attacker control and privilege** at the call site: input, identity, network position, file access, secrets.
5. **Check compensating controls** that exist in this deployment, not in theory.
6. **Choose the smallest safe response** and verify it resolves the issue without breaking behavior.
7. **Record the decision**, including what remains unverified.

## Advisory sources

| Source | Use | Caveat |
|---|---|---|
| OSV | Ecosystem-native ranges, commit ranges and aliases | Aggregates multiple databases; confirm the original advisory |
| GitHub Advisory Database / GHSA | npm, PyPI, Go, Rust, Actions and others | Reviewed advisories may lag disclosure |
| NVD / CVE | Cross-vendor identifiers and severity | Enrichment can lag; CVSS base score is not your exposure |
| Ecosystem or vendor advisory | Fixed version and backport details | May require an account or a subscription |
| Package release notes and diff | What actually changed | Not a substitute for the advisory's affected range |

Record the advisory identifier only after opening it. If you cannot verify an identifier, describe the issue generically and mark the citation unverified. Never invent a CVE, a range or a fixed version.

## Version mapping

| Check | Evidence |
|---|---|
| Installed version | Lockfile entry and artifact package metadata |
| Affected range | Advisory's explicit range or commit range |
| Fixed version | Advisory or release notes; confirm it is published |
| Backport | Vendor or distribution patch; confirm the version string still reflects the fix |
| Transitive path | Which direct dependency pulls it in, and whether it is optional |
| Multiple copies | Several versions may coexist; one may be fixed and another exposed |

A dependency can be present in the lockfile but absent from the artifact, or present in the artifact but absent from the manifest. Resolve the discrepancy before deciding.

## Reachability and exposure

| Dimension | Question | If unknown |
|---|---|---|
| Entry point | Which route, job, webhook, CLI or file reaches the vulnerable function? | Treat as reachable until traced |
| Input control | Can an attacker supply the input the vulnerable path needs? | Assume yes if the entry point is exposed |
| Call depth | Is the function invoked directly or behind a feature flag? | Check the flag's deployed state |
| Runtime privilege | What can the process read, write, reach on the network and decrypt? | Assume the highest privilege on the path |
| Preconditions | Does exploitation need a race, a specific config, another bug or user interaction? | State the precondition; do not ignore the issue |
| Deployment | Is the affected code shipped to production, staging only or nowhere? | Mark the environment boundary |

### Exposure classification

| Class | Meaning | Typical response |
|---|---|---|
| Reachable and exposed | Attacker-controlled input reaches the vulnerable function in a deployed, privileged path | Emergency patch or mitigation; treat as high priority |
| Reachable but constrained | The path is real but needs a strong precondition or low privilege | Scheduled fix with a compensating control |
| Present, not reachable | Component is shipped but the vulnerable function is not called | Fix on the normal cadence; document the reachability argument |
| Build or development only | Not shipped to runtime, but may execute during build | Assess build-time code execution and secret access |
| Not present | No installed or deployed version is affected | Record the evidence and close |

"Not reachable" is a claim that needs a call-path argument and a version check. "The scanner is noisy" is not an argument.

## Response options

| Option | When to prefer | Risk |
|---|---|---|
| Upgrade to a fixed version | A compatible fix exists | Behavior change or transitive upgrades |
| Apply a vendor or distribution patch | Backport is available and tested | Patch drift; version string may mislead future scanners |
| Remove the dependency | The functionality is dispensable | Rework and test coverage |
| Isolate or sandbox | The dependency is necessary but can be constrained | Isolation must actually contain the vulnerable behavior |
| Disable the feature | The vulnerable path is optional | User impact and configuration drift |
| Compensating control | Fix is not yet available | Control must be verified in this deployment |
| Accept with owner and expiry | Impact is low and exposure is understood | Residual risk becomes permanent if not reviewed |

Prefer the smallest change that removes the exposure. A major upgrade bundled with unrelated refactors is harder to review and roll back.

## Exception record

An accepted risk must contain:

- advisory or issue identifier and a link;
- installed version, affected range and fixed version;
- reachability argument and the environment;
- why the fix is not applied now;
- compensating control and its evidence;
- owner, approval date and expiry;
- review trigger (new exposure, exploit maturity, fixed release, major upgrade);
- the residual risk in plain language.

An exception with no expiry is a permanent vulnerability. An exception with no owner is nobody's decision.

## Safe remediation sequence

1. **Freeze the evidence.** Record the current lockfile, artifact digest, advisory and test results.
2. **Reproduce the dependency path.** Confirm the version and call path; do not edit production to test.
3. **Choose the target version.** Read the release notes and confirm the fixed range.
4. **Change the smallest surface.** Prefer a direct dependency update or a scoped override over a global force.
5. **Regenerate the lockfile deliberately.** Review every added, removed and changed package.
6. **Run the behavior tests.** Include the feature that uses the dependency, not only the unit tests.
7. **Rebuild the artifact and SBOM.** Bind the new evidence to the new digest.
8. **Verify the fix.** Re-run the audit or advisory query and confirm the affected version is gone.
9. **Record the disposition.** State what changed, what remains and the rollback path.

Do not run a force-fix command that changes major versions without reading its plan. Do not disable a required check, delete a lockfile entry or suppress an advisory to make the pipeline green.

## Verification checklist

- [ ] Component and version came from the lockfile and the artifact.
- [ ] The advisory was opened and the affected range and fixed version were read from it.
- [ ] The call path or the reason it is unreachable is written down.
- [ ] Attacker control, privilege and preconditions are stated.
- [ ] The chosen response is the smallest safe change.
- [ ] The lockfile diff was reviewed, not only regenerated.
- [ ] Behavior tests passed for the affected feature.
- [ ] The rebuilt SBOM and artifact digest reflect the fix.
- [ ] The audit was re-run and the result recorded.
- [ ] Any exception has an owner, compensating control and expiry.
- [ ] Unverified paths are listed rather than implied safe.

## Sources

- OSV, *Open Source Vulnerabilities* and OSV schema — <https://osv.dev/>. Accessed 2026-12-07.
- NIST SP 800-218, *SSDF Version 1.1*, February 2022 — <https://csrc.nist.gov/pubs/sp/800/218/final>. Accessed 2026-12-07.
- NIST SP 800-161 Rev. 1, *Cybersecurity Supply Chain Risk Management Practices*, May 2022 — <https://csrc.nist.gov/pubs/sp/800/161/r1/final>. Accessed 2026-12-07; confirm the current revision.
- OWASP ASVS 5.0.0, published 2025-05-30 — verification and dependency requirements — <https://owasp.org/www-project-application-security-verification-standard/>. Accessed 2026-12-07.
- CISA, *Software Bill of Materials (SBOM)* and VEX context — <https://www.cisa.gov/sbom>. Accessed 2026-12-07.
- npm Docs, *npm audit* — command behavior for the detected npm version — <https://docs.npmjs.com/cli/commands/npm-audit>. Edition not re-fetched; confirm flags.
