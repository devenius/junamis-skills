# Sources

All pages below were opened on **2026-12-08** while authoring this skill. Versions are what each page reported that day; always confirm the installed version in the project.

| Source | URL | Version / date seen | Supports |
|---|---|---|---|
| Google, *Web Vitals* | https://web.dev/articles/vitals | Last updated 2024-10-31; checked 2026-12-08 | LCP 2.5 s, INP 200 ms, CLS 0.1 at p75; lab versus field measurement |
| hyperfine | https://github.com/sharkdp/hyperfine | README install examples use v2.0.0; checked 2026-12-08 | Command-line benchmarking, warmup, run counts, statistical analysis, JSON/CSV export |
| pytest-benchmark documentation | https://pytest-benchmark.readthedocs.io/ | v5.3.1 (2026-11-01); checked 2026-12-08 | Calibration, pedantic mode, comparison of past runs, JSON export |
| Criterion.rs documentation | https://bheisler.github.io/criterion.rs/book/ | Checked 2026-12-08 | Statistics-driven micro-benchmarks and automatic regression detection in Rust |
| Google Benchmark | https://github.com/google/benchmark | Checked 2026-12-08 | C++ micro-benchmark harness; prevents work from being optimized away |
| Node.js, *Command-line API* | https://nodejs.org/api/cli.html | Node.js v26.14.0 docs; checked 2026-12-08 | `--cpu-prof`, `--heap-prof`, `--prof` and related profiling flags |
| Node.js, *Performance measurement APIs* | https://nodejs.org/api/perf_hooks.html | Node.js v26.14.0 docs; checked 2026-12-08 | Histograms, percentiles, statistical comparisons and event-loop delay |
| Grafana k6, *Thresholds* | https://grafana.com/docs/k6/latest/using-k6/thresholds/ | "latest" docs; checked 2026-12-08 | Pass/fail criteria and abort-on-fail for load-test gates |

## Version caveats

- Benchmark-framework flags, defaults and statistics differ across releases. The versions above are a snapshot, not a requirement.
- Web Vitals thresholds and metric definitions change on an annual cadence; read the current official page before asserting compliance.
- Node.js profiling flags are runtime-version dependent; v26.14.0 is the documentation version seen here. Older LTS lines may differ.
- k6 threshold expressions and aggregation methods are tool-version dependent.

No benchmark, load test or optimization was executed while authoring this skill. No speedup numbers are claimed: every performance claim must come from the project's own before/after measurement.
