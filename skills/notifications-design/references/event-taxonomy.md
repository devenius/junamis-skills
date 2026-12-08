# Event taxonomy

A taxonomy is the contract between product, engineering and the user's settings screen. Build it once, keep it stable, and never reuse an ID.

## Principles

- **Name by meaning, not by implementation.** `billing.payment_failed` survives a service rename; `stripe_webhook_42` does not.
- **Group by user mental model.** "Messages", "Orders", "Security", "Account", not "NotificationService" or "Worker A".
- **One event, many renderings.** An event ID may have push, email, SMS and in-app templates; it is still one event with one dedupe key.
- **Stable IDs are forever.** Retire an event; do not repurpose it. Preferences and analytics depend on the identity.
- **Urgency is a property of the event**, not of the campaign or the sender's mood.

## Recommended record

```yaml
id: order.shipped
category: orders            # user-facing group
audience: buyer
trigger: shipment.created  # one sentence or event source
urgency: time-sensitive    # critical | time-sensitive | informational | promotional
consent_class: transactional
default_channels: [push, in-app]
preference_key: orders.shipping
dedupe_key: "order.shipped:{order_id}"
owner: fulfilment
template_ids:
  push: order_shipped_push
  email: order_shipped_email
```

## Categories

Keep the number small and recognizable. A good starting set:

- Security and account (sign-in, password, MFA, suspicious activity)
- Transactions (receipts, payments, refunds, invoices)
- Orders and delivery
- Messages and mentions
- Social and activity
- Reminders and calendar
- Billing and subscription
- Product news and marketing

Each category needs a default policy, an owner, and a statement of whether it can be muted. Security normally cannot be muted the same way; state the policy and its legal basis.

## Lifecycle

1. Propose the event with the record above.
2. Review: is there an action, an audience and an urgency?
3. Assign templates and a preference key.
4. Add analytics: sent, delivered, opened, acted, opted out.
5. Retire with a deprecation note and a redirect for old links.

## Anti-patterns

- One category per team or service.
- A preference toggle per event (hundreds of toggles).
- Marketing events reusing a transactional consent class.
- Duplicate events for the same user-visible fact from two services; collapse at the source.
- Silent events that notify nothing but still consume a preference key.
