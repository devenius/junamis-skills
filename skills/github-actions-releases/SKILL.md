---
name: github-actions-releases
description: "Design and review GitHub Actions release paths: environment protection with required reviewers, OIDC federation to clouds and registries, one immutable artifact identity, provenance and artifact attestations, tags and GitHub releases, publish authentication, release verification and failed-release response. Use when a green build must become an authorized, verifiable release. Excludes post-deploy health verification, version policy and general pipeline design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: github-actions
  category: infrastructure-devops
  kind: capability
---

# GitHub Actions releases

## Purpose and activation

Outcome: a reviewed commit becomes one artifact with a known digest, an approval-gated job publishes it under short-lived authority, a tag and GitHub release point at the same commit, provenance is attached, and a consumer can verify the result. The deliverable is the release path, the evidence it produces and the exact user actions for environment setup, tagging, publishing and deployment.

Activate this skill when:

- A workflow needs a production environment, required reviewers, a wait timer or deployment branch rules.
- A release job authenticates to a cloud or registry with `id-token: write` and OIDC.
- A release must be immutable, signed, attested or accompanied by an SBOM.
- A tag, GitHub release, release asset or package publication needs a safe sequence.
- Publish credentials are long-lived tokens, a personal access token or a shared secret.
- A release failed after publication and you need a deprecation, yank or new-patch response.
- You must verify an existing release's tag, commit, asset digest or attestation read-only.

## When not to use

- **Post-deploy health checks, smoke tests, canaries and rollback execution.** Use `devops-deployment` and `reliability-rollback`.
- **Choosing the version, writing the changelog or deciding a semver bump.** Use `devops-release`.
- **General trigger, matrix, cache or artifact mechanics.** Use `github-actions-workflows`.
- **Token permissions, injection, pinned actions and untrusted input.** Use `github-actions-security`; this skill consumes its permission model.
- **Cloud IAM roles, workload identity pools, registry trust-policy syntax or network paths.** Use `devops-infrastructure`.
- **Credential storage, rotation, revocation and leak response.** Use `security-secrets`.
- **SBOM generation, dependency risk and the full provenance programme.** Use `security-supply-chain`.
- **Building the application or designing CI stages.** Use the owning application skill and `devops-ci-cd`.
- **Creating environments, tagging, publishing, approving or deploying.** The user performs those actions; this skill prepares, reviews and verifies read-only.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Platform | GitHub.com or GHES and version, plan, repository visibility, whether environments, immutable releases and artifact attestations are available. |
| Release trigger | Tag push, GitHub release event, `workflow_dispatch`, schedule or reusable workflow; who can start it and from which ref. |
| Artifact identity | Current tag, image digest, package tarball hash or build number; whether the same bytes are promoted or rebuilt. |
| Environments | Names, required reviewers, prevent self-review, wait timer, deployment branch/tag rules, admin bypass, environment secrets and variables. |
| OIDC | Provider, role or registry audience, subject format and claims in the trust policy, whether custom claims or immutable subjects are in use. |
| Publish auth | `GITHUB_TOKEN` with `packages: write`, environment secret, OIDC trusted publishing, GitHub App token or personal access token. |
| Provenance | Attestation action and version, `id-token`/`attestations`/`artifact-metadata` permissions, SBOM source, signature verification gate. |
| Release mechanics | Draft or published release, immutable-release setting, tag protection or ruleset, release assets, latest/prerelease flags. |
| Verification | `gh` version and login state, `gh attestation verify`, `gh release verify`, `gh release verify-asset`, consumer policy. |
| Failure policy | Known-good artifact, registry yank or deprecate rules, tag reuse policy, incident owner and notification path. |

Confirm the edition before promising a feature. Artifact attestations are available for public repositories on current plans, for private or internal repositories on GitHub Enterprise Cloud, and are not supported on GHES. Immutable releases and environment features also depend on plan and visibility.

## Workflow

1. **Freeze the release identity.** Record the commit SHA, version, intended tag, artifact digest and target environment before changing anything. If the tree is dirty or the digest is unknown, stop with `blocked`.
2. **Build once, promote the same bytes.** Build in an unprivileged job, publish by digest, and make every later job consume that digest. Never rebuild for staging, production or a re-run.
3. **Configure the environment before the workflow depends on it.** Create the production environment in repository settings, add required reviewers, enable prevent self-review, restrict deployment branches or tags, and disable administrator bypass. A workflow cannot create a protected environment by naming one; it only creates an unprotected environment.
4. **Separate build, publish and deploy jobs.** The build job gets `contents: read`. The publish job gets only the registry or package scope it needs. The deploy job gets the environment and the deployment credential. No job inherits production authority from another.
5. **Federate instead of storing keys.** Put `id-token: write` on the publish or deploy job only, require an environment on that job, and scope the provider trust policy to repository, ref or tag, environment and, where used, the reusable workflow. Remove long-lived cloud keys.
6. **Publish immutably.** Push the image by digest or publish the package version once. Do not overwrite a tag or version. Record the registry digest or tarball hash in the run summary and release record.
7. **Attest the artifact.** Generate build provenance with `actions/attest` after the artifact exists, using the digest as the subject. Attach an SBOM attestation where the project produces one. Treat attestation as evidence, not as a substitute for verification.
8. **Create the tag and release from the same commit.** Prefer a draft release, attach every asset, verify the digests, then publish. With immutable releases enabled, the tag and assets lock at publication; the tag cannot be moved while the release exists, and its name cannot be reused after deletion.
9. **Verify from the consumer side.** Run `gh attestation verify` and `gh release verify` where the feature exists, and compare the release asset to the local file with `gh release verify-asset`. Record the identity, digest and result.
10. **Rehearse failure.** Simulate a rejected approval, a failed publish, a duplicate version, a cancelled run and a wrong digest. Confirm the tag is not moved, the version is not reused and the known-good artifact remains available.
11. **Report and stop.** Return the release path, evidence, commands actually run, unverified steps and the exact user actions for environment setup, tag, publish and deploy. Never claim a release was created.

### Environment controls

| Control | Effect | What to verify |
|---|---|---|
| Required reviewers | Job waits for approval; up to six people or teams, one approval needed | Reviewers are separate from the release author; prevent self-review is on |
| Wait timer | Runs from the initial job trigger; with reviewers, the job starts only after the timer elapses and approval is granted | Duration matches the change risk; do not model it as a fresh delay after approval |
| Deployment branches and tags | Only named refs may deploy | The release ref is allowed and no wildcard admits feature branches |
| Administrator bypass | Admins can skip protection when enabled | Disabled for production |
| Environment secrets | Released to the job only after rules pass | No production secret is available to build or pull-request jobs |
| Custom protection rules | GitHub App rules add checks | The app and rule are owned and reviewed |

### OIDC claim boundary

| Claim | Typical use | Caution |
|---|---|---|
| `sub` | Primary trust condition | Match the exact repository and context; a wildcard admits other refs or repositories |
| `aud` | Restricts the intended audience | Use the provider's documented audience, not an arbitrary value |
| `environment` | Requires the job to use the named environment | Stronger when combined with required reviewers |
| `ref`, `ref_type` | Restricts branches or tags | A tag can be moved unless protected or immutable |
| `job_workflow_ref` | Pins a reusable workflow | Useful for central release workflows across repositories |
| `repository_id`, `repository_owner_id` | Rename-resistant identity | Prefer where the provider supports numeric IDs |
| `event_name` | Excludes pull-request events | Do not rely on it alone |
| `runner_environment` | Distinguishes hosted and self-hosted | Self-hosted runners need separate isolation |

Repositories created after 2026-07-15 use an immutable default subject format that includes owner and repository IDs; older repositories keep the previous format unless they opt in. The immutable format is not available on GHES. Read the subject your workflow actually presents before writing the trust policy.

### Publish authentication

| Mechanism | Use when | Trade-off |
|---|---|---|
| `GITHUB_TOKEN` with `packages: write` | Publishing to GitHub Packages in the same repository | Scoped to the repository and job; cannot reach another repository's packages |
| OIDC trusted publishing | Registry supports GitHub OIDC, such as npm or PyPI | No stored token, but the registry must support the exact workflow and environment |
| Environment secret | Registry or cloud has no OIDC support | Gated by reviewers, but still long-lived and must be rotated |
| GitHub App installation token | Cross-repository or organization automation | Short-lived and fine-grained; needs an app owner and private key custody |
| Personal access token | Last resort | Tied to a person, broad and long-lived; avoid for releases |

## Correctness, security and operations

- **One digest, everywhere.** The approved digest, the published digest, the release asset and the deployed digest must match. A passing build is not a release.
- **Approval must see the artifact.** The reviewer should see the commit, digest, version and evidence, not only a green check.
- **Environment protection is configuration, not YAML.** A workflow that names an environment does not create reviewers, branch rules or a wait timer.
- **Immutable means irreversible.** Once an immutable release is published, the tag cannot move and assets cannot be changed or deleted while the release exists. Deleting the release allows tag deletion, but the tag name cannot be reused.
- **Attestation without verification is informational.** Say so when no consumer gate checks the attestation.
- **Private and GHES limits.** Private-repository attestations require GitHub Enterprise Cloud, and artifact attestations are not supported on GHES. Confirm immutable-release support on the detected GHES version rather than assuming it. Record the gap and use digest plus checksums or another signing mechanism.
- **Re-runs must be idempotent.** A re-run that attempts to publish an existing version should fail closed or no-op, not overwrite.
- **Version policy is elsewhere.** This skill consumes the version and changelog from `devops-release`; it does not choose the bump.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Rebuild after approval | The published digest differs from the approved digest | Stop promotion, publish the approved digest, redeploy it, and remove the rebuild step |
| Approval bypassed | A run reaches production without the required reviewer | Freeze deploys, record the actor and path, disable admin bypass, review the change |
| Tag before verification | The tag exists but the artifact failed checks | Stop; do not move a protected or immutable tag; publish a new patch and document the bad tag |
| Duplicate version | The registry or release already has the version | Do not overwrite; choose a new version with the owner and record why |
| OIDC trust too broad | Any repository or branch can assume the release role | Narrow the subject and audience, review role sessions, rotate exposed long-lived keys |
| Attestation mismatch | The subject digest differs from the release asset | Treat the release as unverified; rebuild or re-attest the exact asset, then re-verify |
| Unsigned or unverified release | Attestations exist but no gate checks them | Add a consumer verification gate or label the evidence informational |
| Publish token exposed | A registry token or app key appears in a log or artifact | Stop, require revocation and scope assessment, rotate, audit publications |
| Immutable release mistake | A wrong asset or note was published | Publish a new patch; edit only notes or flags if allowed; do not attempt to reuse the tag |
| GHES feature gap | Immutable releases or attestations are unavailable | Record the gap; use digest pinning, checksums and an external signature if required |

If a release is already public and wrong, prefer a new patch and a deprecation record over deletion. If a credential may be exposed, stop and require revocation before cleanup.

## Verification and completion criteria

Run only after the user has published, and only read-only:

```bash
gh release verify <tag>
gh release verify-asset <tag> <local-artifact>
gh attestation verify <artifact> -R <owner>/<repo>
gh attestation verify oci://<registry>/<image>:<tag> -R <owner>/<repo>
```

Inspect and record:

- The tag points at the intended commit; the release target and tag agree.
- The release asset digest matches the local artifact and the approved digest.
- The attestation subject digest matches the artifact and the expected repository, workflow and commit.
- The immutable flag is present where the feature is available; if absent, say so.
- The publish job's permissions and environment match the intended boundary.
- The release is idempotent on re-run and the known-good prior artifact remains available.
- Every command that was not run is listed as unverified; no tag, publish, approval or deploy is claimed.

Complete when the artifact is built once and identified by digest, the production environment has real reviewers and no bypass, publish authority is short-lived and scoped, provenance is attached and verified or explicitly informational, the tag and release point at the same commit, and the failed-release path is documented.

## Related first-party skills

- `github-actions` — family entry point for the workflow and environment model.
- `github-actions-workflows` — trigger, job, matrix, artifact and reusable-workflow mechanics.
- `github-actions-security` — token permissions, pinned actions, untrusted input and secret boundaries.
- `devops-release` — version policy, changelog and release-candidate record.
- `devops-deployment` — post-deploy health, smoke tests and canary verification.
- `devops-ci-cd` — stage contracts, artifact promotion and deployment handoff.
- `devops-environments` — environment inventory, parity and configuration separation.
- `devops-infrastructure` — cloud roles, OIDC trust policy and registry infrastructure.
- `security-supply-chain` — SBOM, provenance policy and dependency trust.
- `security-secrets` — publish token storage, rotation and leak response.
- `git` — tags, refs and commit identity behind the release.
- `reliability-rollback` — executing a rollback after a bad release.
- `reliability-incident-response` — incident command if users are affected.
- `docker-images` — image build and digest identity when the artifact is a container.

## External recommendations

None. Environment features, attestation support, immutable releases and registry authentication differ by plan, edition and provider, and a third-party release action or workflow template would be an unpinned dependency. The first-party fallback is this skill, its references and the official GitHub documentation. Review any proposed action as code before use.

## Sources

- GitHub Docs, *Managing environments for deployment*, living — required reviewers, wait timer, branch rules, environment secrets. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitHub Docs, *OpenID Connect reference*, living — claims, subject formats and `id-token: write`. https://docs.github.com/en/actions/reference/security/oidc — accessed 2026-12-08.
- GitHub Docs, *Artifact attestations*, living — SLSA Build L2, Sigstore and verification. https://docs.github.com/en/actions/concepts/security/artifact-attestations — accessed 2026-12-08.
- GitHub Docs, *Using artifact attestations to establish provenance for builds*, living — `actions/attest`, permissions and `gh attestation verify`. https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations — accessed 2026-12-08.
- GitHub Docs, *Immutable releases*, living — tag and asset locking, release attestation and draft-first flow. https://docs.github.com/en/code-security/supply-chain-security/understanding-your-software-supply-chain/immutable-releases — accessed 2026-12-08.
- GitHub Docs, *Managing releases in a repository*, living — draft, tag, assets and publish. https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository — accessed 2026-12-08.
- GitHub Docs, *Verifying the integrity of a release*, living — `gh release verify` and `gh release verify-asset`. https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/verify-release-integrity — accessed 2026-12-08.
- `actions/attest` v4.2.2 README — provenance, SBOM and custom attestation modes, permissions and limits. https://github.com/actions/attest — accessed 2026-12-08.
- npm Docs, *Trusted publishing with OIDC*, living — GitHub Actions OIDC publishing, environment binding and provenance. https://docs.npmjs.com/trusted-publishers — accessed 2026-12-08.
- SLSA, *Build track basics v1.2*, approved — L1–L3 and provenance requirements. https://slsa.dev/spec/v1.2/build-track-basics — accessed 2026-12-08.
- NIST SP 800-218, *Secure Software Development Framework 1.1*, 2022-02 — secure release and integrity practices. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Environments and OIDC](references/environments-and-oidc.md) | You are configuring reviewers, branch rules or a cloud/registry trust policy. |
| [Immutable release](references/immutable-release.md) | You need the artifact, attestation, tag, release and verification sequence. |
| [Publish authentication](references/publish-auth.md) | You are choosing between `GITHUB_TOKEN`, OIDC trusted publishing, an environment secret, an app token or a PAT. |
| [Failure modes](references/failure-modes.md) | A release is duplicated, unverified, wrongly approved or already public and wrong. |
| [Sources](references/sources.md) | You need the dated register or the plan and edition boundaries. |
