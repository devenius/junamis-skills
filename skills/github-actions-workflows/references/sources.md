# Workflow source register

## When to load this reference

Load when you need to support a workflow-behavior claim, check whether a statement is documented or inferred, or record the version evidence behind a review. Prefer the repository's actual workflow files and the current official documentation.

## Register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) | `on`, filters, jobs, steps, `needs`, strategy, concurrency, permissions | Living docs | 2026-12-08 |
| [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) | Activity types, refs, fork behavior, merge queue, schedule | Living docs | 2026-12-08 |
| [Contexts](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts) | Context names, properties and availability | Living docs | 2026-12-08 |
| [Expressions](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions) | Operators, functions, status checks, coercions | Living docs | 2026-12-08 |
| [Running variations of jobs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations) | Matrix, `include`, `exclude`, `fail-fast`, `max-parallel` | Living docs | 2026-12-08 |
| [Control workflow concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency) | Groups, cancellation, `queue`, fallback values | Living docs | 2026-12-08 |
| [Dependency caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching) | Keys, scope, low-trust defaults, `cache-mode`, eviction | Living docs | 2026-12-08 |
| [Workflow artifacts](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts) and [Store and share data](https://docs.github.com/en/actions/tutorials/store-and-share-data) | Artifact versus cache, retention, digest, handoff | Living docs | 2026-12-08 |
| [Reuse workflows](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows) | `workflow_call`, inputs, secrets, outputs, nesting | Living docs | 2026-12-08 |
| [Metadata syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax) | Composite actions, runtimes, inputs and outputs | Living docs | 2026-12-08 |
| [Enabling debug logging](https://docs.github.com/en/actions/how-tos/monitor-workflows/enable-debug-logging) | `ACTIONS_STEP_DEBUG`, `ACTIONS_RUNNER_DEBUG`, `runner.debug` | Living docs | 2026-12-08 |
| [actions/checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1) | Default fork-checkout block, `allow-unsafe-pr-checkout` | 2026-07-20 | 2026-12-08 |
| [actions/cache v6.1.0](https://github.com/actions/cache/releases/tag/v6.1.0) | Cache action major, ESM action, Node 24 runner requirement | 2026-06-26 | 2026-12-08 |
| [actions/setup-node v7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0) | Cache outputs, ESM action, Node runtime lineage | 2026-12-02 | 2026-12-08 |
| [actions/upload-artifact v7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2) | Direct upload, immutable names, Node 24 runner requirement | 2026-10-07 | 2026-12-08 |

## Version and edition notes

- **Action majors are not the platform.** `actions/checkout` 7.0.1, `setup-node` 7.2.0 and `upload-artifact` 7.0.2 are current anchors at the time of writing. A repository may deliberately stay on an older major; read the actual `uses` line.
- **Node 24 actions need a current runner.** `upload-artifact` v6 and later run on Node 24 and require a recent Actions Runner; a self-hosted fleet can lag. `setup-node` and `checkout` moved to ESM in their v7 lineage.
- **`ubuntu-latest` moves.** The runner image and preinstalled tools change independently of the workflow. Pin a specific image label when reproducibility matters.
- **github.com and GitHub Enterprise Server differ.** Some events, policies, environment features and reusable-workflow syntax (`$/`) are unavailable or gated on GHES. Confirm the edition.
- **Policy defaults change.** An Actions event policy can block a trigger without a YAML edit; the `pull_request_target` default policy is an example.
- **Cache and artifact limits are configuration.** Retention, storage caps and rate limits vary by plan and repository. Read the setting rather than quoting a fixed number.
- **Matrix and filter edge cases are documented but easy to miss.** A diff over 1,000 commits or a timeout can force a run; a diff over 3,000 files can miss a match. Do not reduce a filter to a one-line summary.

## How to use sources

1. Open the workflow and the last failing run before citing a page.
2. State the event, ref, action major and runner image the claim depends on.
3. Separate documented behavior from observed behavior and from inference.
4. Cite the mechanism, not a copied YAML snippet that may be stale.
5. Do not cite a page you did not open; leave the claim unverified instead.
6. Record the access date for living documentation.
7. Prefer primary sources: GitHub docs for platform behavior, action repositories for action inputs, and the repository for what is configured.

## What this reference does not source

- Threat modeling and control selection: `github-actions-security`.
- Environment authorization and release mechanics: `github-actions-releases`.
- Vendor-neutral stage design: `devops-ci-cd`.
- Application test design: `testing` and its children.

## Sources

- GitHub, *Workflow syntax for GitHub Actions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub, *Events that trigger workflows*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows — accessed 2026-12-08.
- GitHub, *Contexts reference*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/contexts — accessed 2026-12-08.
- GitHub, *Evaluate expressions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/expressions — accessed 2026-12-08.
- GitHub, *Running variations of jobs*, living. https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations — accessed 2026-12-08.
- GitHub, *Control workflow concurrency*, living. https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency — accessed 2026-12-08.
- GitHub, *Dependency caching reference*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching — accessed 2026-12-08.
- GitHub, *Workflow artifacts*, living. https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts — accessed 2026-12-08.
- GitHub, *Store and share data with workflow artifacts*, living. https://docs.github.com/en/actions/tutorials/store-and-share-data — accessed 2026-12-08.
- GitHub, *Reuse workflows*, living. https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows — accessed 2026-12-08.
- GitHub, *Metadata syntax*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax — accessed 2026-12-08.
- GitHub, *Enabling debug logging*, living. https://docs.github.com/en/actions/how-tos/monitor-workflows/enable-debug-logging — accessed 2026-12-08.
- `actions/cache` v6.1.0, 2026-06-26. https://github.com/actions/cache/releases/tag/v6.1.0 — accessed 2026-12-08.
- `actions/checkout` v7.0.1, 2026-07-20. https://github.com/actions/checkout/releases/tag/v7.0.1 — accessed 2026-12-08.
- `actions/setup-node` v7.2.0, 2026-12-02. https://github.com/actions/setup-node/releases/tag/v7.2.0 — accessed 2026-12-08.
- `actions/upload-artifact` v7.0.2, 2026-10-07. https://github.com/actions/upload-artifact/releases/tag/v7.0.2 — accessed 2026-12-08.
