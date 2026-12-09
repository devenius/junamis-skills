---
name: security-supply-chain
description: "Assess and harden the trust path from source to running artifact: dependency and build-input inventory, lockfiles, SBOM (CycloneDX or SPDX), SLSA provenance, signing and attestation, reachability and exposure triage, dependency confusion and typosquatting, pinned CI actions, and safe remediation. Use when adding SBOM or provenance to a release, reviewing a lockfile or registry policy, or deciding whether a reported dependency vulnerability is actually exposed. Excludes pipeline design, secret storage, active incident command and exploit development."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: security
  category: security-identity
  kind: capability
---

# Security supply chain

## Purpose and activation

Own the trust path from source to running artifact: which third-party code and build inputs enter the system, how their identity and integrity are established, what evidence accompanies the artifact, and how a vulnerable or compromised component is detected, contained and replaced. The deliverable is an evidence-backed inventory, a verification gate, an exposure decision and a remediation or exception with an owner.

A clean scanner is an input, not a conclusion. "Dependency present" is not "path reachable". "Signed" is not "verified".

Activate when:

- A release pipeline needs an SBOM, provenance attestation, signature or an admission check.
- A lockfile, registry configuration, workspace override or private package policy is being reviewed.
- A direct or transitive dependency is reported vulnerable and someone must decide whether the system is exposed.
- A new dependency, base image, CI action or build plugin is proposed.
- A private package name could resolve from a public registry, or a package looks like a typosquat.
- A build or publish credential is broader than the job requires.
- An exception, emergency patch or forced upgrade is being considered.

## When not to use

- **Designing CI stages, caching, approvals or promotion as a whole.** Use `devops-ci-cd`; this skill covers the supply-chain consequence.
- **Storing, rotating or redacting publish tokens and signing keys.** Use `security-secrets`.
- **An active compromise of a registry account, maintainer or build system.** Use `reliability-incident-response` first; this skill supports evidence and replacement.
- **Secret scanning, credential leaks or history cleanup.** Use `security-secrets`.
- **Application injection, SSRF or output encoding.** Use `security-web-security`.
- **Exploiting a vulnerable dependency to prove impact.** Out of scope without written authorization, an isolated target and rules of engagement.
- **General dependency upgrades with no security driver.** Use the project's normal maintenance process; this skill adds security evidence.
- **Legal conclusions about license compatibility.** Record the license and flag it for review; do not give legal advice.
- **Attacking or probing a third-party registry or maintainer.** Out of scope.

## Project discovery

Record what the deployed artifact actually contains, not only what the manifest declares.

| Area | Evidence to collect |
|---|---|
| Ecosystems | Package managers and versions, lockfiles, workspaces, private registries, language runtimes and OS package sources. |
| Build | CI platform, runner image, build steps, artifact format, cache use and whether builds are hermetic or network-enabled. |
| Artifact | Image or bundle digest, base image, layers, entry point and what is copied into the runtime. |
| CI dependencies | Actions, reusable workflows, plugins and their refs; whether a workflow lockfile exists. |
| Registry trust | Scopes, `.npmrc`/registry config, auth method, namespace ownership and whether private names are unresolvable publicly. |
| Install behavior | Lifecycle scripts, native builds, post-install downloads and whether they are allowed or blocked. |
| Existing evidence | SBOM, provenance, signatures, attestations, admission policy, scanner output and prior exceptions. |
| Advisory sources | Which databases the project uses, their freshness and whether results include transitive and OS packages. |
| Constraints | Release cadence, reproducibility needs, offline builds, supported platforms and contractual or regulatory duties. |
| Ownership | Who approves a new dependency, who owns a vulnerability exception and who can publish. |

If the package manager, lockfile state, artifact digest or registry scope cannot be established, stop and report the gap. A review of the manifest alone cannot support a claim about the deployed artifact.

## Workflow

1. **Discover the toolchain.** Record package managers, versions, lockfiles, registries, CI platform, runner images and artifact format. Do not reuse a command recipe from another ecosystem.
2. **Build the inventory.** Derive the graph from the committed lockfile and, where possible, from the built artifact. Mark direct, transitive, development-only, build-only and shipped components.
3. **Assess name and registry trust.** Check scopes, private namespace configuration, install scripts, recently changed maintainers and unusual dependency trees. Treat a new dependency as a code review.
4. **Triage reported issues.** Map every advisory to the installed version and a runtime path. Confirm reachability, input control, process privilege and exploit preconditions.
5. **Choose the response.** Upgrade, patch, remove, isolate, disable the feature, add a compensating control, or accept with an owner and expiry. Prefer the smallest safe change.
6. **Produce evidence.** Generate an SBOM at build time from the artifact, attach provenance, sign the artifact and store the digest-to-source-to-dependency mapping.
7. **Enforce at the boundary.** Verify signature, provenance and digest before promotion, admission or deploy. Fail closed when verification is unavailable, or record a time-boxed exception.
8. **Reduce authority.** Pin CI actions and images, scope publish credentials, separate build from release authority, and keep untrusted pull-request code away from write credentials.
9. **Verify.** Run the project's audit command against the committed lockfile, inspect the SBOM, verify the signature and provenance, and test one denied artifact path. Record exact commands and outputs without credentials.
10. **Report and operate.** State exposure, response, remaining transitive risk, patch cadence, exception expiry and owner. List the paths and artifacts that were not verified.

### Inventory layers

| Layer | Examples | Shipped? | Evidence |
|---|---|---|---|
| Application dependencies | Runtime libraries, frameworks, database drivers | Usually | Lockfile plus SBOM component |
| Build and test dependencies | Compilers, bundlers, test runners, linters | Build only | Build manifest and runner image |
| Base image and OS packages | Distro packages, CA certificates, shells | Yes | Image digest and OS package inventory |
| CI actions and workflows | Third-party actions, reusable workflows, plugins | Build only | Full commit SHA or workflow lockfile |
| Runtime extensions | Plugins, sidecars, agents, serverless layers | Yes | Artifact digest and version |
| Infrastructure providers | Terraform/Helm providers, admission controllers | Deploy time | Lock file and provider version |
| Generated or vendored code | Generated clients, vendored libraries | Varies | Generator version and source commit |

### Resolution and lockfile rules

- Commit the lockfile; CI installs from it in frozen or immutable mode so resolution cannot drift.
- Review lockfile diffs as code: new packages, changed integrity hashes, registry URLs, lifecycle scripts and version jumps.
- Use the detected package manager's frozen mode (`npm ci`, `pnpm install --frozen-lockfile`, `yarn install --immutable`, or the ecosystem equivalent); verify the flag against the installed version.
- Do not mix package managers in one workspace unless the repository explicitly supports it; a stray `package-lock.json` or `yarn.lock` can silently change resolution.
- Scope private packages to a private registry and confirm the public registry cannot serve the same name at a higher version.
- Record overrides, resolutions and patches with a reason and an owner; an unreviewed global override defeats the lockfile.

### Trust and resolution signals

| Signal | Why it matters | Response |
|---|---|---|
| Name close to a popular package | Typosquatting or brandjacking | Verify the exact name, publisher and repository; prefer the known package |
| Private name resolvable publicly | Dependency confusion | Scope the registry, pin integrity, verify the resolved source |
| New maintainer or sudden release | Account takeover or injected code | Review the diff and release notes; hold the upgrade until verified |
| Install-time script | Arbitrary code runs before tests | Disable lifecycle scripts where possible; allowlist packages that need them |
| Very broad dependency tree | Hidden transitive risk and bloat | Review direct need; prefer a smaller package or the platform primitive |
| Unpinned action or mutable tag | The build changes without a code change | Pin to a full commit SHA or adopt a workflow dependency lockfile |

## Triage summary

| Question | Evidence needed | If unknown |
|---|---|---|
| Is the vulnerable version installed? | Lockfile and artifact inventory | Do not claim exposure or safety |
| Is the vulnerable function called? | Source path from an entry point to the affected API | Mark unreachable as unverified, not safe |
| Can an attacker control the input? | Route, job, webhook or file that reaches the call | Treat as exposed until traced |
| What privilege does the process hold? | Runtime identity, filesystem and network access | Assume the highest privilege on the path |
| Is a fixed version available? | Advisory and release notes | State the gap; consider mitigation or removal |
| Does the fix change behavior? | Changelog, tests and compatibility notes | Stage and test; do not force a major upgrade |

An advisory identifier, affected range or fixed version must be read from the advisory itself. Never infer one from memory or from a scanner summary.

## Evidence and verification gate

| Evidence | Minimum content | Binding |
|---|---|---|
| SBOM | Component name, version, supplier, identifier (purl or CPE), hash, dependency relationships, generation time | Artifact digest, not just the source manifest |
| Provenance | Builder identity, source repository and commit, build parameters, materials and subject digest | The artifact being promoted |
| Signature | Artifact or attestation signature, identity, issuer and transparency-log inclusion where keyless | Verified against an expected identity and digest |
| Policy | Which identities, builders and predicates are allowed; what happens on failure | Enforced at promotion, admission or deploy |

Generate the SBOM from the built image or bundle; a manifest-only SBOM describes intent, not the deployed artifact. Retain the SBOM, provenance and signature for at least the rollback and audit window. Signing without a verification gate is informational; say so explicitly if no gate exists.

## Correctness, security, performance and operability

- **A fix must be proven.** Confirm the installed version is actually in the affected range and that the fixed version resolves the issue; run the behavior tests after the upgrade.
- **Do not break the build to make a scanner quiet.** A forced major upgrade or a global override can change runtime behavior. Review the diff and stage the change.
- **Reproducibility is a security property.** A build that resolves from the network without a lockfile cannot be reproduced or reviewed.
- **Build performance is a trade-off.** SBOM generation and signature verification add time; measure the pipeline and cache safely rather than disabling the gate.
- **Image size and attack surface.** Prefer minimal base images with a documented rebuild cadence; remove shells and package managers from runtime images where feasible.
- **Publishing authority is production authority.** A compromised CI job with a broad token can publish to the production namespace; scope and approve it.
- **Version-dependent.** Lockfile formats, audit commands, registry features and provenance support differ by ecosystem, registry plan and CI version. Name the detected version and verify the flag.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Scanner-only assurance | A clean audit is treated as proof of safety | Require reachability, runtime exposure and artifact evidence |
| Lockfile drift | CI resolves a different tree than the one reviewed | Enforce frozen install; diff the lockfile; rebuild from the committed revision |
| Dependency confusion | A private name is served by a public registry at a higher version | Scope the registry, pin integrity, verify the resolved source, rotate any exposed token |
| Typosquat or hijack | A near-identical name or new maintainer introduces malicious code | Remove the package, review install scripts, rebuild from a clean environment, notify the owner |
| Unpinned action or image | The build changes without a code change | Pin to a full SHA or digest; adopt a workflow lockfile; review the change |
| SBOM mismatch | The SBOM describes the manifest but not the deployed image | Regenerate from the artifact and bind it to the digest |
| Signature without verification | Artifacts are signed but nothing checks them | Add a gate or label signing informational |
| Over-broad publish credential | A CI job can publish anywhere in the namespace | Scope, shorten and approve; separate build from release |
| Destructive remediation | `audit fix --force` or a forced major upgrade breaks behavior | Revert, review the diff, upgrade deliberately with tests |
| Unverified exception | A vulnerable package is accepted with no owner or expiry | Record residual risk with owner, compensating control and expiry |
| Fabricated advisory claim | A CVE or fixed version is asserted without opening the source | Correct the record; cite only verified identifiers |
| Cache poisoning | A build reuses a cache entry from an untrusted branch | Isolate caches per trust level; rebuild without the cache |

When blocked, report which ecosystem, artifact or advisory could not be verified, the risk that remains and what access or decision would unblock it. Never present an unrun audit, an unverified SBOM or a signature check that did not execute as passed.

## Verification and completion criteria

Run the project's own commands against the committed revision and record the output:

- **Inventory:** the lockfile-derived graph and, where available, the artifact-derived component list, with the artifact digest.
- **Audit:** the detected package manager's audit or an OSV-compatible scan against the lockfile or SBOM, with command, version and result.
- **SBOM:** generated from the artifact, parsed successfully, and containing name, version, identifier and dependency relationships.
- **Provenance:** matches the source commit, builder and build parameters; the subject digest matches the artifact.
- **Signature:** verification succeeds for the expected identity and digest; one unsigned or mismatched artifact is denied by the gate.
- **CI authority:** workflow permissions, action pinning and publish scope inspected; a fork or untrusted branch cannot obtain write credentials.
- **Exception:** an owner, compensating control, expiry and review date exist.

Complete when:

1. The dependency and build-input inventory is bound to a committed lockfile or artifact digest.
2. New dependencies have a review path, including install scripts and registry source.
3. Each vulnerability decision states exposure, evidence and the chosen response.
4. An SBOM and provenance attestation are generated and retained; signatures are verified by a gate or explicitly informational.
5. CI publish authority is scoped, pinned and separated from untrusted code.
6. Exceptions have an owner and expiry, and no silent suppression exists.
7. The audit and artifact checks were run with exact output recorded.
8. Unverified transitive, runtime or platform paths are listed.

## Related first-party skills

Load only the ecosystems and delivery stages in scope.

- `security` — parent risk framing.
- `security-secure-design` — build isolation, least privilege and blast-radius decisions.
- `security-secrets` — publish tokens, signing keys and registry credentials.
- `security-auditing` — independent evidence review and findings with severity.
- `devops-deployment` — promotion, admission and rollback of a bad artifact.
- `devops-ci-cd` — pipeline stages, approvals, caching and token permissions.
- `devops-infrastructure` — base images, host packages and infrastructure providers.
- `docker` — image construction and digest pinning; `kubernetes` — admission policy.
- `package-managers` — lockfile semantics, workspaces and registry resolution for the detected ecosystem.
- `git` and `github-actions` — commit identity, protected branches, action pinning and workflow permissions.
- `observability` — runtime detection of unexpected component behavior.
- `reliability-incident-response` — containment when a dependency is actively malicious.
- `testing` and `testing-regression` — behavior checks before and after a forced upgrade.

## External recommendations

None. Supply-chain tooling and registry features differ by ecosystem, plan and version. Use the detected package manager, registry and CI provider documentation plus the standards below. Treat any third-party scanner, action or reusable workflow as an unpinned dependency that must itself be reviewed; the first-party fallback is this skill and its references.

## Sources

- NIST SP 800-218, *Secure Software Development Framework (SSDF) Version 1.1*, February 2022 — secure build and dependency practices. Accessed 2026-12-07.
- NIST SP 800-161 Rev. 1, *Cybersecurity Supply Chain Risk Management Practices for Systems and Organizations*, May 2022 — supply-chain risk practices. Accessed 2026-12-07; NIST flags the revision status, so confirm the current revision before citing.
- SLSA specification, version 1.2, approved — provenance, build levels and verification. Accessed 2026-12-07.
- CycloneDX specification 1.7, released 2025-10-21, ECMA-424 — SBOM component identity and dependency model. Accessed 2026-12-07.
- SPDX 3.0 — SBOM and license metadata; ISO/IEC 5962:2021 covers the earlier 2.2.1 line. Accessed 2026-12-07.
- Sigstore documentation — keyless signing, identity, transparency log and verification. Accessed 2026-12-07.
- OSV, *Open Source Vulnerabilities* — advisory database and OSV schema. Accessed 2026-12-07.
- OpenSSF Scorecard — repository and workflow security checks. Edition not re-fetched; confirm the current rule set.
- CISA, *Software Bill of Materials (SBOM)* — SBOM minimum elements and VEX context. Accessed 2026-12-07.
- GitHub Docs, *Secure use reference* for GitHub Actions — permissions, fork hazards, SHA pinning and workflow dependency lockfiles. Accessed 2026-12-07.
- npm Docs, *npm audit* — command behavior for the detected npm version. Edition not re-fetched; confirm flags against the installed version.

Advisory identifiers, affected ranges and fixed versions must be verified against the advisory itself. The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Inventory](references/inventory.md) | You are building the dependency, build-input and artifact inventory, or reviewing lockfile and registry policy. |
| [Provenance](references/provenance.md) | You need SBOM fields, SLSA provenance, signing, attestation or a verification gate. |
| [Triage](references/triage.md) | A vulnerability is reported and you must decide reachability, exposure and the response. |
| [Failure modes](references/failure-modes.md) | Dependency confusion, typosquatting, lockfile drift, unpinned actions or destructive remediation is suspected. |
| [Sources](references/sources.md) | You need the exact edition, date or claim anchor behind a supply-chain statement. |
| [Trivy](references/trivy.md) | You operate Trivy for image, filesystem, repository, IaC or Kubernetes scans, or set ignore and exit-code policy. |
