# Goroutines, channels and worker pools

## When to load this reference

Load this when designing or reviewing goroutine ownership, fan-out/fan-in, a worker pool, channel close discipline, `select` behaviour or a pipeline.

## 1. Ownership contract

For every goroutine, write down four facts:

| Fact | Question |
|---|---|
| Starter | Which function or loop starts it? |
| Input | What does it read, and who owns that input? |
| Blocking point | What does it wait on: channel, lock, I/O, timer? |
| Exit | What makes it return, and who observes that it returned? |

If the exit is "when the process ends", it is not an exit. A request-scoped goroutine must stop when the request is cancelled; a background worker must stop when its supervisor shuts down.

## 2. Channel discipline

- A channel is for communication and ownership transfer. Use a mutex for protecting state.
- The sender closes; the receiver never closes. If several senders exist, use a separate coordinator or a `sync.Once`.
- Sending on a closed channel panics. Closing twice panics. Receiving from a closed channel returns the zero value immediately.
- Close broadcasts to all receivers. Use it for shutdown, not for sending a value.
- A nil channel blocks forever; this is useful to disable a `select` case, but a nil channel in a plain send/receive is a leak.
- Directional types (`chan<- T`, `<-chan T`) document intent at the API boundary.

| Pattern | Shape |
|---|---|
| Signal one event | Unbuffered channel send/receive |
| Signal many waiters | Close a `chan struct{}` |
| Bounded queue | Buffered channel with a stated capacity and overload policy |
| Semaphore | Buffered channel of tokens; acquire by send, release by receive |
| Fan-out | N workers reading one jobs channel |
| Fan-in | N producers writing one results channel, closed by a coordinator after `Wait` |

## 3. select

```go
select {
case v := <-in:
    handle(v)
case <-ctx.Done():
    return ctx.Err()
case <-ticker.C:
    flush()
}
```

Rules:

- Include `<-ctx.Done()` in any loop that can block indefinitely.
- `default` makes the select non-blocking. A `for { select { ... default: } }` without a sleep or blocking case spins.
- If two cases are ready, one is chosen pseudo-randomly; do not depend on priority. For strict priority, check the high-priority case in a non-blocking select first.
- A `select` with no cases blocks forever. A `select` with only a `default` returns immediately.
- After `<-ctx.Done()`, return `ctx.Err()` or a wrapped cause; do not continue work that ignores cancellation.

## 4. Worker pools

A fixed pool is the default for CPU or resource-bound work:

```go
jobs := make(chan Job, queueDepth)
var wg sync.WaitGroup
for i := 0; i < workers; i++ {
    wg.Add(1)
    go func() {
        defer wg.Done()
        for j := range jobs {
            process(j)
        }
    }()
}
```

- Size the pool from a measured constraint: CPU cores for CPU-bound work, a downstream connection limit for I/O-bound work, or a memory budget. Do not guess and call it a limit.
- Bound the queue. Decide whether a full queue blocks the producer, rejects the item, or sheds low-priority work.
- Close `jobs` after all sends; workers exit their `range`. Wait for `wg` before returning.
- A worker panic crashes the process unless recovered. Decide whether a panic should fail the whole job or be reported per item.
- For error collection and sibling cancellation, `errgroup.Group` from `golang.org/x/sync` with `SetLimit` is a common choice; it is a dependency, not part of the standard library.

## 5. Pipelines

- Each stage owns its output channel and closes it when the input is exhausted.
- Propagate cancellation to every stage; a blocked downstream stage must not strand upstream goroutines.
- Do not mix `range` over a channel with separate direct receives from the same channel.
- Measure queue depth and stage latency before adding stages; more stages can add more copies and more blocking points.

## 6. Review questions

- Does every goroutine have an exit that does not depend on process termination?
- Is every channel closed exactly once, by its owner?
- Is every queue bounded, and is the full-queue policy stated?
- Does every blocking loop select on cancellation?
- Is the worker count tied to a real constraint?
- Is a panic in a goroutine handled deliberately?
- Does a test prove the goroutines return after cancellation?

## Sources

- Go specification, go1.27: channel types, send/receive, close, `select`, `go` statements. Accessed 2026-12-08. https://go.dev/ref/spec
- The Go Memory Model: channel synchronisation and close semantics. Accessed 2026-12-08. https://go.dev/ref/mem
- Effective Go: channels, goroutines and concurrency idioms. Accessed 2026-12-08. https://go.dev/doc/effective_go
- `sync` and `context` package documentation. Accessed 2026-12-08. https://pkg.go.dev/
