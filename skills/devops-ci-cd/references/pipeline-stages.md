# Pipeline stages and artifact promotion

## When to load this reference

Load when you are defining or reviewing the stage sequence, deciding what counts as an artifact identity, adding a promotion or approval gate, or proving that a retried pipeline cannot duplicate a release. Use it with the main skill; it does not replace platform documentation or the project's deployment procedure.

## Stage contract

Write one row per stage before editing workflow files. If a field cannot be filled, the design is incomplete.

| Field | Required content | Example shape |
|---|---|---|
| Name | Verb and object | `build-image`, `publish-package` |
| Trigger | Event and condition | Push to `main`, tag, manual dispatch |
| Inputs | Commit, lockfile, toolchain, prior artifact | Commit SHA plus base image digest |
| Action | Command or reusable action, pinned | Project build command |
| Outputs | Files, digest, report, record | Image digest and SBOM |
| Evidence | What is retained and for how long | Build log, digest, attestation |
| Timeout | Maximum duration before failure | Set per project, not copied |
| Retry | Allowed retries and idempotency rule | Safe to retry publish by digest |
| Owner | Team accountable for the stage | Build or platform team |
| Gate | What blocks the next stage | Required test aggregate and approval |

### Stage boundaries

Keep these decisions distinct even when one workflow file contains them:

1. **Build** turns a verified commit into bytes.
2. **Publish** stores those bytes under an immutable identity.
3. **Promote** selects an already-published identity for an environment.
4. **Approve** authorizes that selection for a sensitive environment.
5. **Deploy** applies the selected identity to that environment.
6. **Verify** reads the running system and reports; it does not mutate.

A job that builds and deploys in one step cannot prove what ran. A job that promotes by rebuilding cannot prove the environments match.

## Artifact identity decision table

| Artifact | Use as identity | Retain | Reject |
|---|---|---|---|
| OCI image | Digest from the registry | Current and previous production digests | Tag, branch, `latest` |
| npm, PyPI, Maven or similar package | Published file hash, or version plus immutable hash | Current and previous known-good versions | Rebuilt version label |
| Static site or bundle | Hash of the bundle contents | Current and previous production bundles | Build timestamp |
| Mobile or desktop binary | Signed binary hash and signing identity | Current and previous release binaries | File name |
| Infrastructure change | Rendered plan hash plus source commit | Plan, approval and apply record | "Same branch" |

A commit SHA identifies source, not necessarily the artifact. Two builds of one commit can differ through timestamps, floating dependencies, base-image updates or environment variables. Use the content digest as the deployment identity and keep the commit as provenance.

## Promotion rules

- Build once per commit. Promote the published digest to each environment in order.
- Record a promotion record: artifact digest, source commit, source environment, target environment, actor, approver and time.
- If the registry requires a per-environment tag, point the tag at the existing digest. Do not rebuild.
- Make promotion reversible: keep the previous environment-to-digest mapping so rollback can select it.
- Refuse promotion when the artifact has no provenance, failed a required scan, or its digest does not match the approved record.
- Do not let an environment-specific build step change application bytes. Rendering configuration at deploy time is allowed; recompiling is not.

### Environment promotion matrix

| From → To | Automated check before promotion | Human approval | Evidence to attach |
|---|---|---|---|
| Pull request → main | Required tests, lint, typecheck, build, scan | Code review | Run identity, commit, check summary |
| Main → staging | Same artifact digest, smoke or integration result | Usually none | Digest, deploy marker, test report |
| Staging → production | Staging verification passed, change record approved | Required for production | Digest, approver, change ticket, rollback target |
| Production → recovery | Recovery plan and data compatibility | Incident or change owner | Digest, plan, data boundary |

Adapt the matrix to the project. Do not mark a gate automated if a human still has to remember it.

## Approval gates

A useful approval shows the approver:

- the exact artifact digest and source commit;
- the environment and intended change window;
- the checks that passed and the evidence links;
- the known risks, migrations and rollback target;
- the identity that will execute the deploy.

Rules that make a gate real:

1. **Separation of duties.** The person who authored or triggered the build should not be the only production approver where policy requires independence.
2. **Environment scope.** Approval applies to one environment and one artifact, not to all future runs.
3. **Expiry.** An approval that is days old and several commits behind is not approval for the current artifact.
4. **No self-service bypass.** Administrators may have a break-glass path, but it must be logged and reviewed.
5. **Freeze awareness.** A freeze window blocks promotion regardless of a green pipeline.
6. **Emergency path.** Document who may bypass, what they must record and when the bypass is reviewed.

## Idempotency and concurrency

| Risk | Control |
|---|---|
| Two deploys race | One concurrency group per environment; cancel or queue per documented policy |
| Retry republishes | Publish by digest; an existing identical digest is a no-op |
| Retry duplicates a migration | Migration job records applied version and refuses a second apply |
| Cancelled run leaves partial state | Apply is declarative and convergent; next run reconciles; no manual half-step |
| Approval replay | Approval bound to digest and run; a new digest requires a new approval |
| Scheduled job overlaps | Lock or skip if a previous run is active; record the decision |

Test the re-run path: run the same pipeline twice against a non-production target and confirm the second run reports no change or an identical digest. For a deployment, confirm the second apply does not create a second release.

## Evidence and retention

| Evidence | Purpose | Minimum retention question |
|---|---|---|
| Pipeline run log | Reconstruct what executed | Long enough to investigate a production incident and meet policy |
| Test and scan reports | Show which checks passed | At least as long as the artifact is deployable |
| Artifact digest and provenance | Tie running bytes to source and build | Life of the artifact plus the audit period |
| Approval record | Show who authorized promotion | Per change-management policy |
| Deploy marker | Correlate behavior with a release | At least the observation window and incident lookback |
| Rollback artifact | Restore the previous known-good state | Until a newer known-good artifact is verified |

Retention is a policy decision, not a vendor default. Name who may delete an artifact and require that a replacement exists first. A retained log that is truncated before the failure, or a scan report with no artifact digest, is weak evidence.

## Deployment handoff

The deploy stage should:

1. Accept the approved digest and environment as explicit inputs.
2. Render manifests, a plan or a diff and fail on an unexpected destructive change.
3. Use an identity scoped to that environment and nothing broader.
4. Apply idempotently with a concurrency guard.
5. Emit a deploy marker with digest, environment, actor and timestamp.
6. Stop and hand off to read-only verification in `devops-deployment`.

It should not run ad-hoc smoke tests that can mutate data, rotate unrelated credentials, provision infrastructure, or rewrite the artifact. If verification fails, the handoff returns a finding; rollback execution belongs to `reliability-rollback`.

## Review checklist

- [ ] Stage table is complete; every stage has an owner and retained evidence.
- [ ] Build, publish, promote, approve and deploy are separate.
- [ ] One immutable artifact identity is used from build to runtime.
- [ ] Promotion points at an existing digest and records approver and target.
- [ ] Retry and concurrency behavior was reasoned through, not assumed.
- [ ] Approval scope, expiry, freeze and emergency path are documented.
- [ ] Retention covers rollback and audit needs.
- [ ] The deploy stage is environment-explicit and hands off to verification.
- [ ] No command in the reviewed change was executed against production.

## Sources

- The Twelve-Factor App, *Build, release, run*, 2017. https://12factor.net/build-release-run — accessed 2026-12-08.
- SLSA, *Build track basics*, specification v1.2, Approved. https://slsa.dev/spec/v1.2/build-track-basics — accessed 2026-12-08.
- SLSA, *Producing artifacts*, specification v1.2. https://slsa.dev/spec/v1.2/build-requirements — accessed 2026-12-08.
- GitHub, *Workflow syntax for GitHub Actions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitLab, *Environments*, living. https://docs.gitlab.com/ci/environments/ — accessed 2026-12-08.
- NIST, *SP 800-218, SSDF Version 1.1*, 2022-02-03. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
