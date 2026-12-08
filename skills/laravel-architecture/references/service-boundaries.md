# Service boundaries and testability

## When to load this reference

Load when deciding where business logic belongs: controller, form request, action, service, repository, model, event or job. Load it before extracting or collapsing a layer.

## The default

Laravel is happiest when a controller is thin and Eloquent does the data work. Add layers only when they remove a real coupling or make a behaviour testable. A repository that forwards to Eloquent, or a service that wraps one method, is ceremony.

## Decision table

| Need | Put it in | Because |
|---|---|---|
| Parse HTTP, authorize, call one collaborator, return a response | Controller | It is transport adaptation |
| Validate input, decide boundary authorization | Form request | It runs before the handler and returns `validated()` |
| One named use case with a transaction | Action class | Testable in isolation, obvious owner of the transaction |
| Several related operations over one domain | Service | Shared collaborators without a god object |
| Swappable storage or a reused complex query | Repository interface | It is a real seam, bound in a provider |
| Relationship, cast, small domain rule | Eloquent model | It is close to the data |
| Cross-cutting side effect, possibly queued | Event + listener | Decouples the trigger from the reaction |
| Work that can leave the request | Job | Its own lifecycle and retry policy |

## Actions and services

```php
final class PlaceOrder
{
    public function __construct(private readonly OrderRepository $orders) {}

    public function handle(PlaceOrderData $data): Order
    {
        return DB::transaction(function () use ($data) {
            $order = $this->orders->create($data->toAttributes());
            // invariants, side effects that must be in the transaction
            return $order;
        });
    }
}
```

Guidelines:

- One public method for an action; a clear name (`PlaceOrder`, not `OrderManager`).
- Constructor-inject collaborators; no `app()` inside.
- The transaction lives in exactly one place and covers every write that must be atomic.
- Return a domain result, not an HTTP response; the controller maps it to a resource or status.

## DTOs

Use a DTO when data crosses a boundary with structure: validated input to an action, an action result to a resource, or a job payload. A simple `readonly` class with typed properties is enough; do not build a framework. Avoid passing `Request` into services, and avoid arrays whose keys are remembered rather than typed.

## Repository versus Eloquent

Ask three questions:

1. Will another implementation ever be bound (tests, second store)?
2. Is the same non-trivial query needed by several callers?
3. Does the boundary enforce a rule (tenant scoping, soft-delete policy) that belongs in one place?

Any "yes" can justify a repository. All "no" means you are adding indirection. If you add one, define a small interface in domain terms, not a mirror of every Eloquent method.

## Events and listeners

Events decouple a trigger from reactions. They are a poor fit for something the caller must know the result of. Queue listeners when the reaction can be slow; then the reaction must be idempotent (see `laravel-background`). Register listeners in `EventServiceProvider`/`bootstrap/app.php` according to the installed version.

## Directory conventions

There are two workable styles:

- **Layer-first** (`app/Http`, `app/Services`, `app/Models`, `app/Actions`): default, familiar, fine for small and medium apps.
- **Domain/module-first** (`app/Orders/{Actions,Models,Http}`): better when bounded areas are large and teams own them.

Pick one and be consistent. Mixing both in one app makes imports and tests unpredictable. The catalog and docs do not mandate a layout; the team's convention does.

## Testability check

A boundary is good if you can test it without HTTP and without the database when it has no database logic, and through HTTP when it does. If a class needs `$this->app` to test, it is too coupled to the container. If a controller needs ten mocks, the logic belongs elsewhere.
