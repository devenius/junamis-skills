# Service and selector layers

A layer is justified when it owns a decision, a transaction or a boundary. It is not justified because a diagram had a box labeled "services".

## Responsibilities

| Layer | Owns | Examples |
|---|---|---|
| Model | Intrinsic invariants and state transitions on one instance | `order.mark_paid()`, `clean()` rules, constraints |
| Selector / queryset | Read queries used by several callers | `open_orders_for(customer)` |
| Service | One use case spanning models, transactions or external effects | `refund_order(order_id, actor)` |
| Form / serializer | Input shape and field-level errors | DRF serializer, Django form |
| View / viewset / command / task | Transport and orchestration | HTTP status, CLI output, retries |
| Admin | Operator workflow | Actions that call the same service as the API |

## Fat models

Good fat-model logic:

```python
class Order(models.Model):
    def mark_shipped(self, at):
        if self.status != Status.PAID:
            raise InvalidTransition("ship requires paid")
        self.status = Status.SHIPPED
        self.shipped_at = at
        self.save(update_fields=["status", "shipped_at"])
```

It is intrinsic, has no request or external dependency, and is reusable by API, admin and commands.

Bad fat-model logic:

```python
def mark_shipped(self, at):
    send_email(...)          # external effect
    requests.post(...)       # network
    requests_cache.clear()   # global state
```

That belongs in a service that owns the transaction and the side effect.

## Services

```python
# apps/orders/services.py
from django.db import transaction

@transaction.atomic
def refund_order(*, order_id: int, actor) -> Refund:
    order = Order.objects.select_for_update().get(pk=order_id)
    order.refund(actor=actor)                      # model invariant
    refund = Refund.objects.create(order=order, amount=order.total)
    transaction.on_commit(lambda: notify_customer.delay(refund.pk))
    return refund
```

Rules:

- Services take explicit arguments (keyword-only for optional ones) and return a value or raise a domain error.
- A service owns exactly one transaction boundary; nested services must not silently open another.
- Side effects that must survive a rollback go through `transaction.on_commit()`.
- Services do not read `request`, return `HttpResponse`, or render templates. The caller adapts the result.
- One service per use case, not one service class per model.

## Selectors

```python
# apps/orders/selectors.py
def open_orders_for(customer):
    return (
        Order.objects.filter(customer=customer, status=Order.Status.OPEN)
        .select_related("customer")
        .prefetch_related("lines")
        .order_by("-created_at")
    )
```

Selectors keep query shape in one place, which makes optimization and query-count tests easy. A manager method is equally valid; choose one convention per project.

## When not to add a layer

- There is one caller and the logic is one ORM call.
- The "service" only forwards arguments.
- The layer would need to import the view to do its job.
- The team cannot test it faster than the view it wraps.

## Testing the layers

| Layer | Test style |
|---|---|
| Model invariant | `TestCase` with a few objects; assert the exception and the stored state |
| Selector | Query-count assertion and ordering/fields check |
| Service | `TestCase` with `transaction.atomic` behavior; fake external effects with `unittest.mock` or a boundary interface |
| API | Test client: status, payload, permissions |
| Admin | Minimal client test for the action wiring, not the whole UI |

A service that can only be tested through HTTP has not separated anything.

## Dependency direction

```
views / admin / commands / tasks
        ↓
     services  →  selectors
        ↓            ↓
      models  ←  database
```

Models must not import views, serializers or services. Services may import models and selectors. Views import services, not models directly for writes (reads may use selectors). External adapters sit behind an interface owned by the domain.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Refund logic in four places | No single owner | Extract a service, call it from API/admin/command |
| Service needs `request` | Layer leaked transport | Pass explicit actor/inputs; adapt in the view |
| Transaction opened in three layers | No ownership | One service owns `atomic`; inner code joins the outer transaction |
| Email sent before commit | Side effect inside the transaction | `on_commit` |
| Model imports a service | Direction reversed | Move orchestration up; keep invariants on the model |
| Selector returns everything | No filtering/ordering contract | Explicit parameters and tests |
