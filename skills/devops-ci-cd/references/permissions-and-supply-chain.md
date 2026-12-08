# Permissions and supply chain

## When to load this reference

Load when reviewing workflow token scopes, federation to a cloud or registry, fork and pull-request handling, third-party action pinning, provenance or secret injection. Load it before approving any pipeline that can write to a registry, repository or production environment.

## Trust model

Every object a pipeline executes is a dependency with the pipeline's authority:

| Object | Trust question | Default treatment |
|---|---|---|
| First-party source | Reviewed and from the protected branch? | Checkout the exact commit; require review |
| Third-party action or plugin | Pinned to an immutable reference? Source audited? | Pin to full commit SHA or platform lockfile; review |
| Reusable workflow | Same repository or external? Which ref? | Pin external workflows; limit secrets passed |
| Container image | Digest-pinned? From a trusted registry? | Pin digest; verify provenance where required |
| Package dependency | Lockfile present and enforced? | Install from lockfile, not a floating range |
| Pull-request content | Trusted contributor or fork? | Treat as hostile until proven otherwise |
| Cache entry | Who could write it? | Separate privileged and unprivileged cache scopes |
| Artifact from another run | Was that run privileged or untrusted? | Do not consume across the trust boundary |

A pipeline is only as trustworthy as the least-pinned object it executes with a write token.

## Token permissions

Start from no permissions and add what a job needs.

| Job type | Typical reads | Typical writes | Never |
|---|---|---|---|
| Checkout and test | Repository contents | None | Packages, deployments, cloud roles |
| Build | Contents, cache | None, or artifact storage scoped to the job | Production deploy credentials |
| Publish | Contents, packages | Package registry for this artifact | Repository contents, production |
| Promote | Artifact metadata, environments | Deployment status or promotion record | Build or rebuild authority |
| Deploy | Environment-scoped config | Deployment target only | Repository contents, unrelated environments |
| Verify | Read-only telemetry and endpoint access | None | Any mutation |

Rules:

1. Set the top-level default to read-only, then grant writes per job. A job added later must not inherit broad write access by accident.
2. Separate production credentials from build credentials. A build job that can deploy makes every dependency a production risk.
3. Prefer short-lived federated credentials over stored keys. Scope trust to the repository, ref, environment and, where supported, the workflow identity.
4. Do not pass all repository secrets to a reusable workflow. Pass only the named secret that workflow needs.
5. Review the platform's current permission names and defaults; they differ by product, edition and version.

### Federation checklist

- [ ] The trust policy names the exact repository and branch, tag or environment.
- [ ] The audience is the platform's documented value, not a guess.
- [ ] The role or scope is limited to the target resource.
- [ ] The token lifetime covers the job but not a day.
- [ ] A token from a pull-request run cannot assume the production role.
- [ ] The claim format was checked against current platform documentation; default claims have changed over time.
- [ ] Failure to obtain a token fails the job rather than falling back to a stored key.

## Fork and untrusted-input hazards

| Pattern | Risk | Safer design |
|---|---|---|
| Privileged trigger checks out fork code | Attacker code runs with write token and secrets | Unprivileged build on the fork event; privileged job handles metadata only |
| Event field interpolated into `run` | Shell injection through title, branch or comment | Pass through an environment variable or action argument; quote variables |
| Artifact downloaded from an untrusted run | Poisoned artifact executed in a privileged job | Do not cross the boundary; rebuild from trusted source or require approval |
| Self-hosted runner on a public repository | Persistent compromise and secret theft | Do not run untrusted code there; use ephemeral isolated runners |
| Secrets available to all jobs | Any compromised dependency reads them | Environment-scoped secrets released only after approval |
| Workflow file editable by fork | Bypass of checks and approval | Require review and CODEOWNERS for pipeline paths; protect the branch |
| Pull request can modify the pipeline that tests it | The test is controlled by the change | Evaluate the base-branch workflow for privileged steps; separate test and deploy |

Treat branch names, commit messages, pull-request titles and issue bodies as attacker-controlled strings. Treat any artifact, cache or report produced by an untrusted run as untrusted input.

## Pinning

| Reference | Immutable? | Action |
|---|---|---|
| Full commit SHA | Yes, unless the repository rewrites history | Preferred for actions and reusable workflows |
| Platform lockfile resolving transitive actions | Yes, if verified at run time | Preferred where the platform supports it |
| Published immutable release tag | Platform-dependent | Accept only when the platform guarantees immutability |
| Moving major tag such as `v3` | No | Reject for privileged jobs; record a time-boxed exception if unavoidable |
| Container `latest` or floating tag | No | Replace with digest |
| Version range in a package manifest | No | Install from a committed lockfile |

Pinning slows update flow. Pair it with an automated update path that opens reviewed changes, and record who approves the update. An unpinned reference with no owner is an unreviewed remote-execution channel.

## Provenance and evidence

Use provenance to answer: which source, which build process, which builder and which inputs produced these bytes?

| Question | Evidence |
|---|---|
| What source was built? | Commit SHA and repository identity |
| Who built it? | Builder identity and run record |
| How was it built? | Build definition, toolchain and parameters |
| Can the record be trusted? | Signature or attestation from the build platform |
| Does the deployed artifact match? | Digest comparison at the target |
| What is inside? | SBOM tied to the same digest |

A provenance attestation that is generated but never verified is documentation, not a control. A digest without provenance cannot explain how the artifact was produced. A signature over a mutable tag proves little.

SLSA v1.2 describes Build levels L0–L3: no guarantees, provenance exists, signed provenance from a hosted platform, and a hardened build platform. Use the levels to describe a target, not to claim compliance without checking the builder's actual controls.

## Secret handling in pipelines

- Store secret values in the platform's secret store, not in the repository, workflow file, build argument or container image.
- Inject at runtime through the narrowest mechanism the platform supports: environment-scoped secret, mounted file or short-lived token.
- Mask derived values too. A token transformed or encoded may no longer match the store's redaction pattern.
- Do not echo a secret to debug a failure. Print the variable name, length or a fixed fingerprint instead.
- Keep secrets out of cache keys, artifact names, test fixtures, logs, error trackers and pull-request comments.
- Scope each secret to one environment and one workload. A shared production key in staging turns a preview compromise into a production incident.
- Rotate after any suspected exposure before cleaning logs or history. Report location and type, never the value.

## Review checklist

- [ ] Every job has an explicit permission set; top-level default is read-only.
- [ ] Production authority is absent from build and pull-request jobs.
- [ ] Federation trust is scoped by repository, ref and environment.
- [ ] All third-party actions, workflows and images are pinned; exceptions are owned.
- [ ] Fork and privileged-trigger paths cannot execute untrusted code with secrets.
- [ ] Untrusted event fields never reach a shell unquoted.
- [ ] Secrets are environment-scoped and injected as references or files.
- [ ] Provenance is generated and verified where the risk requires it.
- [ ] A secret exposure has a revoke-first procedure and an owner.
- [ ] The review did not print, test or copy any secret value.

## Sources

- GitHub, *Secure use reference*, living. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
- GitHub, *OpenID Connect*, living. https://docs.github.com/en/actions/concepts/security/openid-connect — accessed 2026-12-08.
- GitHub, *Workflow syntax for GitHub Actions — permissions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- OpenSSF, *Scorecard checks: Dangerous-Workflow, Token-Permissions, Pinned-Dependencies*, living. https://github.com/ossf/scorecard/blob/main/docs/checks.md — accessed 2026-12-08.
- SLSA, *Specification v1.2*, Approved. https://slsa.dev/spec/v1.2/ — accessed 2026-12-08.
- SLSA, *Build track basics*, v1.2. https://slsa.dev/spec/v1.2/build-track-basics — accessed 2026-12-08.
- NIST, *SP 800-218, SSDF Version 1.1*, 2022-02-03. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
- GitLab, *Environments — CI/CD variables*, living. https://docs.gitlab.com/ci/environments/ — accessed 2026-12-08.
