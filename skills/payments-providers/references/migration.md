# Migration, modes and lock-in

## When to load this reference

Load when separating sandbox from live, moving from one gateway to another, adding a second provider, or judging vendor lock-in before it becomes an exit problem.

## Sandbox versus live

Treat them as two deployments of the same integration.

| Concern | Sandbox | Live |
|---|---|---|
| Credentials | Test secret and publishable keys | Live secret, restricted and publishable keys |
| Webhook secret | Separate endpoint secret | Separate endpoint secret |
| Base URL / SDK mode | Test mode flag or key prefix | Live mode |
| Data | Simulated objects, test cards | Real money and personal data |
| Storage | Separate database or namespace | Production |
| Dashboard | Sandbox or test dashboard | Live dashboard |

Rules:

- Derive the mode from the credential, and assert it at startup. Never accept a mode from a request parameter.
- Prefix or tag stored records with the mode. A test payment must be unmistakable in a shared table.
- Never copy live data into a sandbox. Use synthesized fixtures.
- Sandbox limitations are real: some methods, disputes, identity checks and asynchronous states are simulated differently or not at all. Record what the sandbox cannot prove.
- Do not send production traffic through test keys to "see what happens"; that is neither a test nor production.

Stripe, for example, documents sandbox and live as separate modes with separate keys and objects at https://docs.stripe.com/keys. Verify the equivalent for the detected provider.

## Migration between providers

A migration is a state migration, not only a code change.

### 1. Inventory

- Every stored provider ID: customers, payment methods, payments, subscriptions, invoices, refunds, disputes, payouts.
- Every provider-specific field, status and webhook handler.
- Which references are needed for support, accounting or chargeback evidence.
- Contractual and technical constraints: data export, token portability, notice period.

### 2. Decide the migration shape

| Shape | Use when | Risk |
|---|---|---|
| Big-bang cutover | Low volume, short window, old provider can be disabled | Highest; one failed step stops everything |
| Dual-run with routing | Medium/high volume, need a fallback | Two live integrations, two reconciliations |
| New payments only | Historic records only need read access | Mixed data for a long tail |
| Provider-agnostic adapter from day one | Long-term strategy | Upfront design cost |

### 3. Preserve history

- Keep old provider IDs and a mapping table (`old_provider`, `old_id`, `new_id`, `entity`).
- Keep the old webhook endpoint alive for a defined tail period so late refunds and disputes still arrive.
- Do not delete old payment records; accounting and disputes can reference them for years.
- Export statements and payout reports before losing dashboard access.

### 4. Cut over safely

1. Build the adapter and run it in shadow mode against sandbox.
2. Reconcile sandbox results between old and new.
3. Enable new provider for a small cohort behind a flag.
4. Compare status, amounts, fees and settlement for the cohort.
5. Widen gradually, with a documented rollback that does not strand payments.
6. Keep the old path read-only until the tail window ends.

### 5. Reconcile

- Match each payout to its payments and fees.
- Match refunds and disputes across both systems.
- Investigate unmatched items before declaring the migration complete.
- Record the date after which the old system is authoritative for nothing.

## Vendor lock-in

Lock-in is not only the provider's contract; it is how much of the provider leaked into your code and data.

Lock-in sources:

- provider object IDs and status strings as primary keys and states;
- provider-hosted subscription and invoice logic with no local mirror;
- saved payment methods that cannot be exported;
- webhooks as the only source of truth;
- provider-specific pricing or discount engines;
- dashboards as the only reporting surface;
- contractual minimums and settlement currency.

Reducing lock-in without over-engineering:

- Keep an adapter and internal money/status types.
- Mirror the subscription and invoice state you need for support.
- Export transaction and payout reports on a schedule.
- Keep customer and payment-method references, even if tokens cannot move.
- Avoid building your own billing engine solely to avoid lock-in; the cost is usually higher than the exit.

Accept some lock-in deliberately and write it down. A single-provider integration with a clean adapter and exported data is often better than two half-integrated gateways.

## Rollback

A rollback plan must answer:

- What happens to payments that started under the new provider?
- Can the old provider still receive late webhooks?
- Are records written by the new path readable by the old code?
- Who decides to roll back, and what is the trigger?
- How are customers with an in-flight payment handled?

A flag flip is not a rollback if the data written in between is unreadable by the old code.
