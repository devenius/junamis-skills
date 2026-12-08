# Ruby concurrency

## When to load this reference

Load this when choosing or debugging threads, fibers, ractors or processes, or when shared state and shutdown are involved.

## Choose the model first

| Need | Model | Notes on MRI |
|---|---|---|
| Overlap blocking I/O | Threads or fibers | Threads release the GVL on I/O |
| Use several CPU cores | Processes (or experimental Ractors) | Threads do not parallelise Ruby bytecode |
| Many concurrent I/O waits cheaply | Fibers with a scheduler | Cooperative; needs scheduler-aware I/O |
| Isolation of state | Ractors | Experimental; message passing only |
| Background jobs | A job framework + processes | The framework owns retries and lifecycle |

## Threads

```ruby
queue = Thread::Queue.new
workers = 4.times.map do
  Thread.new do
    while (job = queue.pop)
      break if job == :stop
      process(job)
    end
  end
end
items.each { |item| queue << item }
4.times { queue << :stop }
workers.each(&:join)
```

- `Thread.new`, `join`, `value`, `alive?`, `status`, `Thread.list`.
- `Thread::Queue` (blocking `pop`/`push`), `Mutex`, `ConditionVariable`, `Monitor`, `Concurrent::*` gems.
- A thread with an unhandled exception normally reports it and dies; `Thread#abort_on_exception` and `Thread.report_on_exception` change that. Join and re-raise (`thread.value`) so the failure is not lost.
- `Thread#kill` and `Thread#raise` are asynchronous and can leave state inconsistent; prefer cooperative cancellation (a flag, a queue, a timeout).
- Threads inherit the process; an unreaped thread or child keeps shutdown hanging.

## Fibers

```ruby
fiber = Fiber.new do |first|
  second = Fiber.yield(first + 1)
  second * 2
end
fiber.resume(1)  # => 2
fiber.resume(10) # => 20
```

- Fibers are cooperative, stackful coroutines owned by a thread.
- `Fiber::Scheduler` lets a library (for example an async framework) intercept blocking I/O and resume other fibers while one waits. Without a scheduler, a blocking call blocks the whole thread.
- Fiber storage (`Fiber#storage`) is inherited in specific ways; do not use it as a global.
- A fiber that never yields never lets another run on the same thread.

## Ractors

```ruby
port = Ractor::Port.new
r = Ractor.new(port) do |out|
  out << compute
end
value = port.receive
r.join
```

- Ractors run in parallel with isolated heaps. Communication is by messages through ports/queues, or by shareable objects.
- A shareable object is deeply frozen or a special object (Class, Module, some internals). `Ractor.make_shareable(obj)` freezes it.
- Ruby 4.0 introduced `Ractor::Port`, `Ractor#join`, `Ractor#value`, `Ractor.shareable_proc` and `default_port`, and removed `Ractor.yield`, `Ractor#take`, `close_incoming` and `close_outgoing`.
- The feature is experimental. Do not design a production architecture around it without stating that.

## Processes

- `fork` (Unix), `Process.spawn`, `Process.wait`, `IO.popen`, `Open3.capture3`.
- Copy-on-write favours preloading before fork; GC and object mutation break sharing.
- Prefer a supervisor/container init to `Process.daemon`.
- Reap children; a zombie is an unreaped exit status.

## Shared state rules

- Prefer immutable data, then `Queue`, then locks.
- Keep lock scope small and never call untrusted code while holding a lock.
- Establish a consistent lock order to avoid deadlock; use timeouts in diagnostic builds.
- Do not assume the GVL protects a check-then-act sequence.
- Make shutdown explicit: signal the intent, drain the queue, join with a timeout, then force only as a last resort.

## Verification

- Reproduce with the intended concurrency level; run the suite repeatedly and with a random seed.
- Check `Thread.list` and backtraces on a hang.
- Record whether the platform is MRI/JRuby/TruffleRuby; the answers differ.
- For Ractors, run with warnings enabled (`-W`) and read the exact isolation error.

## Anti-patterns

- Spawning an unbounded thread per request.
- Sharing a mutable global or class variable across threads.
- Using `sleep` as synchronisation.
- `Thread#kill` to stop work that owns a file or transaction.
- Assuming Ractors are a drop-in replacement for threads.
- Blocking inside a fiber reactor.
