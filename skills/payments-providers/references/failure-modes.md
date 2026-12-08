# Provider failure modes

## When to load this reference

Load when a provider integration misbehaves: a mode mix-up, a duplicate or ambiguous charge, money that does not reconcile, an API upgrade, or an adapter that has become the product.

## Detection and recovery

| Failure | Detection | Cause | Recovery |
|---|---|---|---|
| Mode confusion | Test object in production, or a live key in a test process | Shared configuration, missing startup assertion | Assert key prefix and account at startup; separate secrets, endpoints and storage; tag and re-tag records; never copy live data to sandbox |
| Duplicate charge | Two provider objects for one order | Retry after timeout without idempotency or reconciliation | Reconcile by idempotency key and stored ID; refund the duplicate; add idempotency and an indeterminate state |
| Ambiguous outcome | Timeout or `5xx`; unknown whether the charge happened | Network failure after the provider processed the request | Retrieve by idempotency key or provider reference before retrying; never retry blindly |
| Money drift | Stored total differs from provider total | Float arithmetic, client-supplied amount, currency mix | Store minor units and currency; recompute server-side; reconcile and correct with an audit trail |
| Fee blind spot | Margin unexplained at payout | Fee not stored, or recomputed from an old schedule | Persist provider fee and net; reconcile to the payout report |
| Settlement mismatch | Payout does not equal sum of payments minus fees | Reserve, hold, refund, dispute or exchange spread | Model each adjustment as its own line; reconcile per payout |
| Silent API upgrade | Behavior changes with no code change | Unpinned dashboard default or SDK upgrade | Pin the API version, read the changelog, test in sandbox, record the version |
| Client-trusted price | Altered amount or currency accepted | Amount taken from the request | Recompute from a server-side price ID; reject mismatches |
| Status overwrite | Paid order regresses to pending | Provider status applied without version/time check | Store raw status plus derived state; apply monotonic transitions or last-observed time |
| Adapter bypass | Provider SDK imported in a controller or entity | Shortcut under deadline | Add a lint rule or architecture test; move the call into the adapter |
| Hard-coded region | Method or currency fails for some customers | One-size-fits-all integration | Verify methods per country and currency; select dynamically; record fallback |
| Unrotated keys | Old key works after a supposed rotation | Rotation not verified | Test denial of the old value; rotate with overlap |

## Provider outage

- Stop creating new charges if the provider is unavailable; queue only if the queued request can be safely retried with idempotency.
- Read status from your own records for in-flight payments; do not assume failure.
- Use the provider's status page and your own webhook backlog to establish impact.
- Degrade deliberately: show a clear message, offer another method only if fully integrated, and never mark an order paid without provider evidence.
- After recovery, reconcile the backlog before resuming normal traffic.

## Version upgrade checklist

1. Record the current API version and SDK version.
2. Read the provider's changelog for breaking changes between current and target.
3. Run the sandbox suite against the target version.
4. Test webhook payload shape, since event objects follow the endpoint's API version.
5. Roll out behind a flag; keep the old version pinned for rollback.
6. Compare reconciliation output before and after.
7. Update the recorded version in the project's documentation.

## Reporting

When blocked, state: the provider and version, the mode, the failing operation, the evidence (request ID, provider object ID without secrets), what was ruled out, and the decision needed. Never paste secret keys or full card data into a report.
