# Failure modes: persistence, policy and secrets

Diagnostics for `symfony-data-security`. Confirm versions before applying a version-specific fix.

## Unauthorized object access (IDOR)

**Symptom:** A second user or tenant can read or edit a record by changing the id in the URL.

**Detection:** Manual request as user B with user A's id; assert the response and the row.

**Recovery:** Add a voter or a tenant-scoped repository query; enforce with `#[IsGranted]` or `denyAccessUnlessGranted`. Test allowed, other-user, wrong-tenant and anonymous, asserting the row is unchanged on denial.

## Route outside the firewall

**Symptom:** A protected page is reachable without login.

**Detection:** Security profiler shows "Authenticated: no" and the firewall name; `debug:router` shows the route.

**Recovery:** Fix firewall pattern order or add an `access_control` rule. Add a denied-path test. Do not "fix" it by granting everyone a role.

## Voter not called

**Symptom:** `isGranted()` returns false or true unexpectedly; the voter's logic never runs.

**Detection:** `php bin/console debug:container --tag=security.voter`; add a breakpoint/log in `supports()`.

**Recovery:** Fix `supports()` (attribute spelling, subject type), ensure autoconfiguration registered it, or check that the decision strategy is not short-circuiting.

## Migration loses data

**Symptom:** A type change or rename produced `DROP` + `ADD`.

**Detection:** Read the generated SQL; run on a disposable copy.

**Recovery:** Hand-write a reversible migration (rename, backfill, then alter), back up, and dry-run. Never `--force` on production.

## Locks held during side effects

**Symptom:** Requests hang under load; lock waits; mail sent inside a transaction.

**Detection:** Slow-query/lock logs; read the code around `flush()`.

**Recovery:** Shorten the transaction; move mail, HTTP and file writes after commit; use an outbox for messages.

## N+1 queries

**Symptom:** Query count grows with the number of rows.

**Detection:** Profiler query count; `doctrine:query:sql` on the generated SQL.

**Recovery:** Fetch-join the needed relation, set eager loading where always needed, or batch.

## Password / hasher mismatch

**Symptom:** Logins fail after a hasher change; `isPasswordValid` never true.

**Detection:** `security:hash-password`, check the user class implements the right interface.

**Recovery:** Keep the old hasher for existing hashes, migrate on successful login, and test old and new users.

## Secret committed

**Symptom:** A token or `APP_SECRET` in git history or logs.

**Detection:** `git log -p -- path`, secret scanner.

**Recovery:** Rotate immediately, purge history, move to the vault or environment, and confirm the old value is invalid.

## CSRF disabled to unblock

**Symptom:** Forms submit without a token; a test was changed to bypass it.

**Detection:** Missing `_token`/`_csrf_token`, `enable_csrf: false`.

**Recovery:** Restore tokens and session handling; fix the template; add a test that a forged request is rejected.

## Reporting blocked work

If the database, migration tool or PHP binary is unavailable, report exactly what was not run. Never claim a migration, voter test or security scan passed when it did not execute.
