# PHP version gates

## When to load this reference

Load this when deciding whether a language feature is available on the target branch, when maintaining code that must run on two branches, or when planning an upgrade.

## How to check

```bash
php -r 'echo PHP_VERSION, " (", PHP_VERSION_ID, ")", PHP_EOL;'
composer show --platform | grep -i '^php '
```

In code, prefer avoiding version checks for syntax (it does not parse on older branches). Keep the minimum supported branch in `composer.json` and CI.

## Feature table

| Feature | Minimum branch |
|---|---|
| Typed properties, arrow functions, array spread | 7.4 |
| Union types, `match`, attributes, named arguments, constructor promotion, nullsafe `?->`, `mixed`, `static` return, `throw` expression | 8.0 |
| Enums, readonly properties, intersection types, `never`, first-class callable syntax, fibers, `new` in initializers | 8.1 |
| Readonly classes, DNF types, standalone `true`/`false`/`null`, `#[\SensitiveParameter]` | 8.2 |
| Typed class constants, `#[\Override]`, `json_validate()`, dynamic class constant fetch, readonly clone amendments | 8.3 |
| Property hooks, asymmetric visibility, `new Foo()->bar()`, `#[\Deprecated]`, lazy objects; implicit nullable parameters deprecated | 8.4 |
| Pipe operator `|>`, `clone()` with property updates, `#[\NoDiscard]`, URI extension, closures/first-class callables in constant expressions, `array_first()`/`array_last()` | 8.5 |
| Partial function application, readonly property defaults, `Time\Duration`, `Io\Poll`, `clamp()`, `SortDirection`, parameter doc comments, stream error modes | 8.6 |

The table is a planning aid. Confirm a specific feature in the migration guide for the branch, because minor behaviour changes and deprecations are not captured here.

## Supporting two branches

- Set `composer.json` `require.php` to the real minimum, and run CI on both the minimum and the newest branch.
- Gate only *behaviour*, not syntax: if a file uses 8.4 syntax, it cannot be parsed on 8.3. Keep branch-specific files behind autoload or build steps.
- Use `PHP_VERSION_ID` comparisons for runtime behaviour (for example a polyfill vs a native function).
- Run the static analyser with the minimum branch configured (`phpVersion` in PHPStan, `phpVersion` in Psalm) so it flags too-new syntax.
- Read every deprecation in the target branch's migration guide; many become errors in the next major.

## Upgrade checklist

1. Read the migration guide for each branch crossed, not only the final one.
2. Inventory extensions removed or moved to PECL.
3. Update `composer.json` platform constraints, then the lock file deliberately.
4. Run the full test suite and the analyser on the new branch.
5. Check runtime defaults that changed (for example JIT defaults in 8.4, session defaults in 8.6).
6. Stage the upgrade, then deploy with a rollback path.
