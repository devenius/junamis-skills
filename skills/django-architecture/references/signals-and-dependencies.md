# Signals and dependencies

Signals are Django's in-process publish/subscribe mechanism. They are a tool for decoupling a sender from unknown receivers, not a general-purpose way to organize business logic.

## How signals behave

- A signal is sent synchronously by default: receivers run in the caller's thread and transaction, before the send call returns.
- `Signal.asend()` and async receivers exist in recent Django; the async path has its own semantics and should be verified against the installed version.
- `post_save`, `pre_save`, `pre_delete`, `post_delete` and `m2m_changed` are the common model signals.
- `QuerySet.update()` and `bulk_create()` do not send per-row `save()` signals; `delete()` sends delete signals but not `save()` signals. Receivers written for single saves can be skipped.
- `post_save` fires during fixtures (`loaddata`) and migrations unless receivers check `raw` or run only where intended.
- An exception in a receiver propagates and can roll back the surrounding transaction.
- Receiver order is registration order, which depends on import order.

Reference: https://docs.djangoproject.com/en/6.1/topics/signals/

## Use a signal when

- a third-party or plugin app must react without the sender importing it;
- registration is genuinely open-ended (extensions, audit hooks);
- the receiver is optional and its failure should not change the sender's outcome (and you handle that explicitly).

## Use an explicit call when

- the order of effects matters;
- the effect must happen only after commit;
- failure should roll back or be reported;
- the behavior is a core business rule;
- tests need to assert the call.

```python
# explicit, testable
@transaction.atomic
def place_order(...):
    order = Order.objects.create(...)
    transaction.on_commit(lambda: send_confirmation.delay(order.pk))
    return order
```

```python
# implicit: hard to order, fires in fixtures, runs inside the save transaction
@receiver(post_save, sender=Order)
def on_order_saved(sender, instance, created, **kwargs):
    send_confirmation.delay(instance.pk)
```

If a signal remains, make it idempotent, check `created`/`raw`, enqueue after commit, and register it once.

## Dependency direction

A clean Django graph is one-way:

```
entrypoints (views, admin, commands, tasks, middleware)
        ↓
application (services)  →  selectors
        ↓                     ↓
domain (models, errors, value objects)
        ↓
infrastructure (adapters: email, payments, storage)
```

Rules:

- Models do not import views, serializers, services or adapters.
- Services may import models and selectors; adapters implement interfaces owned by the domain.
- Views do not import models for writes; they call services. Reads may use selectors.
- Settings import nothing from apps.
- Signals live in an app's `signals.py`, registered from `ready()` once, or better, are replaced by explicit calls.

## Detecting cycles

```bash
rg -n "^from apps\.|^import apps\." apps/ --glob '*.py'
pip install import-linter   # optional; project-dependent
```

A local import inside a function is often a symptom of a cycle, not a fix. Move the shared type or protocol to a lower module.

## Testing signal behavior

- Test the receiver directly as a function with a constructed sender/instance.
- Test the integration path once (save → effect) with the effect faked.
- Test that `loaddata`/migrations do not trigger production side effects.
- Test that a receiver exception does not leave half-applied state.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Duplicate emails | Receiver registered twice or fires on every save | Check `created`, register once, idempotency key |
| Email on rolled-back order | Side effect inside the transaction | `transaction.on_commit` |
| Missing effect on bulk import | `bulk_create`/`update` skips `save` signals | Explicit call after the bulk operation |
| Fixture loads send notifications | `post_save` during `loaddata` | Check `raw`, guard by environment |
| Import cycle | Signal module imports models which import the app | Move registration, use `apps.get_model` |
| Hidden ordering bug | Receivers depend on registration order | Replace with one explicit orchestrating call |
