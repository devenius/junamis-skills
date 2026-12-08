# Boundaries and services

Load this when choosing where a rule lives or untangling a controller/model workflow.

## Separate four kinds of logic

| Kind | Question it answers | Home |
|---|---|---|
| Domain invariant | What must always be true of this entity? | Model validation, database constraint, value object |
| Use-case orchestration | What happens when a user does this? | Service or form object, one per use case |
| Presentation | How is this shown to this client? | View, partial, serializer, presenter |
| Infrastructure | How do we talk to the outside world? | Adapter behind an interface |

A workflow often has all four. The mistake is letting one class own all four.

## Signs a model is too fat

- More than a handful of callbacks, especially ones with external effects.
- Methods that take `params`, `session` or `current_user`.
- Scopes that are really report queries with joins across unrelated domains.
- A `save` that sends mail, charges a card and enqueues three jobs.
- Validations that depend on records from another domain.

Fix in order: move effects after commit or into jobs; extract a query object for reads; extract a form object for request-shaped validation; extract a service only for a real multi-model use case; leave invariants on the model.

## Signs a service is justified

- It coordinates two or more aggregates or an external adapter.
- It owns a transaction boundary or a retry/idempotency decision.
- It has a name from the business vocabulary ("PlaceOrder", "SuspendAccount").
- It can be tested with plain arguments and a fake adapter.
- Its failure modes are explicit (returns a result or raises a typed error).

If none apply, a model method or a form object is simpler.

## Service shape

```ruby
# app/services/orders/place.rb (illustrative)
module Orders
  class Place
    Result = Data.define(:order, :errors)

    def initialize(customer:, items:, payment_gateway: Payments::Gateway.new)
      @customer = customer
      @items = items
      @gateway = payment_gateway
    end

    def call
      order = nil
      ActiveRecord::Base.transaction do
        order = @customer.orders.create!(items: @items)
        @gateway.charge!(order)
      end
      Result.new(order: order, errors: [])
    rescue ActiveRecord::RecordInvalid => e
      Result.new(order: e.record, errors: e.record.errors.full_messages)
    end
  end
end
```

The shape matters more than the name: explicit inputs, an injected adapter, one transaction, a typed outcome, and no reference to the request. If the gateway call must not be inside the transaction, use an outbox or `after_commit` job instead.

## Form objects

Use a form object when request input spans several models or needs coercion before validation:

```ruby
class RegistrationForm
  include ActiveModel::Model
  attr_accessor :email, :company_name, :plan

  validates :email, presence: true
  validate :company_available

  def save
    return false unless valid?

    ActiveRecord::Base.transaction do
      user = User.create!(email: email)
      Company.create!(name: company_name, owner: user, plan: plan)
    end
    true
  end
end
```

Keep it a boundary object: it may know the request shape, it should not become the permanent home of domain rules.

## Query objects

```ruby
class OverdueInvoices
  def call(account)
    account.invoices
           .where(status: "open")
           .where("due_on < ?", Date.current)
           .includes(:customer)
           .order(:due_on)
  end
end
```

Return a relation when callers may further compose; return loaded records only when you deliberately control the eager loads. Document which.

## Dependency direction checklist

- Does the domain require `Rails.application`, `request`, `params` or a controller? If yes, move that dependency to the edge.
- Does a service construct its own HTTP client or mailer? Inject it so a test can substitute it.
- Does a model call another domain's model directly? Route through that domain's public entry point.
- Does a view write data? Move the write to the controller/service.
- Does an initializer autoload an application class? Use `to_prepare` or a lazy reference.

## Test strategy per boundary

| Boundary | Test | Speed |
|---|---|---|
| Value object | Plain unit test | Fast |
| Model invariant | Model test plus a database constraint test | Medium |
| Query object | Assert SQL shape and count, or a small fixture set | Medium |
| Service | Unit test with fake adapters; one integration test | Fast/medium |
| Controller | Request test for status, permissions and rendering | Slower |
| Engine | Engine's own dummy app tests | Slower |

Prefer many fast tests at the inner boundaries and a few request tests that prove the wiring.
