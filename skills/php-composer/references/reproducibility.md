# Reproducible Composer installs

## When to load this reference

Load this when local, CI and production disagree about installed packages, or when preparing a release.

## Principles

1. **Commit the lock for applications.** `composer.lock` records exact versions and hashes; `composer install` consumes it.
2. **Install, do not update, in automation.** `composer update` resolves anew and rewrites the lock.
3. **Resolve against the lowest supported platform.** `config.platform.php` (and extension entries) makes resolution independent of the developer machine.
4. **Make the environment explicit.** CI image, PHP branch, extensions and Composer version are inputs, not accidents.
5. **Verify what was installed.** Compare the package set and run `composer check-platform-reqs`.

## Recommended configuration

```json
{
  "config": {
    "platform": { "php": "8.2.0" },
    "sort-packages": true,
    "allow-plugins": { "vendor/plugin": true }
  }
}
```

- Set `platform.php` to the minimum branch the project supports, not the newest.
- Add extension entries only when resolution depends on them; the real check is `check-platform-reqs` in the target environment.
- Keep `sort-packages` so lock diffs are stable.

## CI install

```bash
composer install --no-interaction --prefer-dist --no-progress
# production artifact:
composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader --classmap-authoritative
composer check-platform-reqs --no-dev
```

- Cache by the hash of `composer.lock`, not of `composer.json`.
- Use `--no-scripts` when the tree is not trusted; run required build steps explicitly afterwards.
- Set `COMPOSER_ALLOW_SUPERUSER=1` only when the runtime is intentionally root, and prefer not to be root.
- Use `COMPOSER_MEMORY_LIMIT=-1` only for the Composer process if resolution is genuinely memory-bound.

## Release checklist

- [ ] `composer validate --strict` passes.
- [ ] `composer.lock` is committed and matches the manifest.
- [ ] `composer audit` has no unaccepted advisory.
- [ ] A clean `vendor/` install from the lock succeeds.
- [ ] `check-platform-reqs --no-dev` passes in the production image.
- [ ] The optimized autoloader is built in the same step as the release.
- [ ] Opcache is invalidated on deploy.
- [ ] The previous artifact is retained for rollback.

## Private repositories

Authenticate with environment variables or an `auth.json` outside the repository. Never commit credentials or embed them in `repositories` URLs. Composer 2.11.3 fixed credential leakage in download error messages, but the rule still applies.

## Proving reproducibility

In a scratch directory:

```bash
cp composer.json composer.lock .
composer install --no-interaction
composer show --locked > after.txt
# compare with the expected locked set
diff <(composer show --locked) after.txt
```

If the sets differ, something updated the lock or the platform differs. Investigate before shipping.
