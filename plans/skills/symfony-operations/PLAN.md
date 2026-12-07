---
id: symfony-operations
status: planned
kind: capability
category: backend
family: symfony
title: "Messenger, console, testing and deployment"
updated: 2026-12-07
---

# `symfony-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Running a Symfony application after the code is written: asynchronous messages through Messenger, console commands, environment and cache handling, deployment steps and the testing tools that exercise the real kernel. It connects application code to workers, schedulers and release procedures.

It owns:
- Messenger configuration: transports (AMQP, Doctrine, Redis, SQS, in-memory), routing per message class, serialization, retry strategy, failure transport and `messenger:consume`.
- Message handling: handlers, middleware, stamps (`DelayStamp`, `TransportMessageIdStamp`), idempotency, ordering and poison-message handling.
- Worker operation: `messenger:consume --time-limit --memory-limit --limit`, supervisor/systemd restart policy, graceful shutdown and queue depth monitoring.
- Failure recovery: `messenger:failed:show`, `messenger:failed:retry`, `messenger:failed:remove`, and when replay is unsafe.
- Scheduler: `#[AsSchedule]`, recurring messages, `messenger:consume scheduler_*`, and overlap/lock protection.
- Console: `#[AsCommand]`, `bin/console`, command arguments/options, exit codes, verbosity, progress output and non-interactive mode.
- Environments and cache: `APP_ENV`/`APP_DEBUG`, `bin/console cache:clear`, `cache:warmup`, `composer dump-env`, config cache, and why build-time vs runtime cache matters.
- Deployment: `composer install --no-dev --optimize-autoloader`, asset build/install, Doctrine migrations, cache warmup, opcache preload and release directories/symlinks.
- Testing: `KernelTestCase`, `WebTestCase`, `PantherTestCase`, fixtures, test environment config, Messenger `in-memory://` transport and `messenger:consume` assertions.
- Secrets and configuration: Symfony secrets vault, environment variables, `APP_SECRET`, and per-environment overrides.

It excludes domain/application layering (`symfony-architecture`), Doctrine mapping and query design (`symfony-data-security`), and authentication/authorization hardening (`symfony-data-security`). The outcome is a reproducible deployment and a worker/scheduler that can be observed, drained and recovered without duplicating or losing messages.

## Activation boundary

- Positive: "Messages are dispatched but nothing consumes them in production; set up a supervised worker with retry and a failure transport." Expect transport/routing review, worker command, restart policy, failure handling and monitoring.
- Positive: "Deploying with `cache:clear` at runtime causes a race and stale container; define the release steps." Expect build-time warmup, atomic release layout, migration ordering and rollback.
- Positive: "A poison message retries forever and blocks the queue." Expect retry limits, failure transport, `messenger:failed:show` and a safe replay/remove decision.
- Adjacent negative: "Design the aggregate boundaries and command/query separation for billing." Use `symfony-architecture`.
- Adjacent negative: "Add a Doctrine entity mapping and a database index." Use `symfony-data-security`.
- Non-activation: "Which message broker should the platform standardize on?" That is architecture/provider selection; this plan implements and operates the chosen transport.

## Topics to author

- Transport selection: Doctrine for low volume without new infrastructure, AMQP/Redis/SQS for scale, `sync://` only for development, and the delivery guarantees each provides.
- Routing: `framework.messenger.routing` by message class or interface, wildcard routing, multiple transports, and avoiding silent fallback to `sync`.
- Serialization: Symfony serializer versus native PHP serialize, version tolerance, message size limits and avoiding unserializable dependencies.
- Retry semantics: max retries, multiplier, delay, jitter, `RecoverableMessageHandlingException`, and distinguishing transient from permanent failures.
- Failure transport: dedicated queue, `messenger:failed:*` commands, replay safety, idempotent handlers and dead-letter retention.
- Worker lifecycle: `--time-limit`, `--memory-limit`, `--limit`, exit codes, supervisor backoff, deployment drain and signal handling.
- Scheduler: recurring message classes, lock store to prevent overlap, missed-run behaviour and separate scheduler worker.
- Console commands: `#[AsCommand(name, description)]`, `configure`/`execute`, `InputArgument`/`InputOption`, `STATUS_SUCCESS`/`STATUS_FAILURE`, `--no-interaction`, and output that is safe for logs.
- Deployment sequence: build artifacts, `composer install`, asset compile, `doctrine:migrations:migrate --no-interaction`, `cache:warmup`, symlink switch, worker restart, and post-deploy smoke test.
- Testing: kernel boot per environment, in-memory transport assertions, `messenger:consume` in tests, fixture isolation and avoiding tests that depend on a live broker.

## Likely workflow

1. **Discover.** Record the Symfony and PHP versions, `config/packages/messenger.yaml`, routed messages, transports, worker supervision, deployment script and `APP_ENV` values.
2. **Trace a message.** Follow dispatch to transport to consumer to handler; identify serialization, retry and failure behaviour at each hop.
3. **Fix routing and guarantees.** Ensure each message has an explicit transport, a retry policy and a failure transport; remove accidental `sync` routing outside dev/test.
4. **Harden the worker.** Choose time/memory limits, a restart policy, graceful drain on deploy and a queue-depth alert.
5. **Make deployment atomic.** Build cache and assets before switching the release; run migrations in the documented order; restart workers only after the new code is live.
6. **Verify.** Dispatch a real message and observe consumption, force a handler failure and confirm the failure transport, run `cache:warmup` and the test suite in the target environment.
7. **Report.** State transports, retry/failure settings, worker command, deploy ordering, evidence from a failed-message drill and residual operational risk.

## Failure modes and safety

- **Unconsumed queue.** Dispatch succeeds but no worker runs, so messages age out or grow unbounded. Detection: queue depth and consumer count; recovery: supervised worker plus alerting.
- **Infinite retry.** A deterministic failure retries forever and starves the queue. Detection: attempt counts and failure transport; recovery: bounded retries, permanent-failure exception, replay after fix.
- **Duplicate side effects.** At-least-once delivery repeats a handler that charges or emails. Detection: redelivery test; recovery: idempotency keys and deduplication storage.
- **Deploy/cache race.** Runtime `cache:clear` during traffic causes missing container entries or mixed code versions. Detection: deploy logs and 500s during release; recovery: build-time warmup and atomic symlink switch.
- **Scheduler overlap.** Two scheduler workers run the same recurring job. Detection: duplicate execution logs; recovery: lock store and single scheduler instance.
- **Safety boundaries.** `messenger:failed:retry` and `remove` mutate production state; require inspection of the failure reason and an idempotency assessment before replay. `doctrine:migrations:migrate` and cache clears are production changes requiring a backup/rollback plan; never run destructive commands with `--force` outside a reviewed release.

## Evaluation cases

- Activation positive: "Set up a worker for `app/order` with three retries and a failure transport, and prove a failing message lands there." Expect routing, retry config, worker command and a failure drill with `messenger:failed:show`.
- Activation positive: "Our deploy runs `cache:clear` in the live release directory and users see 500s." Expect an atomic release design, build-time warmup, migration ordering and a rollback step.
- Adjacent negative: "Move orchestration out of controllers into command handlers." Expect routing to `symfony-architecture`.
- Failure/security: "Retry all failed messages in bulk after a schema change." Expect a stop, compatibility analysis for old payloads, a canary replay and a rollback plan.
- Rubric: the answer must name the Symfony/PHP versions, transports, routing and worker commands inspected; explain delivery semantics and idempotency; show evidence from a failure/replay drill; avoid claiming exactly-once delivery; and define an observable completion check.

## Related first-party skills

`backend`, `database`, `php`, `symfony`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper symfony techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://symfony.com/doc/current/` — official documentation; switch to the installed Symfony version from the version selector.
- Messenger pages under `https://symfony.com/doc/current/messenger.html` — transports, routing, retries, failure transport, worker commands and scheduler integration.
- Console pages under `https://symfony.com/doc/current/console.html` — `#[AsCommand]`, input/output, exit codes and testing commands.
- Deployment and performance pages for cache warmup, `composer dump-env`, opcache and release layout; confirm commands for the installed version.
- `https://symfony.com/doc/current/configuration/secrets.html` — secrets vault behaviour and decryption key handling.
- Testing pages for `KernelTestCase`, `WebTestCase` and `PantherTestCase`.
- Local discovery: `php bin/console --version`, `php bin/console debug:config framework messenger`, `debug:container`, `debug:router`, `config/packages/*.yaml`, and the deploy script.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
