# Characterization tests

A characterization test pins what the code does today, not what it should do. It is the safety net for a refactor: if the net has holes, the refactor is unverified no matter how clean the diff looks.

## When to write them

Write them when the target area has weak, missing, or unreliable tests, and always before:

- extracting or moving a module that other code depends on,
- changing a function signature,
- reorganizing a serialized output,
- touching code with known quirks that consumers rely on.

If the suite is strong and already covers the behavior, confirm that coverage instead of duplicating it. Cite the tests you rely on.

## What to pin

For each entry point under change:

| Aspect | Pin this |
|---|---|
| Inputs | Valid, empty, boundary, malformed, and unusually large inputs |
| Outputs | Exact values, shape, field presence, and formatting |
| Errors | Error type, message where observable, and exit or status code |
| Side effects | Files written, records created, events emitted, calls made |
| Ordering | Sequence of outputs or operations, where consumers depend on it |
| Timing | Only where a contract exists; avoid brittle sleeps |
| State | What persists after the call, not just what is returned |
| Quirks | Known odd behavior that consumers may rely on, even if it looks wrong |

## How to write them

1. Call the code the way a real consumer calls it, through the public boundary.
2. Capture the actual output first, then assert it. Do not hand-write what you assume the output is.
3. Use one test per behavior, with a name that states the behavior, not the implementation.
4. Prefer exact assertions for structured output: full object equality, not a subset that hides drift.
5. For large outputs, use a golden or approval file that is reviewed and committed. Keep it deterministic: fix the clock, randomness, identifiers, and locale.
6. Assert errors explicitly. A test that only checks "it throws" will not notice a changed error type or message.
7. Keep them fast enough to run after every step; a net you avoid running is not a net.

## Golden and approval tests

- Generate the file from the current implementation, review the diff once, commit it, then assert against it.
- Normalize only what is genuinely non-deterministic (timestamps, generated IDs, absolute paths). Normalizing business fields hides regressions.
- Never regenerate a golden file automatically as part of the refactor. A changed golden is a behavior change until proven otherwise.
- Store goldens beside the test, not in a shared fixture that other suites mutate.

## Prove the net catches a fall

Break one behavior on purpose, run the tests, confirm at least one fails, then revert the break. Do this when the test is new, when the code path is unusual, or when the suite has never caught a regression in that area.

If nothing fails, the test asserts too little: strengthen it before refactoring.

## Common traps

| Trap | Consequence | Fix |
|---|---|---|
| Asserting only a subset of fields | Silent field removal or rename | Assert the whole shape |
| Depending on the current time or random values | Flaky failures, ignored suite | Inject a clock or seed; normalize in the golden |
| Testing private helpers | Tests break on every safe internal move | Test through the public boundary |
| Copying expected output from the new implementation after the refactor | The test proves the new behavior, not the old | Generate expectations before editing |
| Snapshot updated without review | Regression accepted silently | Treat every snapshot change as a decision |
| One slow end-to-end test as the only net | Too slow to run per step | Add focused tests at the changed boundary |
| Tests that share mutable state | Order-dependent results | Isolate setup and teardown |

## Naming and placement

- Name the file after the unit or boundary under test, next to the existing tests.
- Use the project's test framework and conventions; do not introduce a second runner for the refactor.
- Mark characterization tests clearly in the name or a comment so a future reader knows the expectation describes current behavior, not desired behavior.

## If a characterization test fails on unmodified code

Do not adjust it until it passes. That means at least one of these is true:

- The behavior is non-deterministic and needs normalization.
- The test calls the code incorrectly.
- The behavior depends on environment, data, or configuration you have not reproduced.

Investigate and fix the test harness. Do not proceed to the refactor with a red net.
