# Method: classifying errors and designing the contract

Load this when you must decide what an error *is* before deciding what to do with it.

## Why classification comes first

Handling is a function of class, not of message text. A timeout, a validation failure and a nil dereference all arrive as "an error", but retrying two of them is wrong and hiding the third is dangerous. Classify each error, then apply the default handling from the main skill's table.

## The taxonomy

| Class | Signal | Owner | Retry? | User visible? |
|---|---|---|---|---|
| Expected / business | Input violates a rule; a resource is absent; permission denied | The boundary that knows the rule | No | Yes, mapped to a stable message |
| Bug / programmer error | Invariant broken, impossible state, nil dereference | The developer | No | Generic message only |
| Dependency / transient | Timeout, reset, 429/503, temporary unavailability | The caller with retry policy | Maybe, if idempotent | Yes, as "try again" |
| Dependency / permanent | 401/403 from a dependency, schema mismatch, 404 | The caller or operator | No | Mapped, without internals |
| Fatal | OOM, corrupt state, unrecoverable startup | The runtime / supervisor | No | No; restart and page |

A useful test: *if the same call were repeated unchanged, could it succeed?* If yes, it is transient. If no, it is permanent, business, or a bug.

## Distinguishing expected from exceptional

- **Expected** failures are part of the contract: not found, invalid input, conflict, quota exceeded. Model them explicitly so callers must consider them.
- **Bugs** are unexpected: a broken invariant, an impossible branch. Do not catch them in the same handler as expected errors.
- **Dependency failures** are external: they may be transient, and their classification depends on the dependency's response, not on your hope.

## Typed results vs exceptions

Neither is universally correct; choose by contract and by local convention.

**Prefer typed results** when:

- Failure is common and callers must branch on it.
- The language makes results cheap and checked (Go's `(T, error)`, Rust's `Result`, a sealed union).
- You want the compiler to force handling.

**Prefer exceptions** when:

- Failure is exceptional and should unwind to a boundary.
- The language idiom is exceptions and the codebase already uses them.
- You need to preserve a stack trace across layers.

**Avoid**:

- Using exceptions for ordinary control flow in a codebase that uses results.
- Returning sentinel values (`-1`, `null`) that callers forget to check.
- Mixing both idioms in one module without a documented boundary.

Whatever you choose, keep one rule: an error must not be silently dropped. If a call can fail and the failure does not matter, say so explicitly (an ignore with a reason), not by leaving a blank.

## Wrapping and context

Wrap to add *where* and *what*, preserve the *why*, and expose only what callers may depend on.

- Add the operation and the identifiers needed to find the failing request: `loading invoice 4821: reading line items: connection reset`.
- Keep the cause reachable (`%w` in Go, `raise ... from err` in Python, `cause` in Java, `Error.cause` in Node) when callers may inspect it.
- Do **not** wrap when it would turn an implementation detail into your API. Exposing a driver's error makes it part of your contract.
- Do not wrap just to change the wording; that hides the type from matchers.
- Avoid double context (`failed to fail to ...`) from wrapping at every layer. Wrap once, at the layer that adds real information.

## Crash-only vs recoverable

A crash-only design treats restart as the recovery mechanism: on unknown state, stop, let the supervisor restart, and rely on idempotent startup and durable state.

- **Choose crash** when you cannot prove a known-good state, when state may be half-written, or when continuing risks corrupting data.
- **Choose recover** when you can restore a known-good state, the operation is retryable, and the failure is isolated.
- **Never** catch an unknown error and continue as if nothing happened; that converts a loud failure into silent corruption.

If the process is designed to crash, make startup idempotent and make partial writes detectable (transactions, atomic rename, outbox).

## Writing the contract

For each public function, boundary, or job, state:

1. Which errors it can return, and their classes.
2. Which are retryable, and under what conditions.
3. What state is guaranteed on failure (nothing written, or a documented partial state).
4. What the caller is expected to do.

Put this in the docstring, the OpenAPI error schema, or the type signature. An undocumented error set is an accidental API.

## Language notes (version-dependent)

- **Go**: errors are values; wrap with `%w` only when the caller should inspect the cause; use `errors.Is`/`errors.As` for matching. Check the module's Go version before using newer helpers.
- **Python**: use `raise ... from` to chain; avoid bare `except:`; distinguish `Exception` from `BaseException`.
- **Java**: use checked exceptions for recoverable contracts and unchecked for programming errors; always preserve the cause in the constructor.
- **Node.js**: async failures arrive by rejection, callback, or event; decide per API and do not mix unhandled-rejection styles.

Confirm the runtime version before applying any idiom; these are conventions, not law.
