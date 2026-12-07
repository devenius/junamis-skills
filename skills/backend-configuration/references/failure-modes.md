# Configuration failure modes and diagnostics

## When to load this reference

Load when a service starts with bad configuration, a credential leaks, environments drift, a reload applies partially, or startup diagnostics expose more than they should.

## Triage overview

| Symptom | Likely cause | First check |
|---|---|---|
| Starts, then fails on first request | Empty or unreachable dependency URL | Effective settings and schema required fields |
| Works locally, fails in container | `.env` absent or precedence different | Which source supplied each key in the artifact |
| Works in staging, fails in production | Drift or a permissive development default | Schema-to-environment diff and `APP_ENV` |
| Debug or permissive CORS in production | Environment unset; defaults not fail-closed | Production-profile startup test |
| Secret appears in a repository or image | `.env`, build arg, CI echo or bundle | Git history, image history, bundle scan |
| Change does not take effect | Restart-only key or a cached snapshot | Reload classification and process start time |
| Half the requests use old settings | Partial reload or multiple replicas | Snapshot version and per-instance logs |

## 1. Silent defaults mask missing configuration

**Symptom:** the process starts, then uses a blank URL, a default localhost or a zero timeout. Failures appear as connection errors or wrong data, not as a configuration error.

**Cause:** a required key has a fallback; empty string is treated as present; the schema is applied after the pool is created.

**Detection:** remove each required key in a test environment and observe startup. Search the schema for defaults on dependency URLs, credentials and security flags.

**Recovery:** remove the fallback, make the key required, normalize empty to absent, and validate before opening listeners or pools. Test with the key removed.

**Prevention:** grant defaults only to values whose wrong value is harmless. Treat dependency endpoints, credentials and security boundaries as required.

## 2. Secrets committed, baked or logged

**Symptom:** a credential appears in Git history, a Docker layer, a CI log, a frontend bundle or a crash dump.

**Cause:** `.env.production` committed; secret passed as `ARG`/`ENV`; `docker history` retains it; CI echoes the environment; a public prefix inlines it into client JavaScript.

**Detection:**

```bash
git log -p -- .env .env.* 2>/dev/null
docker history --no-trunc <image>
rg -n "API_KEY|SECRET|PASSWORD|TOKEN" dist build public 2>/dev/null
```

**Recovery:**

1. Rotate the exposed credential first. Deleting the file does not revoke it.
2. Remove the value from the artifact and rebuild without the build argument.
3. Purge the layer or rebuild from a clean base; a deleted file can remain in an earlier layer.
4. Audit access logs for use of the credential.
5. Add scanning and a pre-commit or CI check to prevent recurrence.

**Prevention:** use a secret mount for build needs, runtime injection for application secrets, `.dockerignore` for `.env*`, and a public-prefix review for bundles. Restrict the workload identity to the secrets it needs.

## 3. Development defaults reach production

**Symptom:** debug endpoints enabled, verbose errors, permissive CORS, self-signed TLS accepted or cookies without `Secure`.

**Cause:** `APP_ENV` unset or unrecognized; the loader falls back to development; a convenience flag is enabled by default.

**Detection:** start the built artifact with the production profile and inspect the effective settings summary. Confirm debug off, CORS explicit, cookies secure and TLS verification on.

**Recovery:** fail closed on an unknown environment, require an explicit production identity, and remove permissive defaults. Treat the finding as a security issue, not a convenience regression.

**Prevention:** add a production-profile startup test to CI or the deployment gate. Validate cross-field rules such as "production requires secure cookies".

## 4. Precedence inversion

**Symptom:** the orchestrator injects `DATABASE_URL`, but the service still uses the value from a committed file.

**Cause:** a file loader runs after the environment loader; the framework's documented order differs from the project's assumption; a key has two defaults.

**Detection:** set the same non-secret key at two layers to distinct safe values and read the effective summary. Repeat for each environment.

**Recovery:** remove the contradictory value or fix the loader order. Document the actual resolved order and test it.

**Prevention:** one schema and one default per key. Keep environment-specific files to non-secret defaults and let the platform inject overrides.

## 5. Empty string treated as present

**Symptom:** validation passes but the value is unusable; a URL parses as relative or a numeric field becomes zero.

**Cause:** the binder or schema treats `""` as a provided value; coercion turns `""` into `0` or `false`.

**Detection:** set a required key to `""` and observe validation and startup. Check the runtime's empty-string behavior.

**Recovery:** normalize empty to absent before validation, and require an explicit sentinel if an empty value is genuinely meaningful.

**Prevention:** test the empty case in the validation matrix; document the rule in the schema.

## 6. Partial or unsafe reload

**Symptom:** some requests use old CORS or TLS settings, some use new; a pool keeps a rotated credential; replicas disagree.

**Cause:** reloading one key at a time; mutating a shared object in place; swapping before validation; restart-only keys marked hot.

**Detection:** log the snapshot version per request or per startup; compare replicas after a reload; inspect the reload path for in-place mutation.

**Recovery:** stop the reload, keep the last valid snapshot, and restart the affected replicas to converge.

**Prevention:** classify reloadable keys, build an immutable snapshot, validate before swap, and swap one reference atomically. Require a restart for pools, credentials, TLS and concurrency.

## 7. Over-broad diagnostics

**Symptom:** startup logs or error reports contain tokens, passwords, full connection strings or internal hostnames.

**Cause:** dumping the environment, logging the settings object, including a raw URL with credentials in an exception.

**Detection:** search logs for known secret values and connection-string patterns; review the error path during a failed startup.

**Recovery:** remove or redact the emitted data, rotate anything exposed, and add a logging test that asserts secrets are absent.

**Prevention:** log key names, sources and validation status only. Redact URL userinfo, tokens and headers at the logging boundary.

## 8. Environment drift

**Symptom:** a deployment fails because a key exists in staging but not production, or production has a debug flag staging does not.

**Cause:** manual provisioning; no schema-to-environment comparison; environment files diverged.

**Detection:** run a drift check that compares the declared schema to the values present in each environment, including empty and forbidden values.

**Recovery:** provision the missing key through the approved path, remove forbidden values, and record who changed what.

**Prevention:** fail deployment on missing required keys and forbidden production values. Keep the schema as the single source of truth.

## Startup failure matrix

| Case | Expected behavior | Evidence |
|---|---|---|
| Complete configuration | Start, redacted summary, serve | Exit 0, listener open |
| Missing required key | One aggregated report, exit non-zero before listening | Exit code, report text |
| Malformed value | Specific parse error, no partial start | Exit code, key name |
| Unknown key | Rejected, or documented warning | Error or warning |
| Empty required value | Treated as missing unless allowed | Error names the key |
| Secret store unreachable | Bounded retry, distinct message from invalid config | Retry count, final error |
| Production without required security values | Refuse to start | Exit code, rule named |

## Sources

- The Twelve-Factor App, *Config* (checked 2026-12-07): https://12factor.net/config
- Docker documentation, *Build secrets* (checked 2026-12-07): https://docs.docker.com/build/building/secrets/
- Docker documentation, *docker image history* (checked 2026-12-07): https://docs.docker.com/reference/cli/docker/image/history/
- Kubernetes documentation, *Good practices for Kubernetes Secrets* (checked 2026-12-07): https://kubernetes.io/docs/concepts/security/secrets-good-practices/
- OWASP Cheat Sheet Series, *Secrets Management* (checked 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
- Node.js documentation, *Environment variables* (checked 2026-12-07): https://nodejs.org/api/environment_variables.html
