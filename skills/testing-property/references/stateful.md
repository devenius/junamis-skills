# Stateful and model-based testing

## When to load this reference

Load when the system under test has state and a sequence of operations, not a single input/output function: cache, queue, editor, cart, scheduler, workflow, account ledger, permission store or session. Also load when deciding whether parallel command runs are honest evidence.

## The model

A model is a deliberately simpler representation of the system, containing only the state needed to decide the next command and judge the result. The real system executes the operation; the model records the expected effect.

| System | Real state | Minimal model |
|---|---|---|
| Bounded cache | Stored entries, order, eviction | Map plus size and recency list |
| FIFO queue | Items and capacity | Array plus head/tail counters |
| Editor history | Document, cursor, undo stack | Text plus undo depth |
| Shopping cart | Line items, totals, discounts | Item list and computed total |
| Session store | Tokens, expiry, revocation | Map of identity to expiry state |
| Scheduler | Jobs and resource claims | Set of running and pending jobs |

If the model contains most of the real implementation, it is no longer an oracle. Stop and simplify: model the externally observable contract, not the internal algorithm.

## Commands

A command has three responsibilities:

- **`check(model)`** decides whether the command is allowed in the current state. It must not inspect the real system to make that decision.
- **`run(model, real)`** executes against the real system, updates the model, and asserts the observable result. It should throw on a mismatch rather than record a failure for later.
- **`toString()`** produces a readable, preferably short description for the failure report.

Keep command arguments small and domain-valid. A command that takes an arbitrary 10 MB payload will make shrinking slow and the report unreadable. Generate indices, keys and small values that the model can reason about.

Example shape (fast-check 4.x concepts; verify exact imports and option names):

```ts
class Push implements fc.Command<Model, List> {
  constructor(readonly value: number) {}
  check = () => true;
  run(model: Model, real: List) {
    real.push(this.value);
    model.values.push(this.value);
    expect(real.size()).toBe(model.values.length);
  }
  toString = () => `push(${this.value})`;
}

class Pop implements fc.Command<Model, List> {
  check = (model: Readonly<Model>) => model.values.length > 0;
  run(model: Model, real: List) {
    const expected = model.values.pop();
    expect(real.pop()).toBe(expected);
  }
  toString = () => "pop";
}

const commands = [
  fc.integer({ min: -100, max: 100 }).map((v) => new Push(v)),
  fc.constant(new Pop()),
];

fc.assert(
  fc.property(fc.commands(commands, { size: 30 }), (cmds) => {
    const setup = () => ({ model: { values: [] as number[] }, real: new List() });
    fc.modelRun(setup, cmds);
  }),
);
```

`fc.commands` is more than an array of commands: it can shrink a failing sequence and records which commands actually executed. Use the library's command arbitrary rather than composing your own array when you want sequence shrinking.

## Invariants after every command

Assert the model relationship immediately after each `run`. Delaying all assertions to the end makes attribution hard: a failure after five commands does not tell you which operation broke the invariant.

Good post-command checks:

- the public read operation agrees with the model;
- size, count or balance equals the model's value;
- an invariant such as "size never exceeds capacity" holds;
- the operation returned the documented success or error shape;
- no extra item was created or removed.

Do not assert internal fields that are not part of the contract. The model should track what a consumer can observe.

## Sequential first, parallel only with a claim

| Mode | What it can prove | What it cannot prove |
|---|---|---|
| Sequential commands | Ordering, state transitions, model agreement | Race conditions or concurrent interleavings |
| Scheduled/parallel commands | Some interleavings against a model | All races, real network timing, database isolation |
| Real integration environment | Locking, transactions, duplicate delivery, actual latency | Exhaustive schedules or production scale |

Start sequential. Add scheduled or parallel runs only when the product claims concurrency safety and the library provides deterministic scheduling. A parallel command run over an in-memory mock does not prove that the database transaction or message broker is safe.

For race detection, use the library's scheduler facilities deliberately: wrap the async boundary, drive tasks in a controlled order, and assert the post-condition. Keep a separate integration test for the real dependency. Do not use random sleeps to "exercise" a race.

## Shrinking command sequences

- Keep `check` pure and cheap; it runs during shrinking.
- Keep `run` deterministic for a fixed model and command; do not read the wall clock, random source or network inside it.
- Make `toString` identify the command and the relevant argument. `push(7)` is useful; `Command {}` is not.
- Do not mutate arguments after generation.
- Record the replay token. Command sequences need the library's replay path in addition to the seed so the executed history can be reconstructed.
- When a sequence fails, inspect the shrunk sequence first. The minimal failing sequence usually names the missing guard or transition.

## Failure modes specific to stateful tests

| Failure | Cause | Recovery |
|---|---|---|
| Model drifts from the contract | Model mirrors implementation details | Model only observable state and public operations |
| Command allowed in an impossible state | `check` consults the real system or ignores the model | Base `check` solely on model state |
| Failure cannot be attributed | Assertions only at the end | Assert after every command |
| Huge unreadable sequence | No size bound, no command shrinker | Bound command count and use the library's command arbitrary |
| Flaky parallel result | Real timing, sleeps or uncontrolled I/O | Use a deterministic scheduler or move to a real integration test |
| Shared state between runs | Global singleton, database row or module cache | Reset per run or isolate per worker |
| False confidence from mocks | Mock has no real concurrency semantics | Add an integration test for the dependency |

## Evidence and limits

Report the command set, model invariant, maximum sequence length, run count, seed, replay token, shrunk sequence and retained regression. State explicitly that sequential runs do not prove concurrency safety and that a parallel run over mocks does not prove database or network behavior.

## Sources

- fast-check, *Model based testing* (4.x snapshot; `ICommand`, `commands`, `modelRun`, `asyncModelRun`, `scheduledModelRun`, replay path; checked 2026-12-07): https://v4.fast-check.dev/docs/advanced/model-based-testing/
- fast-check, *Race conditions* (4.x snapshot; `scheduler`, `scheduleFunction`, `waitNext`, `waitIdle`; checked 2026-12-07): https://v4.fast-check.dev/docs/advanced/race-conditions/
- fast-check, *Parameters* (4.x snapshot; seed and path; checked 2026-12-07): https://v4.fast-check.dev/docs/api/interfaces/Parameters/
- Hypothesis, *Stateful tests* (checked 2026-12-07): https://hypothesis.readthedocs.io/en/latest/stateful.html
- jqwik, *User Guide 1.10.2*, stateful testing (checked 2026-12-07; confirm project policy and the guide's anti-AI clause): https://jqwik.net/docs/current/user-guide.html
