# Post-deploy verification protocol

Use after the user has deployed, or when designing the checks that will follow a rollout. Every step is read-only: GET requests only, against a named environment, with authorization.

## 1. Freeze the claim

Record before probing:

```text
Environment:        production | staging | preview | recovery
Base URL:           <exact URL>
Deployed by:        <person or pipeline>
Deploy timestamp:   <ISO-8601 with time zone>
Intended artifact:  <version> / <commit> / <digest>
Release record:     <path or link>
Authorization:      <who approved read-only checks>
Observation window: <start and end>
```

If the user cannot name the environment or the intended artifact, the verification is blocked. Do not infer either from a hostname.

## 2. Confirm identity before health

Find the field the runtime exposes: version, commit SHA, image digest, build timestamp or a combination. Compare it with the intended release.

| Result | Meaning | Action |
|---|---|---|
| Exact match on digest or commit | The intended artifact is running | Continue |
| Version matches but digest differs | A different build reused the version | Fail; treat as the wrong artifact |
| Version or commit is older | The old version is still serving | Fail; check rollout, routing and cache |
| Field absent | Identity cannot be confirmed | Mark identity unverified; do not claim success |
| Multiple instances disagree | A partial rollout is in progress | Record the distribution; evaluate against the rollout strategy |

A version label alone is weak evidence when the artifact can be rebuilt. Prefer content digest or commit.

## 3. Health and readiness

- `GET /health` (or the documented path): expect the documented status within the documented latency.
- `GET /ready` (or the documented path): expect the documented status. Readiness usually checks dependencies; a 200 health with a failing ready is a finding.
- Read the body only far enough to confirm the documented field. Do not paste full responses containing secrets, personal data or internal topology.
- Distinguish liveness from readiness: a live process with no database connection is not ready to serve.

### Read-only HTTP rules

1. Use GET only. Never POST, PUT, PATCH or DELETE.
2. Do not log in as a real user or reuse a customer session. If a path needs authentication, use an approved read-only probe identity or mark the path unverified.
3. Do not follow redirects into a login page and call the result healthy. Without `curl -L`, record the status and `Location`; with a browser, record the final URL.
4. Do not send payloads, upload files, trigger jobs or change feature flags.
5. Do not use a discovered token or credential. If one appears in output, redact it and report the exposure.
6. Respect rate limits. A smoke set is a handful of requests, not a load test.

Example probes:

```bash
curl -sS -o /dev/null -w '%{http_code} %{time_total}\n' https://<host>/health
curl -sS -o /dev/null -w '%{http_code} %{time_total}\n' https://<host>/ready
curl -sS -o /dev/null -w '%{http_code} %{time_total} %{redirect_url}\n' https://<host>/<critical-path>
```

Do not run these against an environment you are not authorized to probe.

## 4. Smoke set

The release record should list the critical paths. If it does not, ask for them or propose a short set and get approval.

For each path, record:

| Field | Example |
|---|---|
| Path and method | `GET /checkout/cart` |
| Expected | 200 within 500 ms |
| Observed | 200, 412 ms |
| Content assertion | Response contains the cart heading or expected JSON key |
| Result | pass / fail / unverified |
| Evidence | Timestamp and status line |

Keep the set small and stable: the home page, sign-in entry, the primary read path, the primary conversion path and any path the release specifically changed. A broad regression suite belongs to `testing`, not to post-deploy verification.

If a critical path requires a write, do not perform it. Record it as unverified and name the person who must run the controlled check.

## 5. Canary comparison

A canary is only evidence when the canary population and the baseline are comparable.

1. Name the population: percentage of traffic, a region, a tenant cohort or an internal user set.
2. Name the window. Short windows over low traffic are inconclusive.
3. Compare error rate, latency percentiles, saturation and dependency errors between canary and baseline.
4. Check that the telemetry can actually segment the canary. Aggregate metrics can hide a failing canary.
5. Apply the stop threshold agreed before the rollout. Stop on a critical-path failure even if aggregate numbers look acceptable.
6. Record the result as pass, fail or inconclusive. A missing baseline makes it inconclusive, not passing.

Typical stop signals:

- error rate above the canary threshold for the window;
- p95 or p99 latency above budget or baseline by a stated margin;
- saturation, queue depth or dependency timeout increase;
- a critical smoke path failing in the canary;
- a security or data-integrity signal.

## 6. Evidence record

```markdown
# Deployment verification: <environment> <version>

Target: <base URL>
Artifact: <version> / <commit> / <digest>
Deployed at: <timestamp>
Verified at: <timestamp>
Authorization: <who approved>

## Identity
<field> = <observed>; expected <intended>; result: pass | fail | unverified

## Checks
| Check | Method/path | Expected | Observed | Result |
|---|---|---|---|---|
| Health | GET /health | 200 < 2 s | 200, 180 ms | pass |
| Readiness | GET /ready | 200 | 200, 210 ms | pass |
| Cart | GET /cart | 200, key present | 200, key present | pass |
| Checkout write | POST /checkout | not run | read-only policy | unverified |

## Canary
Population: <...>; window: <...>; baseline: <...>; result: pass | fail | inconclusive

## Findings
- <severity>: <summary>; evidence: <timestamp, status>

## Not checked
- <path or signal>; reason; owner.

## Decision
complete | failed | blocked
```

## 7. Common mistakes

- Treating health as product verification.
- Comparing a version label while the digest changed.
- Verifying a preview or staging environment and reporting production.
- Following a redirect to a login page and calling it a pass.
- Retrying a failed write.
- Sampling one instant and calling it a canary window.
- Reporting "no errors" when logs or metrics were never read.
- Omitting the environment, timestamp or artifact identity from the evidence.
