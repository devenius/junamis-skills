# PHP language failure modes

## When to load this reference

Load this when a failure is a language or type behaviour rather than a dependency or runtime one.

## Common failures

| Failure | Cause | Fix |
|---|---|---|
| Parse error on one environment only | Syntax newer than the deployed branch | Check `php -l` with that branch; gate or remove the syntax |
| `TypeError: Argument #1 ($x) must be of type int, string given` | Strict caller passed a string, or the value came from input | Convert and validate at the boundary |
| `TypeError` disappears in another file | `strict_types` is per calling file | Make strictness consistent; do not rely on coercion |
| `Deprecated: Implicitly marking parameter as nullable` | `T $x = null` on PHP 8.4+ | Use `?T $x = null` |
| `UnhandledMatchError` | Enum case added or unexpected value | Add the arm or a `default` that throws a domain exception |
| `ValueError` from `Enum::from()` | Unknown backing value from input | Use `tryFrom()` and handle `null` |
| `Cannot rewind a generator that was already run` | Generator consumed twice | Return a fresh generator or materialize once |
| Readonly value changed unexpectedly | A nested object was mutated | Deep-copy or make the nested value immutable |
| Closure sees an old value | Captured by value before the change | Use `use (&$x)` only when aliasing is intended, or pass the value in |
| Attribute has no effect | Nothing reads it | Add the consumer or remove it |
| Loose comparison bug | `==` across types | Use `===` and explicit casts |
| Float money drift | Binary floating point | Use integer minor units or `bcmath`/`gmp` |

## Debugging method

1. Reproduce with the smallest script: `php -r` or a focused test.
2. Print `get_debug_type($value)` and `var_dump($value)` rather than guessing the type.
3. Check the branch with `PHP_VERSION`.
4. Read the exact error class and message; `Error` and `Exception` are different hierarchies.
5. Run the static analyser on the file; many type bugs are visible without execution.

## Safety

- Do not disable `strict_types` or widen a type to silence an error without understanding the value flow.
- Do not catch `Throwable` and return a default; that hides corruption.
- Do not use `@` to suppress errors in new code.
- Do not paste untrusted serialized data into `unserialize()`.

## Reporting

State the branch, the exact error, the minimal reproduction, the rule involved, the fix, and the test that now covers it. If the branch is unknown, report that instead of guessing.
