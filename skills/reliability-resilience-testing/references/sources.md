# Sources

Checked 2026-12-08. Versions are the latest stable ones visible on the project pages at that time; they change frequently. Pin the version you actually use and re-check its documentation.

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Principles of Chaos Engineering | Site last updated 2019-03; checked 2026-12-08 | https://principlesofchaos.org/ | Steady state, hypothesis, real-world events, blast radius |
| Chaos Mesh documentation, *Versions* | Latest stable v2.8.9, released 2026-11-28; checked 2026-12-08 | https://chaos-mesh.org/versions | Kubernetes fault injection |
| LitmusChaos releases | 3.33.0, released 2026-10-15; checked 2026-12-08 | https://github.com/litmuschaos/litmus/releases/tag/3.33.0 | Kubernetes chaos platform |
| Chaos Toolkit on PyPI | 1.21.4, released 2026-10-05, requires Python 3.12+; checked 2026-12-08 | https://pypi.org/project/chaostoolkit/1.21.4/ | Declarative experiments |
| AWS Fault Injection Service User Guide | Service documentation; opened 2026-12-08 | https://docs.aws.amazon.com/fis/latest/userguide/what-is.html | Targets, stop conditions, managed fault injection |
| Shopify Toxiproxy releases | v2.13.0, released 2026-10-14; checked 2026-12-08 | https://github.com/Shopify/toxiproxy/releases/tag/v2.13.0 | Deterministic network faults in tests |
| Grafana k6 releases | v2.4.0, released 2026-11-12; checked 2026-12-08 | https://github.com/grafana/k6/releases/tag/v2.4.0 | Load generation |
| Google SRE, *The Site Reliability Workbook* | 2018 edition; TOC opened 2026-12-08 | https://sre.google/workbook/table-of-contents/ | Postmortem culture, overload recovery |

## Version caveats

- Chaos CRDs, fault types, selectors and default behaviour differ between releases. A manifest written for one version may fail silently or target the wrong resource on another. Verify against the installed version.
- Toxiproxy's HTTP API is unauthenticated by default; optional bearer-token auth (`TOXIPROXY_AUTH_TOKEN`) exists from v2.13.0. Never expose it to an untrusted network.
- k6 has both v1 and v2 release lines; features differ. Confirm which major the project uses.
- Chaos Toolkit experiments can declare Python dependencies, so the runtime environment can differ from the installed CLI. Pin and inspect them.
- AWS FIS actions and quotas change; check the current action reference before relying on a specific fault.

## What was not verified

- No experiment, fault injection or load test was executed while writing this skill. Tool versions were verified; behaviour on any particular system was not.
- No external chaos experiment library was downloaded or run. Treat any such artifact as untrusted code.
