# Cost and quota

Load when setting budgets, quotas or investigating OCI spend.

## Two different guardrails

| Control | Set by | Effect | Stops spend? |
|---|---|---|---|
| Budget | Customer admin | Alerts on actual or forecast spend | No; soft limit |
| Compartment quota | Customer admin | Blocks creation of over-quota resources | Yes, for that compartment |
| Service limit | Oracle | Caps resources in a region/tenancy | At the limit; can be raised |

A budget is not a spending cap. If you need a hard cap, use a compartment quota and accept that it can block legitimate launches.

## Budgets

- Created in the root compartment even when targeting another compartment.
- Target a compartment or a tag; child compartments are included.
- Monthly recurring or single non-recurring (up to one year).
- Alerts at a percentage or an absolute amount, on actual or forecast spend.
- Evaluated periodically (documented as every 24 hours), so a spike can outrun an alert.

```bash
oci budgets budget list --compartment-id <tenancy>
oci budgets alert-rule list --budget-id <id>
```

## Compartment quotas

Quota statements use `set`, `unset` or `zero`:

```
set compute-core quota standard-e-core-count to 100 in compartment apps
zero object-storage quota standard-storage-size-gb to 0 in compartment sandbox
```

```bash
oci limits quota list --compartment-id <c>
oci limits quota get --quota-id <id>
oci limits value list --service-name <svc> --compartment-id <c>
```

Check quota before diagnosing a launch failure as capacity.

## Cost drivers in OCI

- OCPU-hours and memory-hours for flex compute, running or idle.
- Block and boot volume storage plus backups.
- Object Storage bytes, requests and cross-region replication.
- Egress and NAT gateway processing.
- Load balancers, OKE cluster fees and managed databases.
- Idle resources: unattached volumes, reserved public IPs, old backups.

## Cost review method

1. Export cost by service and tag.
2. Find the top three drivers.
3. Classify each as design, waste or guardrail gap.
4. Fix waste first (orphans, idle instances), then design, then add guardrails.
5. Verify the change in the next billing period; do not claim savings before the bill shows them.

Do not quote prices or promise savings. Measure before and after.
