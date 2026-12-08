# Sources

All pages below were opened on **2026-12-08** while authoring this skill. Version numbers are what the page reported that day; verify the installed version in the project before relying on a specific API, flag or threshold.

| Source | URL | Version / date seen | Supports |
|---|---|---|---|
| Brendan Gregg, *The USE Method* | https://www.brendangregg.com/usemethod.html | Page last updated 2017-08-24; checked 2026-12-08 | Utilization, saturation and errors per resource; why long averages hide short saturation |
| Google SRE, *Site Reliability Engineering*, ch. 21 "Handling Overload" | https://sre.google/sre-book/handling-overload/ | Book published 2017; checked 2026-12-08 | Capacity as resource cost rather than QPS; overload, quotas, retries and criticality |
| Google SRE, *The Site Reliability Workbook*, ch. 2 "Implementing SLOs" | https://sre.google/workbook/implementing-slos/ | Checked 2026-12-08 | SLI/SLO/error-budget framing, latency percentiles and user-journey measurement |
| Grafana k6, *Open and closed models* | https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/ | "latest" docs; checked 2026-12-08 | Arrival-rate versus closed-loop load and coordinated omission |
| Grafana k6, *Thresholds* | https://grafana.com/docs/k6/latest/using-k6/thresholds/ | "latest" docs; checked 2026-12-08 | Pass/fail criteria, percentile thresholds and abort-on-fail |
| HdrHistogram | https://hdrhistogram.github.io/HdrHistogram/ | Checked 2026-12-08 | High-dynamic-range histograms for latency; why averages and naive percentiles mislead |
| Node.js, *Performance measurement APIs* (`node:perf_hooks`) | https://nodejs.org/api/perf_hooks.html | Node.js v26.14.0 docs; checked 2026-12-08 | `Histogram`, percentiles, event-loop utilization and delay for in-process measurement |

## Version caveats

- k6 executor names, threshold semantics and metric aggregation change between releases. Read the installed version's docs and record the version with any run.
- Node.js `perf_hooks` APIs are version-dependent; this table reflects v26.14.0. Older LTS lines may lack specific histogram helpers.
- Web Vitals thresholds and metric definitions evolve; see `performance-budgets` for the current official page rather than assuming the numbers here.
- Capacity formulas are arithmetic and do not depend on a tool version. The tools only supply the inputs; the assumptions remain yours to state.

No load test, benchmark or capacity measurement was executed while authoring this skill. The sources inform the method; they are not evidence about any particular system.
