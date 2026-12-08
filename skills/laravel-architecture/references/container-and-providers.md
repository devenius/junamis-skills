# Container and providers

## When to load this reference

Load when a dependency resolves to the wrong class, when choosing a binding lifetime, or when provider ordering and deferral matter.

## How resolution works

Laravel's container resolves a class by reflection: it sees the constructor type-hints and recursively resolves each. If a type-hint is an interface with no binding, resolution fails. If the class is concrete, it is built automatically without any binding. That is why "it worked in tests" can mean "the concrete class was resolvable", not "the interface was bound".

## Binding types

```php
// Interface to implementation
$this->app->bind(OrderRepository::class, EloquentOrderRepository::class);

// One instance per process
$this->app->singleton(HttpClient::class, fn () => new HttpClient(config('services.api')));

// One instance per request/job lifecycle
$this->app->scoped(RequestContext::class);

// Existing instance (tests, already-built services)
$this->app->instance(Clock::class, $fakeClock);
```

Modern Laravel also supports class attributes: `#[Bind(...)]`, `#[Singleton]`, `#[Scoped]`. They move the binding next to the type but hide it from a provider search; document where it is declared.

## Lifetimes and leaks

| Lifetime | Survives | Danger |
|---|---|---|
| Transient (`bind`) | Nothing | Usually safe |
| Singleton | The whole process | Storing request/user state leaks between requests or jobs |
| Scoped | One request or job | Wrong if the code assumes the whole process |
| Instance | As long as the container | Shared mutable fake across tests |

Under Octane or a queue worker the process is long-lived. A singleton that captures the current request will be wrong for the next one. Test by resolving in two simulated lifecycles.

## Contextual binding

```php
$this->app->when(ReportController::class)
    ->needs(Storage::class)
    ->give(fn () => Storage::disk('reports'));
```

Use it when two consumers need different implementations of the same interface. It is precise but invisible; keep it in one provider and comment the reason.

## Providers

- `register()`: bindings only. Runs for every provider before any `boot`.
- `boot()`: everything that needs other services, e.g. macros, view composers, `Route::model`, event listeners.
- `bootstrap/providers.php` (Laravel 11+) or `config/app.php` (Laravel 10-) controls order and inclusion.
- Deferred providers (`DeferrableProvider` + `provides()`) load lazily; good for big packages, confusing when a binding "isn't there" until something resolves it.

## Diagnosing a wrong resolution

```bash
rg -n "\->(bind|singleton|scoped|instance)\(" app/Providers
php artisan about
php artisan tinker   # then: app(YourInterface::class)::class
php artisan config:clear && php artisan route:clear
```

If the interface resolves to the concrete class, either no binding is registered, the provider is not loaded, or cached config was built before the binding existed. Check all three before editing code.

## Rules

- Inject interfaces in constructors; name concretes only in providers.
- Never call `app()` inside domain code to fetch a dependency you could inject.
- A binding should have one obvious lifetime; document why a singleton is safe.
- Changing a binding can change behaviour everywhere it is resolved; treat it as a production-affecting change with a rollback.
