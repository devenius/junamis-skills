# Capacity note

## Metrics (30 days)

Netdata `dbengine` is configured with tier 0 at 2 GiB and 30 days, and tier 1
at 1 GiB and 90 days. Size caps in Netdata are soft: it deletes whole old data
files after writing, so the filesystem needs headroom above the configured
values.

A rough estimate for the local fixture: 200 unique metrics × 86,400 samples/day
× 30 days × ~0.6 compressed bytes ≈ 310 MB. At 2,000 metrics the same model is
about 3.1 GB, which is why the 2 GiB cap (not the time cap) would win. Measure
`dbengine` retention on the real host instead of trusting this estimate.

## Logs (7 days)

Netdata does not store the application logs; Docker's `json-file` driver does.
Each container is capped at `max-size: 20m` and `max-file: 7`, so the worst case
is 140 MB per container. At the observed ~20 MB/day of agent logs that is about
seven days; at a higher rate it is less. This is a bounded-volume approximation,
not a guaranteed seven-day window. If seven days must be a guarantee, ship the
logs to the team's log store or raise the rotation budget and record the disk
cost.

## Disk budget

| Item | Budget |
|---|---|
| Netdata tier 0 | 2 GiB |
| Netdata tier 1 | 1 GiB |
| Netdata metadata/caches | ~0.5 GiB |
| Container logs (4 containers × 140 MB worst case) | ~0.6 GiB |
| PostgreSQL and Redis data | host-owned, outside this repo |
| Headroom (size caps are soft) | ≥ 2 GiB |

The monitoring footprint is therefore about 6 GiB plus the database data. The
dashboard stays local; no Cloud plan is involved.
