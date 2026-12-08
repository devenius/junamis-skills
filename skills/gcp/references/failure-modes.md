# Failure modes at the family level

These are the mistakes that appear before any single child skill applies. Detailed per-service failures live in each child's `failure-modes.md`.

## Wrong scope or context

| Symptom | Cause | Recovery |
|---|---|---|
| Resource created in an unexpected project | `gcloud` active project or a script's default was wrong | Stop; identify the owning project; plan a controlled move; do not duplicate blindly. |
| Advice assumes a region the service does not support | Region availability was assumed, not checked | Verify per-region availability; change location or document the constraint. |
| IAM change has no effect | IAM API is eventually consistent, or a deny policy overrides | Wait and re-read the effective policy; check deny policies and access boundaries; do not widen access. |

## Over-permission and exposure

| Symptom | Cause | Recovery |
|---|---|---|
| Principal can do far more than intended | Inherited folder/org role, or basic role | Read ancestor policies; narrow at the highest safe level. |
| Bucket or database is public | No uniform access, or a wildcard binding | Treat as a finding; narrow access; involve `security`. |
| Long-lived key in code or CI | Exported service account key | Disable and rotate first; then move to attached identity. |

## Cost and quota

| Symptom | Cause | Recovery |
|---|---|---|
| Surprise bill | Egress, idle minimums, replicas, or cross-zone traffic | Trace the driver; route to `gcp-operations` or `cloud-cost`. |
| Deploy fails at a limit | Project or region quota | Check usage and adjustable limits; request an increase; design headroom. |
| Budget did not stop spend | Alerts-only budget | Remember alerts do not cap; use automation or a supported spend cap. |

## Unverified claims

| Symptom | Cause | Recovery |
|---|---|---|
| "The query showed…" with no query | Memory presented as evidence | Withdraw; state what was inspected, by whom and when, or mark unverified. |
| "It's highly available" | Multi-zone assumed from a product name | Verify placement and the service's actual guarantee; document the failure domain. |

## Reporting a blocker

When access, region, quota or an owner decision is missing, say exactly what is missing, why it blocks, what risk remains if work proceeds unverified, and who can unblock it. Do not fill the gap with a plausible number or a fabricated console result.
