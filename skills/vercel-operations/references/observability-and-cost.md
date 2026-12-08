# Observability and cost

Load when investigating latency, errors, cold starts or spend, or when deciding how to retain evidence.

## Observability surfaces

| Surface | What it shows | Availability |
|---|---|---|
| Runtime logs | Per-request function logs | All plans; retention by plan |
| Build logs | Build output | Kept with the deployment |
| Observability | Functions, external APIs, CDN, middleware, ISR, image, blob, queues and more | All plans; Observability Plus adds depth on Pro/Enterprise |
| Analytics | Page views, referrers | Plan-dependent |
| Speed Insights | Core Web Vitals | Plan-dependent |
| Traces | One request path, OpenTelemetry | Via CLI or instrumented apps |
| Drains | Export logs, traces, metrics | Configured by the team |

Runtime log retention at authoring: 1 hour Hobby, 1 day Pro, 3 days Enterprise. Export or drain evidence that must outlive this.

## CLI workflows

```bash
# Recent production 500s as JSON
vercel logs requests --environment production --query 'httpStatus:500' --json

# Trace one request
vercel curl --trace --json /api/hello

# List available metrics (many need Observability Plus)
vercel metrics schema
```

Verify flags against the installed CLI; the CLI was 68.9.0 at authoring.

## Investigating latency

1. Separate cold start (first request after archive), execution time and downstream I/O using the trace or logs.
2. Compare regions; the request region and the function region may differ.
3. Check whether a cache layer would have served it.
4. Check concurrency and whether instances are being reused.
5. Change one factor and re-measure over the same window.

## Investigating errors

1. Query by status and route.
2. Trace a failing request.
3. Read the stack and the runtime (Edge errors often mean an unsupported API).
4. Correlate with a deployment time.
5. Reproduce on a preview.

## Cost model

| Driver | Cause | Lever |
|---|---|---|
| Active CPU | Compute while code runs | Algorithm, caching, less work per request |
| Provisioned memory | Memory × instance lifetime | Lower memory if safe, shorter duration |
| Invocations | Number of requests | Caching, fewer calls |
| Fast data transfer | Bytes from CDN/origin | Smaller payloads, compression, fewer 404s |
| ISR reads/writes | Revalidation volume | Longer windows, static where possible |
| Image optimization | Transformed images | Cache, limit sources |
| Builds | Build minutes | Cache, skip unaffected projects |

Region affects the rate. Read the current pricing page rather than quoting numbers. Hobby has allowances and can be paused if exceeded; Pro is billed on demand against a monthly usage credit.

## Reducing spend safely

1. Attribute usage to route, region and runtime first.
2. Prefer caching and static output over lowering limits that could break requests.
3. Lower memory only after measuring peak use.
4. Shorten maximum duration only after confirming real requests finish sooner.
5. Set spend management or alerts where the plan supports them.
6. Re-measure after each change.

Never quote a price, discount or saving from memory.
