# Testing architecture changes

## When to load this reference

Load when writing or fixing tests for a route, a container binding, middleware or a service boundary.

## Layers of test

| Layer | Tests | Speed | When |
|---|---|---|---|
| Unit | An action, DTO or value object in isolation | Fastest | Pure logic, no framework seams |
| Feature/HTTP | A route through the real middleware stack | Fast | The default for request behaviour |
| Container | `app(Interface::class)` resolves the right class | Fast | Binding and provider changes |
| Integration | Real database, queue or external fake | Slower | Transaction and job behaviour |

Prefer a feature test for anything that touches routing, middleware, validation or authorization. It exercises the wiring that a unit test skips.

## HTTP tests

```php
public function test_store_order_validates_and_creates(): void
{
    $user = User::factory()->create();
    $this->actingAs($user)
        ->postJson('/api/v1/orders', ['quantity' => 2])
        ->assertCreated()
        ->assertJsonStructure(['data' => ['id', 'quantity']]);

    $this->assertDatabaseHas('orders', ['user_id' => $user->id, 'quantity' => 2]);
}
```

Cover four paths for a write: success, validation failure (422), unauthorized/forbidden (401/403), and missing model (404).

## Database isolation

Use `RefreshDatabase` (or `DatabaseTransactions`) consistently. Know which one the suite uses: `RefreshDatabase` migrates once and wraps each test; `DatabaseTransactions` does not migrate. Mixing them across a suite causes flaky data.

## Container tests

```php
public function test_order_repository_is_bound(): void
{
    $this->assertInstanceOf(
        EloquentOrderRepository::class,
        $this->app->make(OrderRepository::class),
    );
}
```

This catches the "concrete class resolved because the interface was never bound" bug that only shows up in production.

## Middleware and lifecycle

- Do not use `withoutMiddleware` to make a test pass; it hides the security check you are trying to verify.
- To prove a binding does not leak, resolve in two simulated lifecycles or use `scoped` semantics.
- Use `$this->actingAs($user)` for authentication; test authorization separately with a user who should be denied.

## Fakes versus mocks

- `Queue::fake()`, `Event::fake()`, `Mail::fake()`, `Bus::fake()` assert that something was dispatched without running it.
- `Http::fake()` stubs outbound HTTP; prefer it over mocking a client you also need to trust.
- A mock of your own service is a sign the boundary is too coupled; bind a fake implementation through the container instead.

## Running

```bash
php artisan test
php artisan test --filter=StoreOrderTest
php artisan test --parallel
./vendor/bin/pest --coverage   # if Pest and coverage are configured
```

Report exactly what ran. "Tests pass" without the command and filter is not evidence.
