# Capacity note

## Metrics (30 days)

Tier 0 is capped at 3 GiB and 30 days; tier 1 is capped at 90 days. Netdata
size caps are soft, so the filesystem needs headroom above the configured
values. A rough model for the fixture is 200 metrics × 86,400 samples/day × 30
days × ~0.6 compressed bytes ≈ 310 MB; a larger host scales with its metric
count. Measure the real `dbengine` usage instead of trusting the estimate.

## Logs (7 days)

Container logs use Docker's `json-file` driver with `max-size: 8m` and
`max-file: 12`, i.e. at most 96 MB per container and about 384 MB for the four
services. That is a bounded-volume approximation of the seven-day window, not
a guarantee; a guarantee needs a log store with a time-based policy. The team
requirement is 7 days, and this note records the constraint.

## Disk budget

| Item | Budget |
|---|---|
| Netdata tier 0 | 3 GiB |
| Netdata tier 1 | 1 GiB |
| Metadata and caches | ~0.4 GiB |
| Container logs (4 × 96 MB) | ~0.4 GiB |
| Headroom (soft caps) | ≥ 2 GiB |
| PostgreSQL and Redis data | host-owned |

About 7 GiB plus database data. Nothing is exported to a cloud service.
