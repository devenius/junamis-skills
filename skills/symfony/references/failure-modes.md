# Failure modes and recovery

A symptom-to-cause catalogue for `symfony`. Each row names a detection step and a safe recovery. Always confirm the installed Symfony/PHP version before applying a fix tied to a specific behavior.

## Container and configuration

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| `Cannot autowire service ...` | No type-hint service, two implementations, or a scalar argument | The exception names the argument; `debug:autowiring <type>` | Add an alias, `bind`, `#[Autowire]`, or explicit argument. Do not inject the container. |
| Service "does not exist" but the class does | Class excluded from `services.yaml`, private and unused, or removed at compile time | `debug:container <id>` | Un-exclude it, reference it where used, or make it public only for tests with a documented reason. |
| Works in `dev`, fails in `prod` | Environment-scoped config, missing env var, or stale prod cache | Compile for `prod`: `APP_ENV=prod php bin/console lint:container`, `debug:container --env=prod` | Move the definition to the right `when@env` block; require the env var at boot; rebuild the prod cache. |
| Config key silently ignored | Typo in a bundle key with no configuration tree validation | `debug:config <bundle>` with the key | Fix the typo; add a validated `Configuration` tree if you own the bundle. |
| Decorator not applied | Lower priority or missing interface decoration | `debug:container <decorated> --show-arguments` | Set `decoration_priority`, confirm the decorated id, and assert the composed behavior in a test. |

## Routing and requests

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| 404 for a known path | Route not imported, wrong prefix, or method mismatch | `debug:router`, `router:match /path` | Fix the import/prefix or `methods`; add a request test. |
| Wrong controller runs | Overlapping path patterns; first match wins | `router:match /path` shows the matched route | Reorder, add `requirements`, or narrow the path. |
| Renamed route breaks links | Route name changed; `path()`/`generate()` fails | `debug:router` diff; failing template/URL test | Keep a deprecated alias for a release; update callers and tests. |
| Redirect loop to login | Firewall pattern overlaps the login route, or `access_control` covers it | Security profiler; firewall patterns | Exclude the login path from the secured firewall, or fix `access_control` order. |

## Security

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| Protected page reachable anonymously | Route outside the firewall, or `access_control` doesn't match | Security profiler shows "Authenticated: no", firewall name | Fix the firewall pattern or add an `access_control` rule; add a denied-path test. |
| `#[IsGranted]` denies a valid user | Voter not registered, wrong subject, or decision strategy | `debug:container --tag=security.voter`; log the vote | Fix `supports()`/subject, tag the voter, or review the strategy. |
| Login always fails | Wrong provider property, bad hasher config, or CSRF token missing | `security:hash-password`, profiler authenticator reasons | Fix the provider property; verify the hasher; include the CSRF field. |
| User can edit another tenant's row | No object-level check; ID from the URL trusted | Manual test with a second tenant | Add a voter or scoped repository query; assert unchanged rows on denial. |

## Doctrine

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| N+1 queries | Lazy association loaded per row | Profiler query count; `doctrine:query:dql` | Fetch-join or eager loading where appropriate; batch. |
| Migration fails mid-way | Irreversible SQL or data conflict | Migration log; dry-run on a copy | Fix the migration, make it reversible, back up, re-run. |
| Stale entity after flush | Detached entity or wrong manager | `spl_object_id`, unit-of-work debug | Manage the entity in one unit of work; refresh or re-fetch. |
| Locks held during mail/HTTP | Side effects inside a transaction | Slow requests, lock waits | Move effects after commit or into Messenger with an outbox. |

## Operations

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| Messages pile up | No worker, wrong routing, or worker crashed | Queue depth, worker logs, `debug:messenger` | Supervise the worker, fix routing, alert on depth. |
| Poison message retries forever | Permanent error treated as transient | Attempt count; `messenger:failed:show` | Bound retries, throw a permanent-failure exception, replay after the fix. |
| Duplicate side effects | At-least-once redelivery | Redelivery test | Idempotency key + dedup store. |
| 500s right after deploy | Runtime cache clear / mixed code versions | Deploy log timing | Build cache in the release, switch atomically, keep rollback. |
| Cold cache every deploy | `prefix_seed` derived from release path | Cache hit ratio after deploy | Set a fixed `prefix_seed`. |

## Reporting blocked work

If the PHP binary, the database, a broker or the target environment is unavailable, say exactly what was not run and what would have been checked. Never claim a container compile, migration, worker drill or test passed when it was not executed.
