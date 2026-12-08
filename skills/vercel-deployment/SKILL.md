---
name: vercel-deployment
description: "Configure and operate Vercel deployments: build settings and output, monorepo root directories and filtered installs, environment variables and secrets across environments, preview versus production promotion, domains and DNS/SSL, and rollback or rollback-undo. Use when a Vercel project must build the right artifact, receive the right configuration, serve the right domain or recover a bad release. Read-only; the user changes and applies."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vercel
  category: infrastructure-devops
  kind: capability
---

# Vercel deployment

## Purpose and activation

Outcome: a deployment whose build settings match the project, whose output is the intended artifact, whose environment variables and secrets are scoped correctly, whose preview and production behavior is deliberate, whose domains point where they should, and whose rollback path is known.

Activate when:

- A build fails, produces the wrong output, or installs the wrong workspace in a monorepo.
- Environment variables or secrets are missing, mis-scoped, stale or exposed, or must be rotated.
- A preview must be promoted, protected or separated from production, or a custom environment must be set up.
- A domain must be attached, verified or debugged, or DNS/SSL is failing.
- A production release is bad and must be rolled back, or a rollback must be undone.

## When not to use

- **The task is function memory, duration, bundle size, runtime choice, caching/ISR, observability, cost or an incident analysis.** Use `vercel-operations`.
- **The task is the overall platform model or child selection.** Use `vercel`.
- **The task is Next.js-specific build, output or deployment conventions.** Use `nextjs-deployment` after applying this skill's platform steps.
- **The task is Vite build configuration.** Use `vite-builds`.
- **The task is generic CI/CD or release design.** Use `devops-ci-cd` or `devops-release`; this skill covers the Vercel surface.
- **The task is DNS design for a whole organization or a non-Vercel host.** Use `networking`.
- **The request is to change settings, variables, domains or deployments now.** This skill is read-only; the user performs the change.

## Project discovery

Vercel CLI `latest` was 68.9.0 at authoring (Node.js >= 20). Verify the installed version with `vercel --version`. Platform defaults and limits change; read the current docs for the plan in scope.

| Area | What to find |
|---|---|
| Project | Team, project name and ID, framework preset, root directory, production branch, `vercel.json`/`vercel.ts`/`vercel.toml` overrides. |
| Build | Install, build and dev commands, output directory, Node.js version, build cache, whether the build is skipped. |
| Monorepo | Workspace manager and lockfile at the repository root, package names, internal dependencies, how many projects connect to the repository. |
| Environments | Local, Preview, Production and custom environments; branch tracking; which variables apply to each. |
| Variables and secrets | Names, types (Config or Secret), scopes, size against the per-deployment limit, owner, last rotation. |
| Domains | Production and per-branch domains, DNS records, nameservers, SSL status, redirects. |
| Release | Current production deployment, last good deployment, promotion mode, rollback eligibility and retention. |
| Acceptance | The measurable outcome, the environments affected, the rollback target and the change window. |

Do not infer the framework, environment or domain ownership from a name. If the team, dashboard or DNS access is unavailable, record the gap and treat statements as claims to verify.

## Workflow

1. **Discover.** Read the project settings, `vercel.json`, lockfile and environment list. Record the framework, root directory, output and per-environment variables before changing anything.
2. **Baseline.** Identify the current production deployment, its URL, its build inputs and the last known-good deployment. Note retention, because a rollback target disappears when its deployment is deleted.
3. **Bound.** Confirm the task is deployment, not runtime or framework. Name the skill that owns anything outside this scope.
4. **Configure the build.** Confirm or set the framework preset, root directory, install/build/output commands and Node.js version. Override only what detection gets wrong, and record why.
5. **Configure environments and secrets.** Scope each variable to the environments that need it. Use Secret for credentials. Remember that changes apply only to new deployments.
6. **Prepare the release.** Prefer a preview that mirrors the target configuration. Verify the artifact through its generated URL before assigning production domains.
7. **Promote and verify.** Promote or deploy to production with a named rollback target. Check the domain, headers and a real request, not just the build status.
8. **Report.** State the artifact, evidence, remaining risk, rollback target and whether the work is complete or blocked.

### Build settings and output

Vercel detects the framework and sets the build command and output directory. Override when detection is wrong, when a monorepo root is not the repository root, or when a static project needs no build.

- The output directory holds what is served statically; server code becomes Functions.
- `buildCommand`, `outputDirectory`, `installCommand` and `framework` can be set per project or per deployment.
- Builds are limited to 45 minutes at authoring; a build that exceeds it fails.
- Build cache speeds repeat builds; `vercel --force` bypasses it when a stale cache is suspected.

### Monorepo roots

Each project connected to a monorepo sets its own root directory and build settings. Import one project per deployable directory.

- Run the CLI from the monorepo root, not a subdirectory, and use `vercel link --repo` to link several projects.
- Vercel skips unaffected projects only for GitHub repositories that follow npm, yarn, pnpm or Bun workspace conventions with unique package names and explicit internal dependencies.
- Otherwise use an Ignored Build Step, which consumes build slots.
- Filtered installs (for example `pnpm install --filter web...`) reduce install time.
- Up to three related projects can be linked to share hosts across environments.

### Environment variables and secrets

- Variables are encrypted at rest. **Config** values remain readable to authorized members; **Secret** values are write-only after saving.
- Scope to Production, Preview (all or a branch), Development or a custom environment.
- Branch-specific Preview values override other Preview values with the same name.
- The per-deployment total is 64 KB across all variables for the common runtimes, and no single variable may exceed it; functions and middleware on the Edge runtime are limited to 5 KB per variable. Each environment holds at most 1000 variables per project.
- Changes apply only to new deployments. Redeploy after changing a value.
- Rotate credentials without downtime by adding the new value, redeploying, verifying, then removing the old value.

### Preview versus production

- The first deployment of a project is always production, even from another branch.
- Preview deployments use Preview variables; production uses Production variables; custom environments use their own.
- Preview deployments are protected by default (Vercel Authentication) and `noindex` by default.
- Promotion rebuilds a preview with Production variables before assigning production domains; staging a production deployment instead verifies the production build without rebuilding.
- After an Instant Rollback, Vercel turns off auto-assignment of production domains until a deployment is promoted.

### Domains

- Attach the domain to the project, then set the DNS records Vercel shows for that project. Apex domains and subdomains use different records.
- Use Vercel nameservers or keep external DNS; either works if records are correct.
- SSL is issued automatically after verification; conflicting records block it.
- A domain can be assigned to a branch or environment; a branch-assigned domain is not automatically `noindex`.
- Hobby projects are limited to 50 domains per project; Pro and Enterprise have soft limits.

### Rollback

- **Instant Rollback** points production domains at a previous deployment instantly.
- Hobby can roll back to the immediately previous deployment; Pro and Enterprise can roll back to any deployment previously aliased to a production domain.
- Only deployments that were aliased to production are eligible; previews are not.
- Rollback does not update environment variables; the restored deployment keeps its build-time configuration.
- Only one rollback or promotion runs per project at a time.
- Undo a rollback by promoting a deployment (dashboard or `vercel promote`), which re-enables auto-assignment.

## Correctness, security and operations

**Correctness**

- The build must produce the artifact the domain serves. Verify the output directory and a request to the generated URL.
- Environment, branch and framework determine the result more than any single setting. Confirm all three.
- A promoted preview is rebuilt with Production variables; do not assume the preview's behavior carries over.

**Security**

- Never print secret values. Prefer Secret-type variables and rotate on exposure.
- Do not widen a secret's scope to make a preview work; create a preview-specific value or a shareable link instead.
- Keep production domains and preview domains distinct. Do not disable deployment protection to simplify testing.
- Restrict who can promote to production; a rollback or promotion is a production action.

**Operations**

- Name the rollback target and confirm it is still retained before a production change.
- Record the deployment ID, URL and environment for every claim.
- Keep domains and variables under review; console drift is a finding.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Framework misdetection | Wrong build command or output | Set framework preset or override explicitly |
| Wrong root directory | Wrong workspace installed or built | Set the project root; use filtered installs |
| Stale variable | Change appears not to apply | Redeploy; variables apply only to new deployments |
| Mis-scoped secret | Preview reads production credentials | Rescope to Preview; rotate if exposed |
| Domain conflict | SSL not issued or domain not resolving | Fix DNS records; complete verification |
| Indexed preview | Search engine sees a preview | Protect the domain or add `noindex` |
| Bad release | Production broken after promotion | Instant Rollback to an eligible deployment |
| Missing rollback target | Deployment deleted or expired | Restore retention; promote a known-good build |
| Rollback rejected | Another rollback or promotion in progress | Wait; check job status |

When blocked, report the missing access, plan feature or DNS control; do not guess.

## Verification and completion criteria

Evidence is read-only: build logs, `vercel inspect`, deployment output, domain status, response headers (`curl -I`), environment listings and rollback eligibility. Record team, project, environment, deployment ID and date. Never claim an unrun deployment or check passed.

Complete when:

1. Framework, root directory, build/output settings and Node.js version are confirmed or explicitly overridden with a reason.
2. Every variable in scope has a named environment, type and owner; secrets are Secret-type and scoped.
3. Preview and production behavior is deliberate, and the production domain serves the intended artifact with verified headers.
4. The rollback target is identified and retained, or the gap is recorded.
5. Monorepo projects, if any, have correct roots and install behavior.
6. No settings, variables, domains or deployments were changed by this skill, and remaining risk and next owner are written down.

## Related first-party skills

- `vercel`: the platform model and child selection. Load first for a broad task.
- `vercel-operations`: runtime limits, caching, observability, cost and incidents. Load when the problem is runtime rather than deployment.
- `nextjs-deployment`, `nextjs-caching`: framework-specific deployment and caching once the platform steps are clear.
- `vite-builds`, `vite-configuration`: Vite build behavior.
- `devops-ci-cd`, `devops-environments`, `devops-release`: the pipeline and release process around Vercel.
- `security-secrets`: secret handling and rotation practice.
- `networking`: DNS and domain design beyond Vercel.
- `cloud-cost`: if the billing question is provider-level.

## External recommendations

None. Deployment configuration depends on the specific project, framework, plan and DNS ownership, so a generic external skill cannot carry the necessary context. The first-party fallback is this skill, `vercel` and `vercel-operations`. No third-party skills, templates or scripts are bundled.

## Sources

- Vercel, Configuring a build: https://vercel.com/docs/builds/configure-a-build — accessed 2026-12-08.
- Vercel, Monorepos: https://vercel.com/docs/monorepos — accessed 2026-12-08.
- Vercel, Environment variables: https://vercel.com/docs/environment-variables — accessed 2026-12-08.
- Vercel, Environments: https://vercel.com/docs/deployments/environments — accessed 2026-12-08.
- Vercel, Domains overview: https://vercel.com/docs/domains — accessed 2026-12-08.
- Vercel, Instant Rollback: https://vercel.com/docs/instant-rollback — accessed 2026-12-08.
- Vercel, Limits: https://vercel.com/docs/limits — accessed 2026-12-08.
- Vercel CLI, npm registry latest: https://registry.npmjs.org/vercel/latest — `vercel` 68.9.0, checked 2026-12-08.

Plan limits, framework support and CLI flags change continuously. These pages were opened for this revision; no deployment, promotion or rollback was executed.

## Reference map

| File | Load when |
|---|---|
| [Build and output](references/build-and-output.md) | You are configuring framework detection, build commands, output, Node.js version or monorepo roots. |
| [Environments and secrets](references/environments-and-secrets.md) | You are scoping variables, choosing Config versus Secret, rotating credentials or separating preview from production. |
| [Domains and rollback](references/domains-and-rollback.md) | You are attaching a domain, debugging DNS/SSL, promoting, rolling back or undoing a rollback. |
| [Failure modes](references/failure-modes.md) | A build, variable, domain or release failure is in front of you. |
| [Sources](references/sources.md) | You need the dated register, version anchors or what was verified. |
