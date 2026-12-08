# GitHub Actions source register

## When to load this reference

Load when you need to support a platform claim, record review evidence, check which edition or version a statement applies to, or decide whether a behavior is documented, observed or assumed. Prefer the repository's actual configuration and the current official documentation over this register.

## Register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) | `on`, filters, jobs, steps, permissions, matrices, concurrency, reusable workflows | Living docs | 2026-12-08 |
| [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) | Activity types, refs, fork behavior, merge queue, schedule | Living docs | 2026-12-08 |
| [Contexts](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts) | Context names, properties, availability | Living docs | 2026-12-08 |
| [Expressions](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions) | Operators, functions, status checks, coercions | Living docs | 2026-12-08 |
| [Dependency caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching) | Keys, scope, low-trust defaults, `cache-mode`, limits | Living docs | 2026-12-08 |
| [Workflow artifacts](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts) and [Store and share data](https://docs.github.com/en/actions/tutorials/store-and-share-data) | Artifact versus cache, retention, digest validation | Living docs | 2026-12-08 |
| [Reuse workflows](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows) | `workflow_call`, inputs, secrets, outputs, nesting | Living docs | 2026-12-08 |
| [Metadata syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax) | Composite actions, action runtimes, inputs and outputs | Living docs | 2026-12-08 |
| [Managing environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) | Reviewers, wait timer, branch rules, environment secrets | Living docs | 2026-12-08 |
| [Secure use](https://docs.github.com/en/actions/reference/security/secure-use) | Token scope, secrets, injection, pinning, runners | Living docs | 2026-12-08 |
| [Securely using pull_request_target](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target) | Privileged fork event, checkout protection, cache scope | Living docs | 2026-12-08 |
| [OpenID Connect](https://docs.github.com/en/actions/concepts/security/openid-connect) | Short-lived credentials, token claims, subject format | Living docs | 2026-12-08 |
| [actions/checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1) | Default fork-checkout block, `allow-unsafe-pr-checkout` | 2026-07-20 | 2026-12-08 |
| [actions/setup-node v7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0) | Cache outputs, ESM action, Node runtime lineage | 2026-12-02 | 2026-12-08 |
| [actions/upload-artifact v7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2) | Direct upload, artifact package, Node 24 runner requirement | 2026-10-07 | 2026-12-08 |
| [actions/runner v2.338.2](https://github.com/actions/runner/releases/tag/v2.338.2) | Current runner release, progressive rollout | 2026-10-26 | 2026-12-08 |

## Version and edition notes

- **github.com and GitHub Enterprise Server are not identical.** Events, environment protection, OIDC claims, attestations, policies and runner images can differ by edition and server version. Confirm the detected server version.
- **Plan and visibility change environment behavior.** Environment protection and environment secrets are limited on some plans and for private repositories. Do not assume a feature because the docs describe it.
- **The OIDC default subject format changed.** Repositories created after 2026-07-15 use an immutable default subject that includes owner and repository IDs; older repositories and GitHub Enterprise Server may use the previous format. Match the actual claim.
- **Action runtimes and runner versions move independently.** `actions/checkout` 7.0.1, `setup-node` 7.2.0 and `upload-artifact` 7.0.2 are current anchors at the time of writing, not permanent versions. Node 24 actions require a current runner; a self-hosted fleet may lag.
- **`ubuntu-latest` is a moving label.** Pin a specific image when the toolchain matters, and re-check the image contents after a runner-image update.
- **Policy defaults change.** GitHub can introduce or enforce an Actions event policy, such as the `pull_request_target` default policy. A workflow that worked before a policy change can be blocked without a YAML edit.
- **Cache limits are plan- and repository-dependent.** Unused entries expire, repository storage is capped and billing can apply. Read the current setting rather than assuming a number.

## How to use sources

1. **Read the repository first.** Inspect workflow files, runner configuration, environments and recent runs before citing a page.
2. **State the platform and edition.** "GitHub Actions on github.com" is a different claim from "GitHub Enterprise Server 3.x".
3. **Separate documented, observed and assumed.** Label an assumption and never present it as tested behavior.
4. **Cite the mechanism, not a copied snippet.** A rule such as "pin to a full commit SHA" survives version changes better than pasted YAML.
5. **Do not cite a page you did not open.** If a source is unreachable, leave the claim unverified.
6. **Record the access date.** Living documentation changes without a version announcement.
7. **Prefer primary sources.** Platform documentation for behavior, action repositories for action inputs, and the repository itself for what is configured.

## What this family does not source

- Detailed workflow authoring and debugging: `github-actions-workflows`.
- Threat modeling and control selection: `github-actions-security`.
- Release authorization, OIDC provider setup and provenance: `github-actions-releases`.
- Vendor-neutral pipeline design: `devops-ci-cd`.
- Post-deploy verification: `devops-deployment`.
- Secret lifecycle and incident response: `security-secrets`.

## Sources

- GitHub, *Workflow syntax for GitHub Actions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub, *Events that trigger workflows*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows — accessed 2026-12-08.
- GitHub, *Contexts reference*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/contexts — accessed 2026-12-08.
- GitHub, *Evaluate expressions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/expressions — accessed 2026-12-08.
- GitHub, *Dependency caching reference*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching — accessed 2026-12-08.
- GitHub, *Workflow artifacts*, living. https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts — accessed 2026-12-08.
- GitHub, *Reuse workflows*, living. https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows — accessed 2026-12-08.
- GitHub, *Metadata syntax*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax — accessed 2026-12-08.
- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitHub, *Secure use reference*, living. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
- GitHub, *Securely using pull_request_target*, living. https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target — accessed 2026-12-08.
- GitHub, *OpenID Connect*, living. https://docs.github.com/en/actions/concepts/security/openid-connect — accessed 2026-12-08.
- `actions/checkout` v7.0.1, 2026-07-20. https://github.com/actions/checkout/releases/tag/v7.0.1 — accessed 2026-12-08.
- `actions/setup-node` v7.2.0, 2026-12-02. https://github.com/actions/setup-node/releases/tag/v7.2.0 — accessed 2026-12-08.
- `actions/upload-artifact` v7.0.2, 2026-10-07. https://github.com/actions/upload-artifact/releases/tag/v7.0.2 — accessed 2026-12-08.
- `actions/runner` v2.338.2, 2026-10-26. https://github.com/actions/runner/releases/tag/v2.338.2 — accessed 2026-12-08.
