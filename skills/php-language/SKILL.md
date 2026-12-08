---
name: php-language
description: "Use for PHP language semantics: designing or reviewing type declarations (union, intersection, DNF, nullable), readonly properties and classes, enums, closures and arrow functions, generators, attributes, match expressions, null handling, and syntax that depends on the PHP branch. Also use when a TypeError, unhandled match, enum conversion or generator-consumption bug must be explained rather than patched blindly."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: php
  category: languages
  kind: capability
---

# PHP language

## Purpose and activation

Use this skill to reason about PHP's language and type model so that a change is correct for the branch that will run it. PHP's type system has grown every release since 7.4, and most "type bugs" are really one of: a declaration that does not mean what the author thinks, a value crossing a boundary with a different type, or syntax that the deployed branch cannot parse.

The outcome is a change or review that states the PHP branch, explains the type or language rule involved, chooses the least powerful construct that expresses the invariant, and is verified by lint, static analysis and a focused test. Never assume the newest branch; discover it first.

Activate when:

- a type declaration, return type or property type is being designed or reviewed;
- `TypeError`, `UnhandledMatchError`, enum conversion or nullable-deprecation warnings appear;
- closures, arrow functions, first-class callables, generators or attributes are central;
- code must stay compatible across two PHP branches;
- a review must decide whether a construct is a language guarantee or a runtime convention.

## When not to use

- **Autoloading, `composer.json`, constraints or lock files:** use `php-composer`.
- **PHP-FPM, opcache, memory, sessions or uploads:** use `php-runtime`.
- **A broad, mixed PHP task:** start at `php`.
- **Framework-specific conventions (Laravel, Symfony):** use the matching `laravel*` or `symfony*` skill.
- **General API or module design:** use `software-engineering` or the relevant architecture skill.
- **Database types and constraints:** use `database*`; this skill owns the PHP-side representation.
- **Test strategy:** use `testing*`; this skill names the focused check, not the whole strategy.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Branch | `php -v`; `composer.json` `require.php`; CI image tag; each runtime that executes the code |
| Strictness | Which files declare `strict_types=1`; whether the framework or entry point sets it |
| Types | Property, parameter and return declarations; `mixed`, `array`, `iterable` and untyped parameters that hide shape |
| Enums | Backed or pure; `from`/`tryFrom` call sites; database and JSON representations |
| Static analysis | PHPStan/Psalm presence, level, baseline, and the exact command |
| Style | Coding standard, `declare` conventions, namespace layout |
| Tests | The focused test command and the existing coverage for the changed behaviour |
| Acceptance | A failing test that passes, a clean analyser run, or a reproducible script |

`strict_types` is per file and affects calls made from that file, not the callee for other callers. Treat it as a property of call sites, not of the project.

## Workflow

1. **Pin the branch.** Record the minimum PHP version the code must run on, not only the developer's version.
2. **State the invariant.** "`$orderId` is always a positive integer" or "`status` is one of the enum cases" is the thing to express; the annotation is a means.
3. **Choose the weakest construct that holds.** Prefer a precise scalar/class type, then a union, then an enum, then a readonly value object; reserve `mixed` for genuine boundaries.
4. **Check nullability explicitly.** Decide whether `null` is a valid value or a missing one. Use `?T`, `T|null`, `??` and `?->` deliberately; do not let a default of `null` silently widen a parameter.
5. **Handle every case.** Use `match` with all enum cases or a `default`, and prefer `tryFrom()` plus an explicit error over `from()` when input is untrusted.
6. **Respect the branch.** Gate syntax and features by `PHP_VERSION_ID` in the plan, not by assumption. See `references/version-gates.md`.
7. **Verify.** Lint, run the analyser at its configured level, and run the focused test.

### Decision points

| Situation | Prefer | Avoid |
|---|---|---|
| Closed set of values | Backed enum | String constants plus comments |
| Value with invariants | Readonly value object with a constructor check | Public mutable properties |
| Absence is meaningful | Explicit result type or nullable with a documented reason | Overloading `null` for "missing" and "empty" |
| Either of two shapes | Discriminated union via enum plus match | `array` with optional keys |
| Untrusted scalar | Validate, then cast, then construct | `filter_var` alone as authorization |
| Cross-branch support required | Feature available on the minimum branch | Newest syntax in shared files |
| Two branches in CI | Run the suite on both | Testing only the newest |

## Correctness, security and performance

- **Declarations are checked at call boundaries, not everywhere.** Internal values can still violate the declared type through casts, arrays or reflection. Validate at the boundary.
- **Coercive mode converts; strict mode throws.** In coercive mode an `int` parameter accepts `"42"`, and a float-to-int conversion can lose information. In strict mode the caller's file decides. Do not mix expectations across files.
- **Nullable is not optional.** A parameter with a default is optional; a parameter of type `?T` may be passed `null`. They are independent.
- **Union and intersection have different meaning.** `A|B` means either; `A&B` means both. DNF types `(A&B)|C` group them and require a branch that supports it.
- **Readonly is shallow.** A readonly property cannot be reassigned, but an object it holds can still mutate. Use readonly value objects and immutable collections when deep immutability matters.
- **Enums are objects.** Cases are singletons; backed enums add `value`. `from()` throws `ValueError` on an unknown value; `tryFrom()` returns `null`. Serialize the backing value explicitly, not the object's default representation.
- **`match` is strict and exhaustive-ish.** It uses `===`, has no fallthrough, and throws `UnhandledMatchError` when nothing matches. An enum `match` without a `default` will break when a case is added.
- **Closures capture explicitly.** A lambda captures by value at definition time; `use (&$x)` captures by reference. Arrow functions capture by value automatically. Beware of capturing loop variables.
- **Generators are single-pass and lazy.** They cannot be rewound, and exceptions thrown inside surface at the consumer's `next`/`current`. Use `yield from` for delegation and close them deliberately.
- **Attributes are metadata, not enforcement.** An attribute does nothing unless reflection or framework code reads it. `#[\Override]` is checked by the engine at compile time; most others are not.
- **`==` is coercive.** Prefer `===`. In particular `0 == "a"` is false on PHP 8 (changed from PHP 7), but other loose comparisons remain surprising; use hash-equals for secrets.
- **Escape and parameterize at boundaries.** Types do not make output safe: escape HTML at render time and use prepared statements for SQL.

Version-dependent advice: property hooks and asymmetric visibility (8.4), pipe and `clone with` (8.5), partial function application (8.6), readonly classes (8.2), enums and readonly properties (8.1), union types, attributes and `match` (8.0). Confirm the branch before using any of them.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Parse error only on the server | `php -l` with the deployed branch | Remove or gate newer syntax; align the branch or the code |
| `TypeError` on a value that looked valid | Read the calling file's `strict_types` and the declared type | Convert at the boundary or widen the declaration deliberately |
| Implicit nullable deprecation (8.4+) | Deprecation notice for `T $x = null` | Write `?T $x = null` explicitly |
| `UnhandledMatchError` | New enum case or unexpected input | Add the case or a `default` that throws a domain exception |
| `ValueError` from `Enum::from()` | Untrusted backing value | Use `tryFrom()` and handle `null` |
| Generator already consumed | `Cannot rewind a generator that was already run` | Materialize with `iterator_to_array()` if reuse is required, or return a fresh generator |
| Readonly property modified? | Actually an object mutated through the readonly property | Make the contained value immutable or clone it |
| Attribute silently ignored | No consumer reads it | Add the reflection/framework consumer or remove the misleading attribute |
| Loose comparison bug | `==` with mixed types | Use `===` and explicit casts |

When the branch cannot be determined or the required extension is missing, stop and report the blocker; do not guess the version.

## Verification and completion criteria

```bash
php -v
php -l path/to/changed.php
# branch-accurate checks, for example:
# vendor/bin/phpstan analyse --level=<configured>
# vendor/bin/psalm
# vendor/bin/phpunit --filter <Test>
# php -r 'var_dump(...);'   # a minimal reproduction
```

Complete when:

- the target PHP branch is recorded and every construct used is valid on it;
- the invariant is expressed by a declaration or a documented boundary check;
- the analyser passes at the project's configured level, or the remaining diagnostics are reported;
- a focused test or reproduction covers the changed behaviour;
- nullability, enum conversion and match exhaustiveness are handled explicitly;
- remaining risk and the next check are listed, and no unrun check is claimed as passed.

## Related first-party skills

- `php` — family entry when the task is broad or spans language, Composer and runtime.
- `php-composer` — when the type question is really an autoloading or dependency-version question.
- `php-runtime` — when the behaviour differs by SAPI, opcache or memory limit.
- `laravel*` / `symfony*` — framework conventions layered on the language.
- `database*` — persistence types, constraints and transactions behind the PHP model.
- `testing*` — test strategy beyond the focused check.
- `software-engineering` / `software-engineering-code-review` — general design and review discipline.

## External recommendations

None. No verified PHP-family entry exists in `catalog/external-skills.yaml`; official PHP documentation is the authority.

## Sources

- PHP Manual: Type declarations, Union types, Intersection types, Enumerations, Readonly properties, Attributes, Match expression, Generators, Closures. Accessed 2026-12-08. https://www.php.net/manual/en/language.types.declarations.php
- PHP 8.0–8.6 migration guides. Accessed 2026-12-08. https://www.php.net/manual/en/migration86.php
- PHP 8.5 Release Announcement. Accessed 2026-12-08. https://www.php.net/releases/8.5/en.php
- PHP 8.6 Release Announcement. Accessed 2026-12-08. https://www.php.net/releases/8.6/en.php
- PHP: Supported Versions. Accessed 2026-12-08. https://www.php.net/supported-versions.php

## Reference map

| File | Load when |
|---|---|
| [Language model](references/language-model.md) | Reasoning about values, identity, copy-on-write, closures and generator lifetimes |
| [Type system](references/types.md) | Designing or debugging declarations, nullability, enums, readonly and DNF types |
| [Version gates](references/version-gates.md) | Deciding whether a feature is available on the target branch, or planning an upgrade |
| [Failure modes](references/failure-modes.md) | Diagnosing a type, match, enum or generator failure |
| [Sources](references/sources.md) | Checking which manual page or release note supports a claim |
