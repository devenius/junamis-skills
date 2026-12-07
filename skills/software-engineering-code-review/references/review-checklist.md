# Review checklist

Use this when the diff is large, the change is high-risk, or a consistent pass over every concern is needed. Work from highest risk to lowest, and record evidence as you go.

## Before the pass

- Confirm the intent statement and the base/head refs.
- List the changed files and group them: production code, tests, configuration, migrations, generated or vendored files, documentation.
- Identify the entry points a user or caller reaches through the change.
- Note the checks you can run and run them read-only.
- If the diff exceeds what you can hold in context, ask for a split before starting.

## Pass 1: intent and scope

- Does the diff implement the described change, no more and no less?
- Are there commits or hunks unrelated to the stated goal?
- Are debug statements, temporary logs, feature flags, or commented-out code left behind?
- Are generated files edited directly instead of their source?
- Does the change update the tests and documentation it invalidates?

## Pass 2: behavior

For each entry point:

- Trace a normal input end to end.
- Trace an empty, boundary, and malformed input.
- Trace the failure path and check the error type, message, and status.
- Check defaults and fallbacks: what happens when an optional value is absent?
- Check ordering and idempotency where retries or duplicates are possible.
- Check that removed guards were not load-bearing.

## Pass 3: contracts and data

- Public functions, routes, events, and CLI flags keep their shape, or the change is intentional and documented.
- Serialized output keeps field presence, nullability, and format.
- Schema changes follow expand-contract and work with the previous application version during rollout.
- Config keys keep their names, or a migration and fallback exist.
- Cache keys, queue names, and event topics do not collide with old data.

## Pass 4: resources, concurrency, and state

- Every acquired resource is released on success, failure, and cancellation.
- Timeouts and retries are bounded; retries cannot duplicate a non-idempotent effect.
- Shared state is protected consistently; locks are released on error.
- Background work is awaited or explicitly detached with error handling.
- Cancellation propagates and does not leave partial state.

## Pass 5: security and privacy

- Input is validated at the trust boundary, not deep inside.
- Authorization is enforced on the new path, including batch and admin paths.
- Queries and commands are parameterized; no string-built data access.
- Secrets, tokens, and personal data are absent from logs, errors, URLs, fixtures, and commit messages.
- Permissions, CORS, cookie flags, and redirect targets are not widened casually.
- New dependencies are necessary, maintained, and reviewed for install scripts.

## Pass 6: operations

- Migration, config, and infrastructure changes have a rollout order and a rollback.
- A failure is observable through logs, metrics, or alerts.
- Startup, health checks, and resource limits still make sense.
- The change is safe to deploy while old and new instances coexist.

## Pass 7: tests

- A test fails if the production change is reverted.
- The failure path has a test, not only the happy path.
- Tests are deterministic: no real clock, network, or shared database unless isolated.
- Assertions check behavior, not private implementation details.
- Coverage gaps are named explicitly in the review.

## Reading deleted lines

Deletions are where regressions hide. For every removed line, ask:

- Was it a guard, validation, fallback, cleanup, or retry?
- Is its responsibility handled elsewhere, or did it disappear?
- Was the test that covered it also deleted or weakened?

## Handling a large diff

1. Map the change into slices by entry point or module.
2. Review the riskiest slice first: auth, money, data, concurrency, migrations.
3. Review tests before production code in each slice to learn the intended behavior.
4. Time-box; if the diff cannot be reviewed with evidence in the available effort, request a split.
5. Record what you did not reach rather than implying full coverage.

## Review notes template

```text
Intent: <one sentence>
Range: <base>..<head>, <n> files
Checks run: <command> -> <result>; <command> -> not run (<reason>)
Slices reviewed: <list>
Findings: <count by severity>
Unreviewed: <paths or concerns>
Verdict: approve | approve with comments | request changes
```
