# PHP language model

## When to load this reference

Load this when a bug depends on how PHP represents or copies values, or when closures, generators or object identity are involved.

## Values and variables

- PHP has scalar types (`bool`, `int`, `float`, `string`), compound types (`array`, `object`, `iterable`), special types (`null`, `resource`, `mixed`, `void`, `never`), and class types.
- Arrays are ordered maps: keys are integers or strings, and order is insertion order. An "integer-like" string key is normalized to an integer.
- Assignment copies arrays and scalars (copy-on-write), but objects are handles: two variables can point to the same instance.
- `clone` makes a shallow copy; nested objects are still shared unless `__clone()` deep-copies them.
- Constants and enum cases are shared singletons.

## Objects and identity

```php
$a = new stdClass();
$b = $a;          // same object
$c = clone $a;    // different object
var_dump($a === $b); // true
var_dump($a === $c); // false
```

Use identity (`===`) for object sameness and `==` only when value equality is intended and understood.

## Functions, closures and callables

- A closure captures variables by value unless `use (&$x)` is used.
- Arrow functions (`fn () => ...`) capture by value automatically and cannot contain statements.
- First-class callable syntax `strlen(...)` creates a `Closure` from a callable.
- `Closure::bind()` and `bindTo()` change the bound scope; treat them as advanced tools with a security cost.
- Named arguments match by name, so renaming a parameter is a breaking change for callers.

## Generators

```php
function lines(string $file): Generator {
    $handle = fopen($file, 'rb');
    try {
        while (($line = fgets($handle)) !== false) {
            yield $line;
        }
    } finally {
        fclose($handle);
    }
}
```

- A generator is a `Generator` object implementing `Iterator`.
- It is lazy and single-pass; it cannot be rewound after it starts.
- `yield from` delegates to another iterable.
- `finally` runs when the generator is closed or destroyed, so cleanup belongs there.
- Exceptions thrown inside surface at the consumer.

## Exceptions and errors

- `Throwable` is the root; `Error` covers engine errors such as `TypeError`, `ValueError` and `UnhandledMatchError`; `Exception` covers user and library exceptions.
- Never catch `Throwable` to silently swallow; catch the narrowest type and rethrow or convert with context.
- `finally` always runs; returning from `finally` is deprecated in PHP 8.6 because it discards exceptions.

## References

References (`&`) create aliases, not pointers. They are useful for by-reference parameters and array mutation but are a common source of surprising behaviour in loops and function returns. Prefer returning new values.

## Attributes

Attributes are classes annotated with `#[Attribute]`, read through reflection. They are not executed automatically. `#[\Override]`, `#[\Deprecated]`, `#[\SensitiveParameter]` and `#[\NoDiscard]` are engine-provided and have specific behaviour; user attributes need a consumer.

## Version caution

Semantics change between branches: `match` (8.0), enums and readonly properties (8.1), readonly classes and DNF types (8.2), typed constants and dynamic class constant fetch (8.3), property hooks and asymmetric visibility (8.4), pipe and `clone with` (8.5), partial function application and stream error modes (8.6). Verify on the target branch.
