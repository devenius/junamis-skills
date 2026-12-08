# Alerting and budgets

## When to load this reference

Load this when you are turning an SLO into alert rules, choosing page versus ticket, tuning windows, or reviewing who owns and receives an alert. It assumes the SLI already has a trustworthy numerator and denominator.

## 1. Alert on budget consumption

A threshold on the instantaneous error rate is either too sensitive or too slow. Burn rate expresses urgency in the currency the team already agreed to spend.

`burn rate = observed error ratio / (1 - SLO)`

- Burn rate 1 consumes the whole budget in one SLO window.
- Burn rate 14.4 consumes 2% of a 30-day budget in one hour.
- Burn rate 6 consumes 5% of a 30-day budget in six hours.
- Burn rate 1 for three days consumes 10% of a 30-day budget.

The starting parameters from the SRE Workbook, for a 99.9% SLO over 30 days:

| Severity | Long window | Short window | Burn rate | Budget consumed |
|---|---|---|---|---|
| Page | 1 hour | 5 minutes | 14.4 | 2% |
| Page | 6 hours | 30 minutes | 6 | 5% |
| Ticket | 3 days | 6 hours | 1 | 10% |

General formula for any SLO window `W` and desired budget fraction `f` in alert window `w`: `threshold = f × W / w`. Recalculate instead of copying the table. On a 28-day window the same three thresholds are about 13.4, 5.6 and 0.93.

## 2. Use two windows

The long window provides precision; the short window proves the burn is still active and improves reset time. Require both with `and`.

```yaml
# Placeholders: replace metric names and the 0.001 budget with project values.
groups:
  - name: checkout-slo
    rules:
      - record: slo:checkout_error_ratio:rate1h
        expr: |
          sum(rate(slo_errors_total{service="checkout"}[1h]))
          /
          sum(rate(slo_requests_total{service="checkout"}[1h]))
      - alert: CheckoutBudgetBurnFast
        expr: |
          slo:checkout_error_ratio:rate1h > (13.44 * 0.001)
          and
          slo:checkout_error_ratio:rate5m > (13.44 * 0.001)
        labels:
          severity: page
          slo: checkout-availability
        annotations:
          summary: "Checkout is burning its 28-day error budget fast"
          runbook_url: "https://runbooks.example/checkout-availability"
```

Practical rules:

- Use recording rules for expensive ratios. Keep evaluation time comfortably below the shortest window.
- Keep one alert per severity and SLO. Suppress the ticket while the page is firing; do not send three notifications for the same burn.
- A `for:` duration does not replace multiwindow logic. It makes detection time independent of severity and resets on a single good evaluation.
- Alert on the user-facing SLI. Dependency alerts belong on a diagnostic dashboard unless the dependency is itself the contract.
- Include the SLO name, current burn, window and runbook in the payload. A page that requires opening a dashboard to learn what broke is incomplete.

## 3. Choose page or ticket

| Signal | Route | Expected response |
|---|---|---|
| Fast burn that will exhaust a large budget within hours | Page | Act now, mitigate, follow the runbook |
| Slow burn with days of runway | Ticket | Fix in the next working period |
| Single probe failure from one location | Ticket or none | Confirm from another location before paging |
| All locations failing a critical journey | Page | Treat as user-facing until proven otherwise |
| Saturation that has not yet caused errors | Ticket or capacity plan | Add headroom before it becomes a page |
| Alert with no owner or action | Delete | Record why it was removed |

Page load is a design constraint. If a rule pages more than a few times per week without a real incident, it is noise, even if the number is technically above a threshold.

## 4. Handle low traffic and extreme targets

- **Low traffic:** one failure can look like a 1000× burn. Use synthetic traffic, a longer window, a time-based SLI, grouped journeys or a lower target. Do not page on a single request in a quiet hour unless that request is genuinely high-value.
- **Very high availability:** a 99.999% target exhausts its monthly budget in about 26 seconds of full outage. Alerting cannot defend that target; the architecture must make total outage improbable. Canary the change and detect at the canary.
- **Very low availability:** a 90% target may never reach a 2%-in-one-hour burn even during a total outage. Tune the budget fraction and window to the target.

Record which adjustment was used. A target quietly lowered during an incident is not a tuning decision.

## 5. Assign ownership

Every alert record needs these fields. Missing fields are a finding, not a documentation nicety.

| Field | Content | Example |
|---|---|---|
| Alert ID | Stable rule name | `checkout-budget-burn-fast` |
| SLO | Target and window it defends | Checkout availability 99.9% / 28d |
| Owner | Team accountable for the response | Payments on-call |
| Route | Pager, ticket queue or chat | PagerDuty `payments-primary` |
| Severity | Page, ticket, informational | Page |
| Runbook | Resolvable URL and last exercise date | `/runbooks/checkout` (2026-11-18) |
| Action | First safe mitigation | Disable `checkout_v2`, then inspect dependency |
| Review | Last and next review | Reviewed 2026-12-01; next 2027-03-01 |

Ownership is not the person who wrote the rule. It is the team that must respond at 03:00.

## 6. Test the rule, not the query

1. Fire a synthetic series or use the backend's rule-test facility in a non-production namespace.
2. Confirm the alert enters pending, fires after the intended condition, and resolves when the series returns below threshold.
3. Confirm the notification reaches the named route with the expected severity.
4. Confirm the runbook link opens for an on-call account.
5. Record the test time, rule revision and observed notification. Mark untested branches `unverified`.

## 7. Anti-patterns

| Anti-pattern | Why it fails | Replacement |
|---|---|---|
| Alerting on CPU above 80% | Saturation may be harmless or may already be too late | Alert on the user symptom; use saturation to diagnose |
| One alert per endpoint | Rule sprawl and duplicate pages | One SLO rule per journey |
| Static threshold copied from a blog | Does not match traffic, window or target | Derive from budget fraction and window |
| Page and ticket for the same burn | Duplicate interruptions | Page fast burn, ticket slow burn, suppress duplicates |
| Missing or aggregate-only denominator | Ratio is undefined or flattering | Require a minimum volume and a real denominator |
| Runbook as a wiki page nobody owns | Link rots; steps drift | Owner, review date and link check |
| Silencing without expiry | The gap becomes invisible | Time-boxed silence with a reason and a follow-up |

## 8. Review checklist

- [ ] Burn-rate thresholds are recalculated for the project's SLO window.
- [ ] Page rules require both a long and a short window.
- [ ] Ticket rules cover slow burn that a page would miss.
- [ ] Evaluation cost and step size are compatible with the shortest window.
- [ ] Every rule has an owner, severity, route, runbook and action.
- [ ] Duplicate notifications are suppressed by severity.
- [ ] The rule was fired and resolved in a controlled test.
- [ ] Low-traffic behaviour was checked with a realistic denominator.
- [ ] Deleted or downgraded alerts are recorded with a reason.

## Sources

- Google SRE, *The Site Reliability Workbook* (2018), ch. 5 "Alerting on SLOs" (accessed 2026-12-07): https://sre.google/workbook/alerting-on-slos/
- Google SRE, *The Site Reliability Workbook* (2018), ch. 2 "Implementing SLOs" (accessed 2026-12-07): https://sre.google/workbook/implementing-slos/
- Prometheus documentation, *Alerting rules* and *Alerting practices* (checked 2026-12-07; syntax depends on the installed version): https://prometheus.io/docs/practices/alerting/
- Prometheus documentation, *Recording rules* (checked 2026-12-07): https://prometheus.io/docs/practices/rules/
- Google SRE, *Site Reliability Engineering* (2016), ch. 6 "Monitoring Distributed Systems" (accessed 2026-12-07): https://sre.google/sre-book/monitoring-distributed-systems/
