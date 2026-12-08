# Execution and coverage

## Pools

Vitest 5 documents `forks` as the default pool. The pool list:

| Pool | Mechanism | Strengths | Costs |
|---|---|---|---|
| `forks` | `child_process` per file | Process APIs, native addons, isolation | Slower IPC |
| `threads` | `worker_threads` per file | Faster IPC, lower overhead | No `process.chdir`, timezone changes ineffective, native addons may crash |
| `vmThreads` | VM context inside a thread | Fast startup, sandbox | ESM memory leaks, global identity differences, worker recycling is expensive |
| `vmForks` | VM context inside a child process | Same sandbox speed, cheaper recycling | IPC cost; same sandbox caveats |

Choose `forks` when a dependency uses native bindings (Prisma, bcrypt, canvas) or needs process-level APIs. Choose a VM pool only after measuring and after checking that `toStrictEqual` and library prototype checks still behave.

## Parallelism

- **Files** run in parallel by default (`fileParallelism: true`), bounded by `maxWorkers`.
- **Tests** inside a file run sequentially by default. `test.concurrent` / `describe.concurrent` opt in, bounded by `maxConcurrency`; they share the file's worker, so they help only when tests wait on I/O.
- Hooks: `beforeEach`/`afterEach` run per test and may overlap when tests are concurrent; `beforeAll`/`afterAll` run once.
- `sequence.concurrent`, `sequence.hooks`, `sequence.shuffle` and `sequence.seed` change ordering. Shuffling is a diagnostic for order dependence.

## Isolation

`isolate` defaults to true: each test file gets a fresh environment and module graph. Disabling it is a performance experiment with a correctness cost. Use `--no-isolate` to *diagnose* shared state, never as the fix. If a suite only passes without isolation, find the module-level state or leaked mock.

## Timeouts and retries

`testTimeout` (5000 ms), `hookTimeout` (10000 ms) and `teardownTimeout` are defaults; raise them only after finding why something is slow. `retry` hides nondeterminism: capture the first failure, fix the cause, and report residual flake if you keep a retry.

## Workers and memory

More workers do not always mean faster: all workers funnel transform requests through one main-thread Vite server, and each worker has a memory cost. Reduce `maxWorkers` when the machine swaps or the run is OOM-killed; try `threads` or a VM pool only with measurements. `vmMemoryLimit` governs VM worker recycling.

## Cache

Vitest caches results and transformed modules (`fsModuleCache`, default directory `node_modules/.vitest-cache`). A stale cache can mimic a bug, but `--no-cache` is a diagnostic, not a fix. Clear it once, rerun, and if the problem disappears, record the cache as the cause and move on.

## Coverage

```ts
coverage: {
  provider: 'v8',            // default; or 'istanbul'
  include: ['src/**/*.{ts,tsx}'],
  exclude: ['src/generated/**', '**/*.d.ts'],
  thresholds: { lines: 80, branches: 70, functions: 80, statements: 80 },
  reporter: ['text', 'html', 'lcov'],
}
```

- **v8** is the default. It uses the runtime's inspector, needs no pre-instrumentation, and since Vitest 3.2 remaps AST-aware so its accuracy matches Istanbul. It cannot limit collection to specific modules and does not work on non-V8 runtimes.
- **istanbul** instruments source before running. It works on any JS runtime and can limit instrumentation to chosen files, at the cost of speed and memory.
- **Include** source files even when uncovered; otherwise the report only shows imported files.
- **Exclude** generated code, vendored code, declarations and config honestly. Never exclude a risky module to meet a threshold.
- Thresholds can be global or per-glob and per-file. Keep them tied to a risk decision and review changes.
- Coverage is a diagnostic of what executed, not evidence that behaviour is asserted. Pair it with a failing-first check.
