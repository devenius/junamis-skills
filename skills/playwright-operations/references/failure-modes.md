# Operations failure modes and diagnostics

## Artifacts

| Symptom | Cause | Fix |
|---|---|---|
| No trace on failure | `trace: 'off'` | Failure-focused mode |
| Trace missing for the original failure | `on-first-retry` with retries | `retain-on-first-failure` or capture both |
| Disk full during run | Always-on video/trace | Reduce modes and retention |
| Report is huge | Raw traces bundled with HTML | Separate summary and raw artifacts |
| Report unreadable | No merge after sharding | Blob + `merge-reports` |
| Artifact upload fails | Size or path wrong | Check `outputDir`, compression, retention |
| Secrets in artifact | Real session captured | Redact, restrict, rotate |

## Parallelism and sharding

| Symptom | Cause | Fix |
|---|---|---|
| Timeouts everywhere | Workers above app capacity | Lower workers; measure |
| Uneven shards | File-based split | Timing data or project split |
| Empty shard fails | Newer behavior without `--pass-with-no-tests` | Correct shard selection |
| Data collisions across shards | Shared database/accounts | Isolated per-shard data |
| Browser install repeated | No cache | Cache keyed by version |
| Different results per shard | Environment drift | Same image, seed, timezone |

## Timeouts

| Symptom | Cause | Fix |
|---|---|---|
| Test timeout, action stuck | Missing wait or slow app | Trace the action |
| Assertion timeout, element present | Wrong locator or stale state | Locator/assertion fix |
| Navigation timeout | Cold server or wrong URL | Readiness check, baseURL |
| Everything slow at once | Environment or worker pressure | Compare a single-worker run |

## Retries and misclassification

| Symptom | Cause | Fix |
|---|---|---|
| Green only with retries | Real flake | Classify and fix |
| Flake "fixed" then returns | One green rerun | Repeat runs and history |
| Retry duplicated a charge | Non-idempotent flow | Disable retries or make idempotent |
| Different failure on retry | State leak | Isolation investigation |
| Quarantine list grows | No owner/expiry | Review and expire |

## Evidence quality

| Symptom | Cause | Fix |
|---|---|---|
| "Works locally" | Version, timezone, fonts, workers differ | Match the environment |
| Trace screenshot read only | Superficial triage | Read DOM and network at the step |
| No classification | Ad hoc triage | Use the record template |
| Can't reproduce | Environment-specific | Capture CI artifact, compare versions |

## Stop conditions

Report a blocker when:

- artifacts cannot be collected or uploaded;
- the failure cannot be reproduced and no CI evidence exists;
- sharding or retries would duplicate destructive side effects;
- artifacts contain secrets that must be rotated before further uploads.

State the command, artifact path, what was read, the classification confidence, and what is still unknown. Do not declare a flake fixed without repeated evidence.
