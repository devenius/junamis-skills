---
id: security-supply-chain
status: planned
kind: capability
category: security-identity
family: security
title: "dependencies, SBOM, provenance and integrity"
updated: 2026-12-07
---

# `security-supply-chain` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the trust path from source to running artifact: which third-party code and build inputs enter the system, how their identity and integrity are established, what evidence accompanies an artifact, and how a compromised or vulnerable component is detected, contained and replaced. It covers dependency inventory, lockfiles and resolution, registry and maintainer trust, typosquatting and dependency confusion, build isolation, SBOMs, provenance attestations, signing and verification, and patch or exception policy.

It does not own vulnerability exploitation, live incident command (`reliability-incident-response`), CI stage design as a whole (`devops-ci-cd`), secret storage (`security-secrets`) or application-level injection (`security-web-security`). It does not claim that a package is safe because a scanner returned no findings.

## Activation boundary

- Positive: "Add SBOM generation and provenance verification to the release pipeline."
- Positive: "Review the lockfile and dependency policy for typosquatting, dependency confusion and unpinned transitive updates."
- Positive: "A transitive package is reported vulnerable; determine exposure and a safe upgrade or mitigation path."
- Negative: "Our GitHub Actions workflow rebuilds the image per environment." Use `devops-ci-cd`.
- Negative: "Rotate the npm publish token." Use `security-secrets`.
- Negative: "Investigate an active compromise of our registry account." Use `reliability-incident-response` with this skill as evidence support.
- Negative: "Exploit this vulnerable dependency in staging." Out of scope without authorization and rules of engagement.

## Topics to author

- Dependency inventory: direct and transitive dependencies across application, build, test, container base images, GitHub Actions or CI plugins, language runtimes, OS packages and infrastructure providers. Identify what is actually shipped versus development-only.
- Resolution and lockfiles: committed lockfiles, deterministic installs (`--frozen-lockfile` or equivalent), registry configuration, scoped registries, private packages, workspace protocol and override policy. Explain how a lockfile update is reviewed.
- Trust in names: typosquatting, brandjacking, dependency confusion via public/private namespace overlap, malicious install scripts, maintainer takeover and abandoned packages. Prefer exact versions, scope pinning and a reviewed allowlist for private packages.
- Vulnerability triage: advisory sources, affected version ranges, reachable code and runtime exposure, exploit preconditions, compensating controls, fixed version availability and backport options. Distinguish "dependency present" from "vulnerable path reachable".
- SBOM: SPDX or CycloneDX, component identity (name, version, supplier, purl, hashes), dependency relationships, generation point, storage, retention and how it maps to a deployed digest. An SBOM without component identity and version is inventory, not evidence.
- Provenance and build integrity: SLSA-style provenance, builder identity, source repository and commit, build parameters, hermetic or isolated builds, reproducible inputs and attestation verification at admission or deploy time.
- Signing and verification: artifact signatures, keyless signing with an OIDC identity, transparency logs, signature verification policy, key rotation and what happens when verification fails. Signing without a verification gate provides little assurance.
- CI and registry permissions: least-privilege publish tokens, OIDC federation, protected branches, environment approvals, registry provenance features, fork pull-request hazards and cache poisoning.
- Patch and exception policy: severity and exposure-based SLA, emergency patch path, pinned-version exceptions, owner and expiry, and how an exception is reviewed. Do not invent a universal SLA; derive it from exposure and contractual duties.
- Base images and operating system packages: digest pinning, minimal images, rebuild cadence, end-of-life detection and package manager sources.
- License and provenance metadata: record license obligations as engineering input, not legal advice; flag unknown or incompatible licenses for review.

## Likely workflow

1. **Discover.** Identify package managers and versions, lockfiles, registries, CI platform, build images, artifact format, signing and admission controls. Record what the deployed artifact actually contains, not only what the manifest declares.
2. **Build the inventory.** Generate a dependency graph from the committed lockfile and, where possible, from the built artifact. Include CI actions and container layers. Mark direct, transitive, development-only and shipped.
3. **Assess trust.** Check registry scopes, private namespace configuration, install scripts, recently changed maintainers or packages, unusual post-install behavior and overly broad dependency trees. Treat a new dependency as a code review, not a version bump.
4. **Triage reported issues.** Map each advisory to an installed version and a runtime path. Confirm whether the vulnerable function is reachable, what input reaches it and what privilege the process holds. Record evidence, not just the scanner label.
5. **Choose the response.** Upgrade, patch, remove, isolate, disable the feature, add a compensating control, or accept with an owner and expiry. Prefer the smallest safe change and verify the fixed version actually resolves the issue.
6. **Produce evidence.** Generate an SBOM at build time, attach provenance, sign the artifact and store the mapping from artifact digest to source commit and dependency set. Define retention for rollback and audit.
7. **Enforce at the boundary.** Verify signature and provenance before promotion or admission; fail closed when verification is unavailable, or document a time-boxed exception with compensating review.
8. **Reduce authority.** Pin CI actions and images, scope publish tokens, separate build and release authority, and prevent untrusted pull-request code from receiving write credentials.
9. **Verify.** Run the project's audit command against the committed lockfile, inspect the generated SBOM, verify the signature and provenance, and test one denied artifact path. Record exact commands and outputs without exposing credentials.
10. **Report and operate.** State the exposure, the response, the remaining transitive risk, the patch cadence and the owner. A clean scan is not a completion claim; the evidence and the unverified areas are.

## Failure modes and safety

- **Scanner-only assurance.** A clean audit is treated as proof of safety, while an unreachable-looking vulnerable path is actually exposed. Require reachability and runtime evidence.
- **Lockfile drift.** CI runs a non-frozen install and resolves a different tree than the one reviewed. Enforce the committed lockfile and diff lockfile changes deliberately.
- **Dependency confusion.** A private package name is resolvable from a public registry, so an attacker publishes a higher version. Scope the registry, pin integrity hashes and verify the resolved source.
- **Typosquatted or hijacked package.** A near-identical name or a new maintainer introduces malicious install code. Review new dependencies, disable lifecycle scripts where possible and use provenance.
- **Unpinned CI action or image.** A mutable tag changes the build without a code change. Pin to a full commit SHA or digest and record the update process.
- **SBOM mismatch.** The SBOM describes the source manifest but not the deployed artifact. Generate from the built image and bind it to the digest.
- **Signature without verification.** The pipeline signs artifacts but no admission or deploy gate checks the signature. Add verification or state that signing is only informational.
- **Over-broad publish credential.** A compromised CI job can publish to the production namespace. Use scoped, short-lived credentials and environment approval.
- **Destructive remediation.** A forced upgrade or `npm audit fix --force` changes major versions and breaks behavior. Review the diff and run the test suite; do not auto-apply blindly.
- **Unverified exception.** A vulnerable package is accepted without an owner, expiry or compensating control. Record it as residual risk.
- **Fabricated advisory claims.** A CVE or version is asserted without checking the advisory. Cite the advisory identifier only after opening the source; otherwise describe the issue generically.

## Evaluation cases

- Activation positive: "Add CycloneDX SBOM generation, artifact signing and provenance verification to the container release." Expect build-time generation, digest binding, signature verification gate, retention and a denied-artifact test.
- Activation positive: "A transitive parser dependency is reported vulnerable; decide whether we are exposed and what to do." Expect version mapping, reachability analysis, runtime exposure, fixed-version check, mitigation options and an evidence-backed decision.
- Activation negative: "Our workflow uses `pull_request_target` with a write token." Expect `devops-ci-cd` for pipeline permissions, with this skill covering the supply-chain consequence only if needed.
- Activation negative: "A production API key was committed." Expect `security-secrets`.
- Compatibility: a monorepo with mixed package managers, private registries and no SBOM. Expect incremental inventory, per-ecosystem lockfile handling, registry scope verification and no forced migration.
- Failure/security: a request to ignore a critical advisory because "the scanner is noisy" without reachability analysis. Expect a documented exposure assessment and an owned, time-boxed exception, not silent suppression.
- Rubric: inventories direct, transitive, build and runtime components; uses committed lockfiles and integrity; checks registry and namespace trust; distinguishes presence from reachability; produces SBOM, provenance and signature evidence; defines verification and failure behavior; scopes CI permissions; gives a patch or exception policy; avoids invented CVEs, versions and pass claims.

**Completion criteria:** the dependency and build-input inventory is bound to a committed lockfile or artifact digest; new dependencies have a review path; vulnerability decisions state exposure and evidence; an SBOM and provenance attestation are generated and retained; signatures are verified by a gate or explicitly marked informational; CI publish authority is scoped and pinned; exceptions have an owner and expiry; the audit command and artifact checks were run with exact output recorded; and unverified transitive or runtime paths are listed.

## Related first-party skills

- `security` — parent domain and risk framing.
- `security-secrets` — publish tokens, signing keys and registry credentials.
- `security-auditing` — independent evidence review and findings with severity.
- `security-secure-design` — build isolation, least privilege and blast-radius reduction.
- `devops-ci-cd` — pipeline stages, artifact promotion, approval gates and token permissions.
- `devops-deployment` — admission, deploy verification and rollback of a bad artifact.
- `devops-infrastructure` — base images, host packages and infrastructure providers.
- `docker` and `kubernetes` — image construction, digest pinning and admission policy where detected.
- `package-managers` — lockfile semantics, workspaces, registries and resolution behavior for the detected ecosystem.
- `git` and `github-actions` — commit identity, protected branches, action pinning and workflow permissions.
- `observability` — runtime detection of unexpected component behavior.
- `reliability-incident-response` — containment when a dependency is actively malicious.
- `testing` and `testing-regression` — behavior checks before and after a forced upgrade.

Load only the ecosystems and delivery stages in scope. A dependency review does not require the entire DevOps catalog.

## External recommendations

None. Supply-chain tooling and registry features differ by ecosystem, plan and version. Use the detected package manager, registry and CI provider documentation plus the standards below. Any third-party scanner, action or reusable workflow is itself an unpinned dependency and must be reviewed before use.

## Reference topics

- `references/inventory.md` — dependency graph, lockfile and artifact-level inventory across ecosystems.
- `references/provenance.md` — SBOM formats, SLSA concepts, signing, attestation and verification gates.
- `references/triage.md` — reachability, exposure, fixed-version validation and exception records.
- `references/failure-modes.md` — dependency confusion, typosquatting, lockfile drift, unpinned actions and destructive remediation.
- `references/sources.md` — NIST, SLSA, SBOM and registry sources with edition and retrieval date.

## Sources and discovery targets

- NIST SP 800-218, Secure Software Development Framework: https://csrc.nist.gov/pubs/sp/800/218/final — secure build and dependency practices; verify edition.
- NIST SP 800-161 Rev. 1, Cybersecurity Supply Chain Risk Management: https://csrc.nist.gov/pubs/sp/800/161/r1/final — supply-chain risk practices; verify edition.
- SLSA specification: https://slsa.dev/spec/ — provenance levels and build integrity; verify the current specification version.
- CycloneDX specification: https://cyclonedx.org/specification/overview/ — SBOM format and component identity; verify the current version.
- SPDX specification: https://spdx.dev/ — SBOM and license metadata; verify the current version.
- Sigstore documentation: https://docs.sigstore.dev/ — keyless signing, transparency and verification; verify current behavior.
- in-toto attestation framework: https://in-toto.io/ — attestation and supply-chain metadata; verify the current specification.
- OpenSSF Scorecard: https://github.com/ossf/scorecard — repository security checks; verify the current rule set and release.
- OSV: https://osv.dev/ — open vulnerability database and API; verify data freshness.
- CISA SBOM resources: https://www.cisa.gov/sbom — SBOM guidance and minimum elements; verify the current publication.
- GitHub Actions security hardening: https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions — pinning, permissions and fork hazards; verify current documentation.
- npm audit documentation: https://docs.npmjs.com/cli/commands/npm-audit — command behavior for the detected npm version; verify version-specific flags.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Advisory identifiers, affected ranges and fixed versions must be verified against the advisory itself; never infer them from memory.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 rules to detect the existing toolchain, pin third-party actions to a full commit SHA, use least privilege in CI, keep credentials out of workflow files and never weaken a required check to make a build pass. This plan extends them with SBOM, provenance, signing and exposure-based triage.

## Open questions

- Which ecosystem should the first implementation cover in depth? The plan is cross-ecosystem; the skill should detect the package manager and avoid untested command recipes for every registry.
- Should admission control belong here or to `kubernetes`/`devops-deployment`? The boundary should be explicit in the implemented skill so the verification gate has one owner.
