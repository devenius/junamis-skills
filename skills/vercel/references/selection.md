# Selection

Load when you are deciding whether a task is family-level, which child owns it, or which cross-domain skill to compose.

## Is it family-level?

A task is family-level when it needs the platform model before it can be routed: an unclassified complaint, a broad review, a decision that spans deployment and runtime, or an environment/plan question that changes every later answer. If the task already names a concrete deployment or runtime activity, go straight to the child.

## Child selection

| Task | Child | Why |
|---|---|---|
| Set up a project, choose build settings, fix output | `vercel-deployment` | Build and project configuration |
| Configure monorepo roots or filtered installs | `vercel-deployment` | Root directory and workspace model |
| Add, scope, rotate or debug environment variables and secrets | `vercel-deployment` | Environment and secret handling |
| Promote a preview, manage preview versus production | `vercel-deployment` | Environment and promotion model |
| Attach a domain, fix DNS or SSL | `vercel-deployment` | Delivery configuration |
| Roll back or undo a rollback | `vercel-deployment` | Deployment lifecycle |
| Tune function memory, duration, bundle size | `vercel-operations` | Runtime limits |
| Choose Edge or Node.js runtime | `vercel-operations` | Runtime model |
| Diagnose caching or ISR behavior | `vercel-operations` | Caching boundaries |
| Investigate latency, errors, logs, traces | `vercel-operations` | Observability |
| Reduce or forecast cost, check quota | `vercel-operations` | Cost and limits |
| Respond to a production incident | `vercel-operations` | Incident and rollback reasoning |

## Cross-domain composition

Add these only when the task requires them:

- `nextjs*` when the project is Next.js and the question is about its rendering, caching, routing or deployment conventions. The Vercel skill owns the platform; Next.js skills own the framework.
- `vite*` when the project builds with Vite.
- `frontend*` when the work is client-side behavior, accessibility, layout or performance rather than platform configuration.
- `devops*` when the work is pipeline, release process, environment governance or infrastructure review around Vercel.
- `cloud*` when the question compares providers or needs general cloud reasoning.
- `performance`, `performance-budgets` when the outcome is a measured performance target.
- `security-secrets` when secret handling is the concern, `authentication-authorization` when access control to the app is the concern.

## What the family deliberately does not duplicate

The family entry does not restate the children's procedures. It does not re-teach Next.js or Vite conventions, generic frontend practice or CI/CD design. It states the platform model, the selection, and the handoff.

## When a child is unavailable

If a child skill is missing or the catalog marks it planned, apply this skill's method read-only: state the platform model, name the likely owner, list the evidence to gather and the risk of acting without the child, and record the gap. Do not fabricate the missing procedure.

## Keeping the family useful alone

The family stays useful without children because it can always: identify the project and framework, classify build versus runtime versus caching, name the environment and blast radius, surface security findings, and define a rollback target and completion check. Those steps do not require the child's deeper procedure.
