# Capacity note

## Metrics: 30 days

Tier 0 is capped at 1 GiB and 30 days. Netdata size caps are soft: it removes
whole old data files after writing past the cap, so the filesystem needs
headroom above 1 GiB.

A rough model for this fixture: 200 metrics × 86,400 samples/day × 30 days ×
~0.6 compressed bytes ≈ 310 MB. With 2,000 metrics the model is about 3.1 GB,
so the 1 GiB size cap would bind before the time cap. Measure the real
`dbengine` usage on the host instead of trusting the estimate.

## Logs: 7 days

Docker's `json-file` driver stores the container logs, capped at `max-size:
10m` and `max-file: 10` per container. That is 100 MB per container worst case
and about 400 MB for the four services. At the fixture's log rate this covers
more than seven days; at a higher rate it covers less. Seven days is therefore
a bounded-volume approximation, not a guarantee. A guarantee needs a log store
with a time-based policy.

## Disk budget

| Item | Budget |
|---|---|
| Netdata tier 0 | 1 GiB |
| Netdata metadata and caches | ~0.3 GiB |
| Container logs (4 × 100 MB worst case) | ~0.4 GiB |
| Headroom (soft size caps) | ≥ 1 GiB |
| PostgreSQL and Redis data | host-owned, outside this repository |

The monitoring footprint is about 3 GiB plus database data. Nothing is sent to
a cloud service.
