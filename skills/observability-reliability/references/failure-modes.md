# Failure modes

## When to load this reference

Load this when an SLO, alert, runbook, synthetic check or capacity signal is already in place but is misleading, noisy, stale or unowned. Use it to diagnose the failure and decide whether to repair, downgrade or remove the artifact.

## 1. Triage sequence

Work in this order; later fixes hide earlier ones.

1. **Is the signal computable?** Run the SLI query against the named source. Check for missing series, zero denominators, label churn and stale data.
2. **Does the ratio mean what the name says?** Compare the good-event definition with a sample of real requests. A technically successful but wrong response is not good.
3. **Does the target match the window and architecture?** Recompute the budget and confirm the target was not copied or silently changed.
4. **Is the alert evaluating the intended series?** Inspect the rule, its labels, its step and its evaluation time. Check for duplicate or shadowed rules.
5. **Can a responder act?** Open the runbook link as an on-call user. Confirm the first mitigation is safe and approved.
6. **Was the path tested?** Fire a controlled alert, run the probe against a broken path, or mark the path `unverified`.

Record which step failed. "The alert is noisy" is not a diagnosis.

## 2. Target and data failures

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Industry target copied | 99.99% promised on one instance | Compare target with architecture and dependency count | Lower the target or fund redundancy; record the decision |
| Denominator padded | Ratio looks healthy during an outage | Inspect the query for synthetic, cache or retry traffic | Remove padding; rebuild the SLI from valid events |
| Exclusions too broad | Real failures disappear | Sample excluded requests and count them | Narrow exclusions to probes and health checks |
| Averages hide the tail | Daily SLO passes while users report slowness | Compare per-window ratios and percentiles | Use ratio-over-window or latency percentile SLI |
| Time-based and count-based mixed | Burn rate does not match the budget | Check numerator, denominator and window units | Pick one method; document the conversion |
| Data gap treated as success | Ratio jumps to 100% when scraping stops | Check series continuity and scrape health | Treat missing data as `unmeasured`; alert on the gap |
| Target changed quietly | Budget suddenly "recovers" | Compare SLO documents and rule constants | Require owner approval and an audit note for changes |

## 3. Alerting failures

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Threshold alert on raw errors | Pages for harmless blips | Compare page count with actual incidents | Replace with burn-rate rules |
| Constants copied across windows | Burn alert fires too late or never | Recompute `f × W / w` | Update constants and add a unit test |
| Single-window alert | Long reset time or missed slow burn | Inspect the rule for one window only | Add a short confirmation window and a ticket tier |
| Duration used instead of burn rate | Total outage and mild outage page at the same time | Check `for:` and window size | Remove duration-only logic; use multiwindow burn |
| Duplicate rules | Same incident pages three times | List rules that can fire together | Keep one page per severity; suppress lower tiers |
| Alert on cause, not symptom | Page fires but users are fine, or vice versa | Compare alert signal with user SLI | Page on the journey; keep cause signals for diagnosis |
| Expensive rule | Evaluation lags or times out | Measure rule evaluation duration | Add a recording rule or increase the step |
| Low-traffic false page | One failure produces a huge burn | Inspect denominator volume | Use longer window, synthetic traffic or lower target |

## 4. Runbook failures

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Link rot | Page links to a 404 or an internal wiki | Open the URL as an on-call account | Fix the annotation; add a link check to review |
| Stale procedure | Steps reference a removed service or flag | Compare steps with current deploy and flag inventory | Update, exercise, record the date |
| Unsafe first step | Responder is told to edit production data | Review the mitigation order | Replace with a reversible flag or traffic action; require approval |
| No recovery check | Mitigation appears to work but users still fail | Look for a user-facing verification step | Add a journey check and a time bound |
| Missing escalation | Responder waits alone | Check the next team, threshold and contact | Add escalation and test the route |
| Runbook is a novel | Nobody reads it during an incident | Time a responder finding the first action | Cut to verify, diagnose, mitigate, escalate, recover |
| Secret in the runbook | Credential or token pasted into steps | Scan the document and its history | Redact, rotate, restrict access, notify the owner |

## 5. Synthetic and dashboard failures

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Probe asserts status only | 200 error page passes | Inspect assertions | Assert content marker, schema or business result |
| One-location page | Provider edge issue pages the service team | Compare locations | Require multiple locations or route single-location to ticket |
| Synthetic in user SLI | Uptime looks good while users fail | Inspect labels and query filters | Tag and exclude probes; alert separately |
| Shared production credentials | Probe failure locks or corrupts real accounts | Review probe account and data | Use a dedicated least-privilege test account |
| Dashboard built for browsing | Responder cannot find impact or change | Time a blind responder | Rebuild around impact, burn, dependencies, saturation and change |
| Missing change markers | Cause is guessed from memory | Check deploy and flag annotations | Automate annotations; show timezone |
| Clock skew | Cross-service order is impossible | Compare timestamps across sources | Synchronise clocks; show source timezone |
| Personal data on dashboard | Customer identifiers visible broadly | Inspect panels and access list | Aggregate, restrict, redact |

## 6. Capacity and ownership failures

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Saturation alert without symptom | Pages on CPU that never harms users | Compare saturation with latency and errors | Tie threshold to the predicted symptom or downgrade |
| Headroom assumed | One zone loss causes an outage | Review peak usage versus remaining capacity | Measure degraded-mode capacity; add headroom |
| Pool or queue ignored | Fast dependency still slow under load | Check wait time and queue age | Bound the queue and pool; measure wait, not only service time |
| Growth not modelled | Limit reached without warning | Compare growth rate with the limit date | Add forecast, quota review and a capacity plan |
| Unowned alert | Nobody knows whether to act | Inspect route and owner fields | Assign owner or delete; record the decision |
| Ownership by author | Alert pages someone who left | Check rotation membership | Move to the responding team and test the route |
| Review never happens | Targets and runbooks drift | Check review dates | Schedule review after architecture or traffic change |

## 7. Reporting a blocked or partial result

When you cannot complete the work, report:

- the exact artifact or signal that could not be verified;
- why: missing access, missing data, unresolved owner decision or unavailable backend;
- what you did verify and how;
- the risk while the gap remains;
- the decision or access needed, and from whom.

Never describe an untested alert, probe or runbook as working. Mark it `unverified` or `not exercised`.

## 8. Post-incident check

- Did the alert fire before a user reported the problem?
- Did the runbook's first action help, or did responders improvise?
- Was the dashboard sufficient to rank hypotheses?
- Did any capacity signal predict the failure?
- Which alert, probe, threshold or runbook needs a change, and who owns it?

Convert every "yes, but" into an action with an owner and a date.

## Sources

- Google SRE, *The Site Reliability Workbook* (2018), ch. 5 "Alerting on SLOs" and ch. 14 "Configuration Design and Best Practices" (accessed 2026-12-07): https://sre.google/workbook/alerting-on-slos/
- Google SRE, *Site Reliability Engineering* (2016), ch. 6 "Monitoring Distributed Systems" and ch. 15 "Postmortem Culture" (accessed 2026-12-07): https://sre.google/sre-book/monitoring-distributed-systems/
- Google SRE, *The Site Reliability Workbook* (2018), ch. 4 "Monitoring" (accessed 2026-12-07): https://sre.google/workbook/monitoring/
- Prometheus documentation, *Alerting practices* (checked 2026-12-07; rule behaviour depends on the installed version): https://prometheus.io/docs/practices/alerting/
- Brendan Gregg, *The USE Method* (checked 2026-12-07): https://www.brendangregg.com/usemethod.html
