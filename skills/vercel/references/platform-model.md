# Platform model

Load when you need the Vercel mental model before classifying a task: how a project becomes a deployment, how build output splits into static and Functions, which environments exist, and which cache layer a symptom belongs to.

## From repository to deployment

A **project** groups deployments, domains, environment variables, build and runtime settings, integrations and observability. It belongs to a team. A project can hold one production deployment alongside many preview deployments.

A **deployment** is an immutable build of the project at a commit or directory. Each deployment gets a URL and belongs to an environment. Deployments can be promoted to production or rolled back.

The **build** runs in a build container with a fixed resource envelope and a maximum duration (45 minutes at authoring time). It shallow-clones the repository, installs dependencies, runs the build command and writes output. The **runtime** then serves the output: static files from the CDN, server code as Vercel Functions.

## Build versus runtime

| Output | Served by | Changes with |
|---|---|---|
| Static files, prerendered HTML | CDN | A new deployment |
| Prerendered pages with ISR | CDN plus ISR cache | Revalidation, a new deployment |
| Functions (SSR, API routes, middleware) | Function instances | A new deployment, runtime configuration |
| Optimized images | Image cache | Purging, a new deployment |

Framework detection drives the default build command, output directory and runtime mapping. When detection is wrong, the symptom looks like a runtime bug but the cause is a build setting.

## Environments

| Environment | Purpose | Variables | Availability |
|---|---|---|---|
| Local | Develop on your machine | Development variables pulled with `vercel env pull` | All plans |
| Preview | Test a branch or PR without touching production | Preview variables; branch overrides | All plans |
| Production | Serve end users on production domains | Production variables | All plans |
| Custom (for example staging, QA) | Long-lived pre-production | Imported or its own variables | Pro and Enterprise |

Rules that change advice:

- The **first deployment** of a project is always production, even from a non-production branch or with `--target=preview`. It builds with Production variables.
- Preview deployments are `noindex` by default through an `X-Robots-Tag` header, except on a custom domain assigned to a branch.
- Environment variable changes apply only to new deployments.
- Custom environments have per-project limits and paid packs beyond the included count.

## Cache layers

A request is checked against layers in order; the first hit returns.

1. **CDN cache** — responses across regions, controlled by `Cache-Control` or framework caching.
2. **ISR cache** — prerendered pages in durable storage in a single function region, regenerated on a schedule or on demand.
3. **Runtime cache** — data fetched inside Functions, when the framework or code opts in.
4. **Image cache** — transformed images after optimization.

**Request collapsing** groups concurrent misses for the same path into one origin call. ISR is per-deployment: a new deployment does not reuse the previous ISR cache, though rollback keeps previously generated content available.

## Compute model

Vercel Functions run on Fluid compute, enabled by default for new projects. They scale automatically, keep a read-only filesystem with writable `/tmp` scratch space, and are archived when idle (about two weeks for production, three days for preview), which lengthens the first cold start after unarchiving.

Regions: functions run in a single region by default (`iad1`), configurable per project. Pro and Enterprise teams can use multiple regions. Edge functions run closest to the request unless regions are pinned.

## Decision table: where does a symptom belong?

| Observation | First place to look | Skill |
|---|---|---|
| Build fails, wrong output, install error | Build settings, root directory, lockfile | `vercel-deployment` |
| Variable empty in browser | Build-time inlining, variable scope, redeploy | `vercel-deployment` |
| Variable empty in function | Runtime scope, environment, type | `vercel-deployment`, `vercel-operations` |
| `504` timeout | Maximum duration, work done per request | `vercel-operations` |
| Cold starts after quiet period | Archiving, instance reuse, region | `vercel-operations` |
| Stale page | CDN or ISR layer, revalidation trigger | `vercel-operations` |
| High bill | Active CPU, provisioned memory, invocations, egress | `vercel-operations` |
| Domain or SSL error | Domain configuration, DNS, verification | `vercel-deployment` |
| Broken release | Rollback target, promotion state | `vercel-deployment` |

## Plan-dependent behavior

Many capabilities differ by plan: maximum duration, memory, multiple regions, custom environments, rollback targets, edge bundle size, Observability Plus, log retention and concurrent deployments. Always read the current limits page for the plan in scope rather than assuming a Hobby default applies.
