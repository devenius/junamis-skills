# Failure modes

Load when a runtime, caching, cost or incident problem is in front of you. Symptom, likely cause, diagnostic, recovery.

## Functions

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| `504 FUNCTION_INVOCATION_TIMEOUT` | Work exceeds max duration | Log timing; configured duration | Raise within plan, reduce work, stream, use workflow |
| OOM / memory error | Memory below need | Peak memory vs configured | Raise within plan; reduce allocations |
| Build: bundle too large | Heavy deps or traced assets | `VERCEL_ANALYZE_BUILD_OUTPUT=1` | Exclude files, drop deps, evaluate large functions |
| `413 FUNCTION_PAYLOAD_TOO_LARGE` | Body over 4.5 MB | Measure size | Stream/chunk; evaluate larger-body beta |
| `EMFILE` / too many open files | 1024 descriptor limit | Count open sockets/files | Pool connections, close resources |
| Edge runtime error | Unsupported Node API or dynamic code | Check imports and `EdgeRuntime` | Move to Node.js or remove API |
| Cold starts | Archived function unarchived | Correlate idle gap with latency | Smaller bundle, keep warm if justified |
| Region latency | Function far from data or user | Compare regions | Move region near data |

## Caching and ISR

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Stale page | CDN hit; ISR not revalidated | Response headers | Purge CDN or revalidate ISR |
| Inconsistent regions | Revalidation scope | Check tag versus path scope | Use tag revalidation |
| Content resets after deploy | Per-deployment ISR cache | Compare deployments | Expected; regenerate or roll back |
| Revalidation failing | Generator errors | Function logs for the path | Fix generator; stale served with retry |
| Cache stampede | Popular uncached path | Origin load pattern | Rely on collapsing; slower revalidation |

## Observability

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Logs missing | Retention expired | Check plan retention | Drain or export; reproduce |
| Metrics unavailable | Observability Plus needed | `vercel metrics schema` | Use available logs or upgrade |
| No trace | Not instrumented | Check tracing setup | Add OpenTelemetry or CLI trace |

## Cost and quota

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Bill rising | CPU, memory, invocations, egress | Usage by route/region | Cache, right-size, reduce |
| Quota hit | Plan allowance exhausted | Usage page | Request increase, upgrade, or reduce |
| Deployment paused | Hobby over allowance | Account status | Wait for cycle, contact support, upgrade |

## Incident

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Errors after release | Bad deployment | Error rate by deployment time | Instant Rollback to retained deployment |
| Rollback unavailable | Deployment deleted/expired | Deployment list | Promote known-good; fix retention |
| New pushes ignored | Auto-assignment off after rollback | Production settings | Promote to re-enable |
| Intermittent errors | Region or cold-start effects | Per-region logs | Stabilize region, reduce cold starts |

## Reporting

State what was measured, over which window, with which command or dashboard, and what was not. Never invent a limit, price or benchmark. If access is missing, name it and list what could still be verified.
