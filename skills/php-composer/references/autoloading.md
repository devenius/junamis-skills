# Composer autoloading

## When to load this reference

Load this when a class cannot be found, when adding a namespace or directory, or when designing the package layout.

## How the autoloader works

Composer generates `vendor/autoload.php` and files under `vendor/composer/`. At runtime the registered autoloaders resolve a class name in this order:

1. an explicit `files` include (loaded eagerly);
2. the classmap (exact class-to-file map);
3. PSR-4 prefixes;
4. PSR-0 prefixes (legacy).

When `--classmap-authoritative` is used, only the classmap is consulted. When `--optimize` is used, PSR-4 rules are scanned into the classmap but the PSR-4 fallback remains.

## PSR-4 rules

```json
"autoload": { "psr-4": { "Acme\\Orders\\": "src/" } }
```

- The prefix must end with `\\`.
- The prefix is stripped from the class name; the remainder becomes a path with namespace separators replaced by `/`, plus `.php`.
- `Acme\Orders\Shipping\Label` maps to `src/Shipping/Label.php`.
- The file name must match the class name exactly, including case.
- One prefix can map to multiple directories (an array), searched in order.

PSR-4 is a convention, not enforcement: a mismatch fails only when the class is requested.

## PSR-0 and classmap (legacy)

- PSR-0 encodes the full class name including the vendor prefix in the path and is deprecated for new code.
- `classmap` maps a directory or file and scans it for classes; it is useful for non-PSR-4 legacy code but requires regeneration when files change.
- `files` includes a file on every request; use it for functions or constants, not classes.

## Common failures

| Symptom | Cause | Fix |
|---|---|---|
| Class not found, file exists | Prefix, path or filename case mismatch | Correct the path/case; run `composer dump-autoload` |
| Class not found after adding a file | Autoloader not regenerated | `composer dump-autoload` |
| Works locally, fails in production | Authoritative classmap built before the new class | Rebuild the optimized autoloader in the release |
| "Cannot declare class ... already defined" | Duplicate classmap entry or two files declaring the class | Remove the duplicate or fix the mapping |
| Changes to a class ignored | Opcache serving an old file | Invalidate opcache as well as the autoloader |

## Verification

```bash
composer dump-autoload --optimize
php -r 'require "vendor/autoload.php"; var_dump(class_exists("Acme\\Orders\\Shipping\\Label"));'
composer dump-autoload --classmap-authoritative
composer validate --strict
```

Test with the same flags the production build uses. An autoloader that works only in dev mode is not verified.

## Layout guidance

- `src/` for production classes, `tests/` for test classes, with separate prefixes under `autoload` and `autoload-dev`.
- Keep one class per file and match the filename to the class.
- Avoid mixing generated code into a hand-written PSR-4 tree; give generated code its own prefix and directory, or a classmap.
- Keep the vendor directory out of version control.
