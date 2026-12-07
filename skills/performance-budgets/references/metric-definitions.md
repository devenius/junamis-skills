# Metric definitions

Use this reference when a budget is ambiguous, when two teams report different numbers for the same metric, or when a tool's label does not match what the budget needs.

## 1. Latency

### Define the measurement points

| Name | Starts | Ends | Includes |
|---|---|---|---|
| Server processing | Request reaches the application | Response is written | App code, dependency and database time; excludes network |
| Server response | Request reaches the load balancer or edge | Response leaves the edge | Queueing at the edge, app time, some network |
| Client observed | Request start in the browser or client | Response fully received | DNS, connection, TLS, network, server, download |
| User-perceived | User action | Meaningful content or interaction is ready | Client observed plus parse, render and script time |

A p95 of 300 ms means different things at each point. State the point in the budget. For a user-facing SLO, measure as close to the user as the data allows; for a per-change gate, a stable server-side measurement is often more reproducible.

### Percentiles and aggregation

- p50: half of requests are faster. Useful as a typical value.
- p95: 95% are faster; a common user-facing target.
- p99: the slow tail; useful for dependency and queue analysis.
- With `n` samples, the p99 is driven by roughly the slowest `n/100` observations. Below about 100 samples, call it the maximum rather than a p99.
- Never average percentiles across days or instances. Aggregate raw observations or a histogram, then compute the percentile.
- Report the error rate and timeout count alongside latency. A system that fails fast can look excellent.

### Throughput and saturation

- Throughput must state the error rate and the latency constraint: "1,200 requests/s at p95 < 300 ms and < 0.5% errors".
- Saturation metrics depend on the bottleneck: CPU utilisation, run-queue length, memory pressure, connection-pool wait, disk IOPS, queue depth, thread count.
- A saturation point is where adding load mainly adds latency or errors. Report the knee, not only the maximum.

## 2. Core Web Vitals

Core Web Vitals are field metrics. Lab tools can approximate some of them, but the definitions and populations differ.

| Metric | Measures | Good | Poor | Notes |
|---|---|---|---|---|
| LCP (Largest Contentful Paint) | Loading: render time of the largest image or text block in the viewport | ≤ 2.5 s | > 4.0 s | The element can change during load; report the final candidate |
| INP (Interaction to Next Paint) | Interactivity: latency from user input to the next paint, summarised across interactions | ≤ 200 ms | > 500 ms | Requires real input; not measurable in a lab without interaction |
| CLS (Cumulative Layout Shift) | Visual stability: unexpected layout shift score | ≤ 0.1 | > 0.25 | Uses session windows; user-initiated shifts are excluded |

Evaluation rules:

- Use the 75th percentile of page loads, segmented by mobile and desktop. A page passes when all three metrics meet the target at p75.
- Field data commonly uses a 28-day rolling window (Chrome UX Report) or the project's RUM window. State the window and sample.
- FID (First Input Delay) was replaced by INP as a stable Core Web Vital in March 2024. Do not use FID for a new budget.
- TBT (Total Blocking Time) is a lab proxy for interactivity, not INP. It measures main-thread blocking after FCP; a TBT improvement is evidence, not proof of an INP improvement.
- TTFB and FCP are diagnostic metrics. They can explain an LCP problem but are not substitutes for the LCP budget.
- A Lighthouse performance score is not a Core Web Vital. Scores change with tool versions and weights; budget the metric, not the score.
- Soft navigations in single-page apps may not produce a new LCP entry in every tool. State how the journey is instrumented.

## 3. Resource metrics

### JavaScript and CSS bundles

- **Raw** size is uncompressed source. It is useful for source maps and debugging, not for transfer budgets.
- **Minified** size removes whitespace and shortens names. Still not what the network sends.
- **Compressed** size is what users download. State gzip or brotli; they produce different numbers.
- **Initial route payload** is the code needed before the first interaction on that route, including shared chunks. It is not the sum of every chunk in the build.
- **Lazy-loaded** code belongs to the route or interaction that loads it; give it its own budget.
- Cite whether the number is per route or aggregate, and whether source maps, fonts and images are included.
- KB versus KiB: `1 KB = 1,000 bytes`, `1 KiB = 1,024 bytes`. Bundlers and operating systems differ. Label the unit.

### Images and media

- Budget bytes per breakpoint and per format (AVIF, WebP, JPEG, PNG), not one number for all devices.
- Include the number of requests and the largest contentful image, not only the total.
- Compression quality and responsive variants change the number; record the settings.

### Compute and memory

- **Peak RSS** is the maximum resident set size observed during the run. It includes runtime and native allocations.
- **Heap used** is the managed heap; it excludes native memory and can understate total usage.
- **Allocation rate** and **GC pause** explain latency spikes that average memory hides.
- State the instance limit (for example a container memory limit) and whether the process was near it.
- Measure under the production workload; an idle process has a misleading memory profile.

### Build and delivery

- Build time depends on clean versus incremental builds, cache state and CI hardware. State all three.
- Request count, cache hit ratio and compressed transfer size are delivery metrics. A small bundle with a poor cache policy can still be slow.
- A budget for "page weight" should list what is included: HTML, CSS, JS, images, fonts, third-party requests.

## 4. Cost metrics

### Unit economics

A cost budget should use a unit the business recognises:

- cost per 1,000 requests;
- cost per successful order;
- cost per active tenant;
- cost per GB processed or stored;
- cost per vCPU-hour of useful work.

Total monthly cost alone hides growth. Pair a total budget with a unit-cost budget when traffic changes.

### What to include

| Cost | Include? | Note |
|---|---|---|
| Compute and memory | Yes | Use actual billed usage, not list price |
| Egress and CDN | Yes | Often the dominant cost for media |
| Managed database and storage | Yes | Include backup and snapshot charges |
| Observability and third-party APIs | Yes, if attributable | Allocate by usage where possible |
| Committed-use or reserved discounts | Yes | State the amortisation method |
| Credits, refunds and tax | Per policy | State treatment; do not silently net them |
| One-off migration or support | Usually exclude | State the exclusion explicitly |

### Allocation and comparison

- Allocate shared cost with a documented rule: traffic share, CPU share, revenue share or headcount. Every rule has bias; say which one.
- Compare complete billing periods. A partial day or a month-to-date figure is a projection.
- Separate price changes from usage changes. A 30% bill increase can be a 30% price rise with flat usage.
- Compute cost per **successful** unit as well as per request. Retries and errors consume spend without producing value.
- Record currency, exchange-rate date and tax treatment. Do not compare amounts in different currencies without conversion.
- Label forecasts and savings estimates as estimates; do not present them as measured savings.

## 5. Unit conversion quick reference

| From | To | Operation |
|---|---|---|
| ms | s | divide by 1,000 |
| s | ms | multiply by 1,000 |
| KB (decimal) | bytes | multiply by 1,000 |
| KiB (binary) | bytes | multiply by 1,024 |
| MB | GB | divide by 1,000 (decimal) or 1,024 (binary); state which |
| requests/s | requests/minute | multiply by 60 |
| percent | fraction | divide by 100 |

When a tool reports "kB" without saying which convention it uses, inspect the raw byte count or label the number as approximate.

## 6. Common mismatches

- Comparing a server p95 with a client p95 and calling the difference "network overhead".
- Comparing Lighthouse LCP with field LCP; the device, network and population differ.
- Comparing gzip bundle size with a budget written for brotli.
- Comparing a monthly total cost across months with different traffic.
- Comparing a p95 computed from daily averages with a p95 computed from raw requests.
- Comparing an aggregate page weight with a per-route budget.
- Reporting a throughput number without the error rate that accompanied it.

Resolve the mismatch before drawing a conclusion. If the raw data cannot be recovered, mark the comparison inconclusive.
