---
name: vercel
description: "Deploy and operate applications on Vercel as a family entry point: project and framework detection, the build-versus-runtime model, environments, domains, functions, previews, caching, observability, cost and rollback, plus when to route to vercel-deployment or vercel-operations. Use for a broad Vercel task, an unclassified platform decision, or to select the right child capability. Read-only; the user changes and applies."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vercel
  category: infrastructure-devops
  kind: framework
---

# Vercel

## Purpose and activation

Outcome: a Vercel decision whose project, framework, environment, region, function model, caching layers and cost boundary are known; whose failure and rollback path is named; and whose next step is routed to the capability that owns it.

This is the family entry point. It owns reasoning that spans the children `vercel-deployment` and `vercel-operations`: the platform model, project and framework detection, the build-versus-runtime split, environments, and selection among the children and cross-domain skills. It does not re-teach their procedures.

Activate when:

- A Vercel task is broad, multi-concern or not yet classified: "review our Vercel setup", "why is this deployment slow and expensive", "which environment should this go in".
- You must establish the project, team, framework, environment, region or function model before any change.
- A request mixes deployment, runtime, caching, observability and cost concerns and must be split before work starts.
- You must decide whether a task belongs to `vercel-deployment`, `vercel-operations`, a framework skill such as `nextjs*` or `vite*`, or a cross-domain skill such as `frontend*` or `devops*`.

## When not to use

- **The task is build settings, output, monorepo roots, environment variables and secrets, preview versus production promotion, domains or rollback.** Use `vercel-deployment`.
- **The task is function limits, edge versus Node runtime, caching and ISR boundaries, observability, cost or an incident.** Use `vercel-operations`.
- **The task is Next.js rendering, routing, caching or deployment conventions.** Use the matching `nextjs*` skill, such as `nextjs-deployment` or `nextjs-caching`.
- **The task is Vite configuration, builds or testing.** Use `vite`, `vite-configuration` or `vite-builds`.
- **The task is generic CI/CD, environments or release process that happens to target Vercel.** Use `devops-ci-cd`, `devops-environments` or `devops-release`.
- **The task is framework-agnostic frontend behavior.** Use `frontend*`, such as `frontend-performance` or `frontend-architecture`.
- **The task is a general cloud or provider comparison.** Use `cloud` and its children.
- **The request is to change a project, domain, variable or deployment now.** This skill is read-only; the user performs the change.

## Project discovery

Vercel APIs, plans, limits and defaults change continuously and have no single global version. The Vercel CLI is the closest anchor; the latest published release at authoring time was `vercel` 68.9.0 (npm, engine Node.js >= 20), but verify the installed version with `vercel --version` before relying on a flag. Record what the dashboard, CLI and official documentation say for the team and project in scope, and mark plan-dependent behavior explicitly.

| Area | What to find |
|---|---|
| Team and project | Team slug, project name and ID, framework preset, root directory, production branch, and who owns the project. |
| Framework and stack | Detected framework and version, package manager, monorepo layout, and whether a `vercel.json`, `vercel.ts` or `vercel.toml` overrides defaults. |
| Environments | Local, Preview, Production and any custom environments; branch tracking; which variables and domains belong to each. |
| Build model | Install, build and output commands, output directory, Node.js version, build cache state and whether the build is skipped. |
| Runtime model | Functions used, their runtimes (Node.js, Edge, Python, Bun, Go, Rust, Ruby, Wasm, Container), regions, memory and maximum duration. |
| Delivery | Domains and DNS, SSL, redirects, rewrites, headers, caching, deployment protection and firewall. |
| Observability and cost | Runtime logs, Observability, Analytics, Speed Insights, drains, usage against plan limits, and billing owner. |
| Acceptance | The measurable outcome, change window, rollback target and what must be true before the task is complete. |

Do not infer the framework, environment or plan from a URL or directory name. If team access, logs or billing data are unavailable, record the gap and treat configuration statements as claims to verify.

## Workflow

1. **Discover the project.** Identify team, project, framework and version, environments, build and runtime settings, domains and plan. Prefer read-only dashboard, CLI or API reads; never mutate to "check".
2. **Establish the model.** Classify the request against the build model (what becomes static output) versus the runtime model (what becomes Functions), and against the caching layers (CDN, ISR, runtime cache, image cache).
3. **Classify the request.** Decide whether it is deployment, operations, a framework convention, or genuinely family-level. A request that spans several is split before work starts.
4. **Bound the blast radius.** Name the project, environment, branch and domain the decision may affect, and confirm whether production traffic or customer data are in scope.
5. **Select the child and cross-domain skills.** Use the table below; load one child for execution and add another only when evidence crosses the boundary. Do not load the whole family.
6. **Decide with the platform's model.** Prefer preview-first changes, explicit environment scoping, and a named rollback target. Keep unrelated refactoring out.
7. **Verify with project-native evidence.** Use build logs, deployment output, runtime logs, Observability and usage data. Record what was checked and what was not.
8. **Report and hand off.** Return the discovered model, the decision, the child selected, the risks, the unverified items and the owner of the next action. Do not claim a deployment, query or benchmark ran.

### Build versus runtime

Vercel detects a framework and configures the build. The build produces static output, prerendered routes and Functions from server code. The runtime then executes Functions on demand and serves cached responses from the CDN. The distinction decides where a fix belongs:

| Symptom | Likely layer | Owner |
|---|---|---|
| Wrong output directory, install failure, monorepo root | Build | `vercel-deployment` |
| Missing environment variable at build time | Build configuration | `vercel-deployment` |
| Timeout, memory, cold start, unsupported Node API | Runtime | `vercel-operations` |
| Stale page, wrong cache key, ISR revalidation | Caching | `vercel-operations`, `nextjs-caching` |
| Slow client, poor Core Web Vitals | Frontend delivery | `frontend-performance`, `performance` |

### Environments

Vercel provides Local, Preview and Production by default; Pro and Enterprise teams can add custom environments. The first deployment of a project is always a production deployment. Preview deployments use Preview-scoped variables unless a branch overrides them. Changes to environment variables apply only to new deployments. Confirm the environment before reading or changing anything.

### Selecting the child capability

| Task | Load |
|---|---|
| Configure build, output, monorepo root, env vars and secrets, preview/production promotion, domains or rollback | `vercel-deployment` |
| Tune function limits, choose edge or Node runtime, reason about caching/ISR, observability, cost or an incident | `vercel-operations` |
| Adapt to Next.js conventions | `nextjs`, then the specific `nextjs*` child |
| Adapt to Vite | `vite`, `vite-configuration`, `vite-builds` |
| Review the generic frontend delivery | `frontend`, `frontend-performance` |
| Review pipeline, environments or release process | `devops-ci-cd`, `devops-environments`, `devops-release` |
| Compare with another provider or reason about cloud fundamentals | `cloud`, `cloud-architecture` |

## Correctness, security and operations

**Correctness**

- Discovery precedes advice. The framework version, plan, environment and region change the answer more than a generic best practice does.
- Distinguish build-time inlining from runtime reads. In Node.js, `NEXT_PUBLIC_`-style variables are inlined at build; dynamic lookups are not. Changing a variable without redeploying changes nothing.
- Distinguish CDN cache, ISR cache, runtime cache and image cache. Purging one does not purge another.
- Treat preview and production as different trust domains. A preview that reaches production services is a finding.

**Security**

- Read-only by default. The user changes projects, variables, domains and deployments.
- Never print secret values. Prefer Secret-type variables for credentials and Config for non-sensitive settings; Secret values are write-only after saving.
- Scope variables to the environments that need them. A production secret available to every preview is an exposure.
- Deployment Protection, Vercel Authentication and firewall rules decide who can reach a preview. Do not disable them to make a test easier; use a shareable link or protection bypass.

**Performance and cost**

- Function cost is driven by Active CPU, provisioned memory and invocations. Region choice changes both latency and rate.
- Caching reduces origin work; an uncached dynamic route at high traffic is both slower and more expensive.
- Do not quote prices, savings or limits from memory. Read the pricing and limits pages for the plan in scope.

**Operations**

- Keep a named rollback target before any production change. Instant Rollback restores a previous deployment, and after a rollback Vercel turns off auto-assignment of production domains until you promote again.
- Runtime log retention depends on plan. Export logs or use drains when evidence must outlive it.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong environment | A variable, domain or change lands in production instead of preview | Stop; confirm environment and branch; repoint and redeploy rather than patching live. |
| Stale configuration | A settings change appears to have no effect | Vercel applies most settings and variables only on the next deployment; redeploy. |
| Framework misdetection | Build command or output directory is wrong | Set the framework preset or override explicitly; check the root directory. |
| Monorepo root error | Build runs from the wrong directory or installs the wrong workspace | Set the project root directory; use filtered installs. |
| Runtime limit hit | `504 FUNCTION_INVOCATION_TIMEOUT`, memory errors | Raise duration or memory within plan limits, reduce work, stream, or move to a durable workflow. |
| Bundle too large | Build fails above the uncompressed function limit | Exclude files, remove heavy dependencies, or evaluate large functions. |
| Cache confusion | Content is stale or changes do not appear | Identify the layer; purge CDN or revalidate ISR deliberately. |
| No rollback | A production change cannot be reverted cleanly | Promote a known-good deployment; record the gap and fix retention. |
| Unverified claim | "The deployment works" with no deployment or log | Withdraw the claim; state what was inspected, by whom and when, or mark it unverified. |

When blocked, report the missing access, plan feature, environment or owner decision; do not fill the gap with a plausible-looking number.

## Verification and completion criteria

Verification is read-only evidence: build and deployment logs, `vercel inspect`, runtime logs, Observability output, usage data and the official documentation. Record the team, project, environment, date and who performed the check. Never present an unrun command as passed.

Complete when:

1. Team, project, framework and version, environments, plan and region are stated.
2. The request is classified against the build/runtime/caching model and either answered at family level or routed to exactly the child and cross-domain skills it needs.
3. The blast radius, rollback target and production-data boundary are named.
4. Security findings such as exposed secrets, unscoped variables or unprotected previews are surfaced, not deferred silently.
5. No project, variable, domain or deployment change was performed, and the next action has an owner.
6. Remaining risk, assumptions and evidence still needed are written down.

## Related first-party skills

If a named related skill is unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `vercel-deployment`: projects, environments, domains, functions and previews, build and secrets. Load for the deployment surface.
- `vercel-operations`: caching, observability, quotas, costs and runtime limits. Load for the runtime and operating surface.
- `nextjs`, `nextjs-deployment`, `nextjs-caching`, `nextjs-rendering`, `nextjs-performance`: Next.js-specific conventions once the platform model is known.
- `vite`, `vite-configuration`, `vite-builds`: Vite-specific build and config behavior.
- `frontend`, `frontend-performance`, `frontend-architecture`: framework-agnostic delivery and architecture.
- `devops`, `devops-ci-cd`, `devops-environments`, `devops-release`, `devops-deployment`: pipeline, environment and release process around Vercel.
- `cloud`, `cloud-architecture`, `cloud-cost`: provider comparison and general cloud reasoning.
- `performance`, `performance-budgets`: measurable performance targets.

## External recommendations

`vercel-optimize` (repository: vercel-labs/agent-skills) may apply when the task is explicitly about optimizing a Vercel deployment or project. It is optional, disabled by default, and never bundled; verify its source, license and version before use. The first-party fallback is this skill together with `vercel-operations`, which carries the optimization procedure from official documentation. No other recommendation applies.

## Sources

- Vercel, Documentation home: https://vercel.com/docs — accessed 2026-12-08.
- Vercel, Projects overview: https://vercel.com/docs/projects/overview — accessed 2026-12-08.
- Vercel, Frameworks on Vercel: https://vercel.com/docs/frameworks — accessed 2026-12-08.
- Vercel, Environments: https://vercel.com/docs/deployments/environments — accessed 2026-12-08.
- Vercel, Vercel Functions: https://vercel.com/docs/functions/runtimes — accessed 2026-12-08.
- Vercel, Limits: https://vercel.com/docs/limits — accessed 2026-12-08.
- Vercel CLI, npm registry latest: https://registry.npmjs.org/vercel/latest — `vercel` 68.9.0, checked 2026-12-08.

Provider behavior, plans, limits and defaults change continuously. These pages were opened for this revision; no deployment, query or benchmark was executed.

## Reference map

| File | Load when |
|---|---|
| [Platform model](references/platform-model.md) | You need the project, build/runtime, environment and caching model in one place, or a decision table for where a symptom belongs. |
| [Selection](references/selection.md) | You are choosing between the children and cross-domain skills, or deciding whether a task is family-level. |
| [Failure modes](references/failure-modes.md) | A misdetection, environment, runtime-limit or rollback failure is in front of you. |
| [Sources](references/sources.md) | You need the dated source register, version anchors or the boundaries of what was verified. |
