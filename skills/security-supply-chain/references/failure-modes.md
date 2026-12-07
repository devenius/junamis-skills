# Supply-chain failure modes and recovery

## When to load this reference

Load when a build resolves an unexpected package, a private name appears publicly, a maintainer or action changes, a lockfile drifts, an SBOM disagrees with the artifact, a signature gate is bypassed, or a remediation broke behavior. Each entry gives the signal, the likely cause, the recovery and the evidence that the fix holds.

## Failure catalogue

| Failure | Signal | Likely cause | Recovery | Proof |
|---|---|---|---|---|
| Dependency confusion | A private package resolves to a public version, often higher | Public registry is in scope for a private name; no scope pin or integrity check | Scope the registry, pin the resolved source and hash, rotate any publish token used by the job | Resolved URL and integrity match the private registry; public name is not selected |
| Typosquatting or brandjacking | Near-identical name, new publisher, odd install script | A dependency was added from a search result or a suggestion | Remove it, rebuild in a clean environment, review install scripts, notify the owner | Lockfile and artifact no longer contain the package; clean rebuild passes |
| Maintainer takeover | A trusted package releases unexpected code or changes ownership | Compromised maintainer account or a malicious release | Hold the upgrade, diff the release, use a known-good version, monitor the advisory | Pinned version and reviewed diff; no install-time network calls |
| Malicious install script | Post-install downloads a binary or reads environment variables | Lifecycle scripts enabled globally, or a package requires them | Disable scripts by default, allowlist only reviewed packages, rebuild with a clean cache | Install with scripts disabled succeeds for the allowlist; no unexpected egress |
| Lockfile drift | CI installs a different tree than the reviewed one | Missing frozen mode, stray lockfile, workspace hoisting or a registry override | Enforce frozen install, remove the stray lockfile, diff and commit the intended resolution | CI log shows frozen mode and the same resolved versions |
| Integrity bypass | Lockfile hashes missing or verification disabled | Registry migration, tool flag or a hand-edited lockfile | Restore integrity metadata, reinstall from the trusted registry, review the diff | Every entry has a hash and install fails on a tampered tarball |
| Unpinned CI action | `uses: owner/action@v3` with a movable tag | Convenience or a copied workflow | Pin to a full commit SHA or adopt a workflow dependency lockfile, then review updates | Workflow refs resolve to immutable commits; a changed tag does not change the build |
| Fork PR with write credentials | `pull_request_target` or `workflow_run` checks out untrusted code and has secrets | Privileged trigger combined with untrusted checkout | Remove the trigger, split the workflow, use read-only default permissions and environment approval | Fork PR cannot read secrets or publish; a test workflow shows the denial |
| Cache poisoning | A build reuses a cache entry produced by an untrusted branch | Shared cache across trust levels or a broad cache key | Isolate caches per branch or trust level, invalidate the entry, rebuild | Untrusted run cannot restore the trusted cache; clean build matches |
| SBOM mismatch | SBOM lacks a package present in the image, or describes only the manifest | Generated before the artifact was assembled, or from the wrong source | Regenerate from the artifact, bind to the digest, validate with a second tool | A known image package appears with the same identifier and version |
| Signature without verification | Artifacts are signed but admission accepts unsigned ones | No gate, a permissive policy or an exception that never expires | Add verification, fail closed, or label signing informational and record the gap | Unsigned test artifact is denied; signed artifact is admitted |
| Over-broad publish credential | A build job can publish any package in the namespace | Long-lived token with write scope shared across jobs | Use short-lived, scoped credentials; separate build and release; require approval | Token cannot publish outside its package; expired token fails |
| Destructive remediation | A forced fix changes majors and breaks behavior | `audit fix --force`, a global override or an unreviewed lockfile regeneration | Revert, review the diff, upgrade deliberately with behavior tests | Tests pass and the lockfile diff is limited to the intended packages |
| Unverified exception | A critical advisory is suppressed with no owner or expiry | Alert fatigue or delivery pressure | Re-open the assessment, add a compensating control, owner and expiry, or fix it | Exception record is complete and reviewed before expiry |
| Fabricated advisory claim | A CVE, range or fixed version cannot be found in the advisory | Memory, a scanner summary or an AI-generated claim | Correct the record, cite only opened sources, re-triage the actual issue | Advisory link and quoted range match the decision |
| Base image end of life | No patches for the distribution or runtime | A pinned image that is no longer maintained | Move to a supported base, rebuild, re-generate the SBOM | Supported tag or digest, current OS package inventory |

## Detection commands and evidence

Use the detected ecosystem's tools and record versions. Typical evidence includes:

```bash
# Examples only; verify the flag against the installed version.
npm ci && npm audit
pnpm install --frozen-lockfile && pnpm audit
yarn install --immutable && yarn npm audit
go mod verify
```

For an artifact, inspect the digest, OS package inventory and SBOM with the tools the project already uses. For CI, read the workflow permissions, trigger, action refs and cache keys; a lockfile alone does not show whether a fork can obtain a write token.

## Recovery order

1. **Stop the spread.** Freeze publishing, revoke the exposed token and block the affected package or version at the registry or proxy.
2. **Preserve evidence.** Keep the lockfile, artifact digest, workflow run, SBOM and advisory link before changing resolution.
3. **Rebuild clean.** Use a fresh runner, isolated cache and frozen lockfile; do not reuse a potentially poisoned build environment.
4. **Replace or remove.** Move to a verified version, remove the dependency, or apply a reviewed patch. Prefer the smallest change.
5. **Re-establish trust.** Rotate credentials that the compromised build could reach; review artifacts published during the window.
6. **Verify with a denial.** Confirm the bad artifact or package is now rejected, not only that the good one builds.
7. **Record.** State the exposure window, affected artifacts, residual risk and the owner of the follow-up.

## Safe remediation rules

- Do not run a force-fix that changes major versions without reading its plan and running behavior tests.
- Do not delete a lockfile entry, disable integrity checking or suppress an advisory to make a pipeline pass.
- Do not pin a fork or a personal branch as a long-term replacement without ownership and review.
- Do not claim a package is safe because a scanner returned no findings.

## Checklist

- [ ] The affected package, version and source are identified from the lockfile and artifact.
- [ ] The registry scope and resolved URL were checked, not just the package name.
- [ ] Install scripts and build-time network access were reviewed.
- [ ] CI actions and images are pinned, and caches are isolated by trust level.
- [ ] The SBOM matches the deployed artifact and digest.
- [ ] Signing has a verification gate, or is explicitly labelled informational.
- [ ] Publish credentials are scoped, short-lived and approved.
- [ ] Remediation was deliberate, reviewed and tested.
- [ ] The bad artifact path was tested and denied.
- [ ] Exceptions have an owner, compensating control and expiry.
- [ ] Advisory claims were opened and verified.

## Sources

- NIST SP 800-218, *SSDF Version 1.1*, February 2022 — <https://csrc.nist.gov/pubs/sp/800/218/final>. Accessed 2026-12-07.
- NIST SP 800-161 Rev. 1, *Cybersecurity Supply Chain Risk Management Practices*, May 2022 — <https://csrc.nist.gov/pubs/sp/800/161/r1/final>. Accessed 2026-12-07; confirm the current revision.
- SLSA specification, version 1.2 — <https://slsa.dev/spec/>. Accessed 2026-12-07.
- OSV, *Open Source Vulnerabilities* — <https://osv.dev/>. Accessed 2026-12-07.
- OpenSSF Scorecard — <https://github.com/ossf/scorecard>. Edition not re-fetched; confirm the current rule set.
- GitHub Docs, *Secure use reference* for GitHub Actions — <https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions>. Accessed 2026-12-07.
- Sigstore documentation — <https://docs.sigstore.dev/>. Accessed 2026-12-07.
