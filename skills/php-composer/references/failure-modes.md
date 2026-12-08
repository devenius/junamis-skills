# Composer failure modes

## When to load this reference

Load this when a Composer command fails, when an install produces an unexpected tree, or when an autoload error persists.

## Triage table

| Error or symptom | Likely cause | Action |
|---|---|---|
| `composer.lock is not up to date` | Manifest changed after the last update | Decide whether to update the lock or revert the manifest; do not delete the lock blindly |
| `Your requirements could not be resolved` | Conflicting constraints or platform | Read the full chain; run `composer why-not vendor/name <version>`; adjust the narrowest constraint |
| `requires php >=X but your php version is Y` | Platform mismatch | Fix the interpreter or `config.platform.php`; do not skip the check silently |
| `ext-... is missing` | Extension not installed | Install the extension for that branch or drop the requirement with a reason |
| `Class "X" not found` | PSR-4 mismatch or stale autoloader | Check prefix, path and case; `composer dump-autoload`; clear framework caches |
| Works locally, fails in production | Authoritative classmap or different platform | Rebuild the optimized autoloader; run `check-platform-reqs --no-dev` |
| `Plugin ... was blocked` | `allow-plugins` not configured | Make an explicit allow/deny decision |
| Patch does not apply | Upstream code changed | Rebase or drop the patch; prefer an upstream fix |
| Memory exhausted | Large graph or low CLI limit | `COMPOSER_MEMORY_LIMIT=-1 composer update`; measure before raising application limits |
| `Could not authenticate` | Private repository credentials | Configure auth outside the repository; check network |
| Packages changed unexpectedly | Someone ran `update` | Restore the lock from version control; redeploy the artifact |
| Advisory reported | Known vulnerability | Check the range, upgrade or patch, or record an accepted exception with expiry |

## Resolution method

1. Run `composer diagnose` to rule out network, proxy and cache.
2. Run `composer validate --strict` to catch manifest mistakes.
3. Reproduce with `-vvv` and read the package chain, not only the last line.
4. Compare `composer show --platform` across environments.
5. Change one constraint at a time and inspect the lock diff.
6. Verify with a clean install and the test suite.

## Safety

- Do not commit `vendor/`, `auth.json` or repository credentials.
- Do not run `composer update` on a live host without a backup and a rollback plan.
- Do not run Composer scripts in an untrusted directory; use `--no-scripts`.
- Do not use `--ignore-platform-reqs` to make an error disappear; record why if you must.
- Do not accept a security advisory silently; record the decision.

## Reporting

State the exact command, the full error, the manifest and platform involved, the change made, and the verification that followed. If resolution needs network or credentials you do not have, report the blocker instead of guessing.
