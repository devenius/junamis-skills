# Deployment and rollback

## When to load this reference

Load before a production deploy, when planning a gradual rollout, or after a deploy that broke behavior.

## Version versus deployment

- A **version** is an immutable snapshot of code, static assets, bindings and compatibility settings.
- A **deployment** decides which version or versions serve traffic (100% or a split).
- `wrangler deploy` creates a version and deploys it to 100% by default.
- State in KV, R2, D1 and Durable Objects is **not** part of a version. Rolling back code does not roll back data or schema.
- Versions are kept for 30 days or the 100 most recent, plus any deployed version. Rollback is limited to that set.
- Deployment propagation is not instantaneous; different Cloudflare locations may serve different versions briefly, and HTML and its assets can come from different versions during a deploy.

## Pre-deploy checklist

1. Tests and a local `wrangler dev` exercise of the changed path.
2. `wrangler deploy --dry-run --outdir dist` to check config and bundle size.
3. Config diff reviewed: bindings, routes, compatibility date, limits.
4. No secrets in the diff; environment IDs correct.
5. A recorded current version ID and deployment ID.
6. Approval from the owner, and a stated rollback trigger and window.
7. A plan for data or schema changes that cannot be rolled back with the code.

## Safe rollout patterns

- **Upload then test:** upload a version, exercise it via a version URL or version override, then deploy it.
- **Gradual deployment:** split traffic between the old and new versions, watch errors and latency, then increase.
- **Blue/green by hostname:** deploy to a separate Worker or route, verify, then move traffic.
- **Canary by route:** a specific path or header goes to the new version first.

## Deploy

```bash
wrangler versions upload
wrangler versions list
wrangler deployments list
wrangler deploy
```

Exact commands vary by Wrangler version; check `wrangler --help`.

## Rollback

```bash
wrangler deployments list
wrangler rollback [<version-id>]
```

- Roll back first when the change is the likely cause; debug the failed version afterward.
- Confirm the rollback actually took effect by requesting the route and checking the version or response.
- If the change included a data migration, code rollback may be unsafe without a compatible schema. Decide before deploying.
- A rollback is itself a deployment; record it.

## Post-deploy verification

- Request the real route and check status, body and headers.
- Check Workers Logs or `wrangler tail` for errors and CPU-limit events.
- Compare error rate and latency with the pre-deploy window.
- Re-check any binding the change touched.
- Record version ID, time, evidence and what was not checked.

## Reporting

State: version deployed, traffic percentage, evidence, rollback status, remaining risk. Never say "deployed successfully" without a request that demonstrates it.
