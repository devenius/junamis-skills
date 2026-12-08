# Rails failure modes

Load this when a symptom needs a cause, a detection command and a safe recovery path.

## Boot and autoloading

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| `NameError` in production only | Zeitwerk mismatch or eager-load side effect | `bin/rails zeitwerk:check`; `bin/rails runner 'Rails.application.eager_load!'` | Rename file/constant; remove manual `require` |
| `Circular dependency detected` | Two autoloaded constants reference each other at load time | Full error names both files | Extract a third constant or use a lazy reference |
| `MissingKeyError` at boot | `RAILS_MASTER_KEY` absent | Boot log | Inject the key from the secret store |
| Initializer sees an unloaded class | Autoload during initialization | Stack trace points at `config/initializers` | Use `Rails.application.config.to_prepare` or a string constant |
| Gem version conflict | `Gemfile.lock` and installed gems disagree | `bundle check` | `bundle install --frozen` in CI |

## Request path

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| 500 on create/update | Unpermitted parameter or missing nested attribute | Logs show `Unpermitted parameter`; test submits the field | Explicit `permit` list; add `_destroy`/reject-if blank |
| Field silently ignored | Not permitted, or filtered by the serializer | Controller and serializer review | Permit intentionally; test the response |
| Extra field changed | `permit!` or a broad `permit` including a role flag | Diff submitted vs persisted attributes | Narrow the list; add a regression test |
| Wrong route matched | Ordering or ambiguous dynamic segment | `bin/rails routes` | Reorder literal before dynamic; add constraints |
| 422 with no message | Validation failed but errors not rendered | Inspect `record.errors` | Map errors by field in the response |
| Works in dev, 404 in prod | Asset or host mismatch | Request the path directly; check `config.hosts` and asset manifest | Fix manifest/host configuration |

## Data and migrations

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| Duplicate rows despite uniqueness validation | Check-then-insert race | Concurrent test | Add a unique index; rescue `RecordNotUnique` |
| Migration hangs | Lock on a large table | Database lock view; deploy log | Stop, use a concurrent index or expand/contract |
| Rollback fails | Irreversible `change` or data step | `bin/rails db:rollback` on a copy | Write explicit `up`/`down` or `reversible` |
| Deploy serves old code with new schema | Migration ran before workers restarted | Release ordering review | Expand/contract; keep old code compatible |
| Callback sent an email that rolled back | Side effect inside the transaction | Force a rollback in a test | Move to `after_commit` or a job |

## Jobs and cache

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| Jobs vanish after restart | In-process async adapter in production | Print `queue_adapter` | Configure a durable adapter |
| Job fails after deploy | Argument not serializable or class renamed | Job payload and logs | Use Global ID/scalar IDs; version-tolerant jobs |
| Stale fragment cache | Cache key lacks a version or tenant | Update the record; re-read | `cache_key_with_version`, `touch`, versioned namespace |
| Cross-tenant cache leak | Key omits tenant | Two tenants read the same key | Add tenant to the key; invalidate; treat as security |

## Configuration

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| Different behaviour per process | Initializer or ENV differs across hosts | Compare effective config per host | Centralize config; fail fast |
| Pool timeout | DB pool smaller than threads × processes | `ActiveRecord::ConnectionTimeoutError` | Size pool to workers; check leaked connections |
| Secret in repository history | Committed key or `.env` | Secret scan | Rotate, remove from history, use a secret store |

## Reporting

State the symptom, the command or evidence that identified the cause, the change made, the verification result, and anything not exercised. Never claim a fix without a reproducing check that now passes.
