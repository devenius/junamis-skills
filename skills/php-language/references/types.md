# PHP type system

## When to load this reference

Load this when designing declarations, debugging `TypeError`, choosing between a union and an enum, or deciding how to represent absence and immutability.

## Declarations

```php
declare(strict_types=1);

final class Money
{
    public function __construct(
        public readonly int $amountMinor,
        public readonly string $currency,
    ) {}

    public function add(self $other): self
    {
        if ($other->currency !== $this->currency) {
            throw new \DomainException('Currency mismatch');
        }
        return new self($this->amountMinor + $other->amountMinor, $this->currency);
    }
}
```

- Parameter, return, property and constant types are checked. Class constants can be typed from PHP 8.3.
- `static` means "the called class", `self` means "the class where the method is declared", `parent` means the parent.
- `never` means the function never returns normally (it throws or exits).
- `void` means no return value; a function may still `return;`.
- `iterable` is `array|Traversable`; `callable`, `object` and `mixed` are broad and should be narrowed by docs or runtime checks.

## Nullability

- `?T` is exactly `T|null`.
- A default of `null` on a non-nullable parameter used to widen it implicitly; that is deprecated since PHP 8.4. Write `?T $x = null`.
- `??` coalesces null, `?->` short-circuits null, `??=` assigns when null.
- Distinguish "absent" from "present but null": use a sentinel, a result object, or an explicit `hasX()` instead of overloading `null`.

## Unions, intersections and DNF

```php
function id(int|string $value): string { /* ... */ }
function run(Countable&Traversable $items): void { /* ... */ }
function handle((A&B)|C $input): void { /* ... */ } // DNF, PHP 8.2+
```

- Unions mean "one of".
- Intersections mean "all of".
- DNF combines them with parentheses.
- `true`, `false` and `null` became standalone types in 8.2.

## Enums

```php
enum Status: string
{
    case Draft = 'draft';
    case Published = 'published';

    public function isPublic(): bool
    {
        return $this === self::Published;
    }
}
```

- Pure enums have no backing value; backed enums add `value`.
- `Status::from('x')` throws `ValueError`; `tryFrom()` returns `null`.
- Cases are singletons and can implement interfaces; they cannot have dynamic properties.
- Store the backing value in the database and JSON, not the object.
- Adding a case is a change that affects every non-exhaustive `match`.

## Readonly and immutability

- `readonly` properties can be assigned once and cannot be modified afterwards; they are reinitializable during cloning (8.3+ amendments).
- `readonly class` (8.2) makes every declared property readonly.
- Readonly is shallow: a readonly array property cannot be reassigned, but arrays are values; an object inside remains mutable.
- PHP 8.4 adds property hooks and asymmetric visibility (`public private(set)`), which express controlled mutation without setters.
- PHP 8.6 allows readonly property defaults.

## `match`

```php
$label = match ($status) {
    Status::Draft => 'Draft',
    Status::Published => 'Published',
    default => throw new \DomainException('Unknown status'),
};
```

- Strict comparison (`===`).
- No fallthrough.
- Throws `UnhandledMatchError` if no arm matches and there is no `default`.

## Variance and inheritance

- Parameter types are contravariant, return types covariant.
- Adding a parameter type to an interface implementation narrows and breaks it.
- `#[\Override]` (8.3) makes an intended override a compile-time error if the parent method is renamed or removed.

## Practical guidance

- Prefer a domain type over a comment.
- Use enums over string constants for closed sets.
- Use a small readonly value object over an array shape when the value crosses layers.
- Keep `array` at the boundary and validate its shape immediately.
- Run a static analyser; PHP's runtime checks only what executes.
