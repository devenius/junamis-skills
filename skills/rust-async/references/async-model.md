# Async model: futures, polling and bounds

## What a future is

`Future` is a trait with one required method:

```rust
fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output>
```

- `Poll::Ready(value)` finishes the future.
- `Poll::Pending` means "not ready"; the future **must** arrange for the waker in `cx` to be signalled when progress is possible. A future that returns `Pending` without a wake path hangs forever.
- Futures do nothing until polled. `async fn` returns a future; `.await` polls it inside the enclosing future; `tokio::spawn` polls it on a task.

`async fn foo()` desugars roughly to a state machine implementing `Future`. Each `.await` is a state boundary: local variables live across it are stored in the generated state.

## The executor and the reactor

Tokio has two cooperating parts:

- the **scheduler/executor** runs ready tasks on worker threads;
- the **reactor** (I/O driver) and **timer** wake tasks when sockets, timers or signals are ready.

`Builder::enable_all()` enables both I/O and time; a runtime without them panics when those resources are used. `#[tokio::main]` builds a multi-thread runtime with all drivers by default; `flavor = "current_thread"` builds a single-threaded one that only advances while inside `block_on`.

## Tasks, `Send` and `'static`

`tokio::spawn` requires `F: Future + Send + 'static` and `F::Output: Send + 'static`:

- **`'static`**: the task may outlive the function that spawned it, so it cannot borrow stack data. `'static` means "would be valid forever", not "leaks". Use `move` and owned data, `Arc` for sharing, or structured concurrency (`join!`, `JoinSet` with scoped lifetimes where available) instead of spawn.
- **`Send`**: the runtime may move the task between worker threads at any `.await`. The task is `Send` only if every value held **across** an await is `Send`.

Common non-`Send` values held across awaits: `Rc`, `RefCell` borrows, `std::sync::MutexGuard`, some iterators and `&dyn Trait` without `+ Send`. Fix by shortening the scope so the value drops before the await, or by choosing a `Send` alternative.

`spawn_local` on a `LocalSet` allows non-`Send` tasks but pins them to one thread; use it only when the design requires it.

## Pinning

`Pin<P>` guarantees the pointee will not move, which is required because self-referential futures store pointers into their own state. Most user code never implements `poll`; when it does:

- `Pin<&mut Self>` in the signature;
- use `self.as_mut()` and project carefully, or use the `pin-project` crate;
- a future is `Unpin` if it is safe to move after pinning; `Box::pin`, `tokio::pin!` and `std::pin::pin!` keep a future pinned on the stack or heap.

You meet pinning when polling a future by reference in a loop or `select!`; the usual error is "cannot borrow as mutable" or a missing `Future` impl for `&mut F`.

## Wakers

A custom future that registers a callback must clone the waker, store it, and call `wake` (or `wake_by_ref`) exactly when the event occurs. Over-waking is allowed (a spurious poll must return `Pending` safely); under-waking hangs. `AtomicWaker` (from `futures`) is a common bridge from an interrupt or I/O callback.

## Runtime choice

- **`multi_thread`**: default; work-stealing; suitable for servers; tasks may move across threads.
- **`current_thread`**: no worker threads; all tasks run on the `block_on` thread; useful for tests, GUIs and single-threaded embedded or `LocalSet` work.
- **`block_in_place`**: only on multi-thread; hands the worker's other tasks to another worker while blocking. Prefer `spawn_blocking` for real blocking work.
- One runtime per process is the common case. Nested `block_on` panics; multiple runtimes across threads are possible but must be deliberate.

## Mental checklist

1. Is the future polled, and by whom?
2. If it returns `Pending`, who wakes it?
3. What is held across each await, and is it `Send`?
4. Does the task outlive its spawner, and what owns the data then?
5. Is the future pinned where it needs to be?
