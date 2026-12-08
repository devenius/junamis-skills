# MRI runtime model

## When to load this reference

Load this when you need to explain what the interpreter does: bytecode execution, object representation, the GVL or the native-extension boundary.

## The VM

- MRI (CRuby) compiles source to instruction sequences (ISeq) and runs them on a stack-based bytecode VM (YARV). Prism is the default parser since Ruby 3.4; bytecode execution is separate from parsing.
- `RubyVM::InstructionSequence.compile_file` and `.disasm` expose the bytecode for inspection. This is an MRI-specific debugging aid, not portable Ruby.
- Methods, blocks and `rescue`/`ensure` sections become ISeqs with their own local tables and catch tables.
- A `TracePoint` can observe line, call, return, raise and other events; it has overhead and is for diagnosis, not production hot paths.

## Object representation

- Ruby values are `VALUE` words. Small integers, `nil`, `true`, `false`, floats (flonum) and some symbols are immediates encoded in the word; other objects are heap pointers to `RBasic`/`RObject` structures.
- Heap objects live in pages grouped by size pool. The GC marks live objects, sweeps dead ones and can compact pages.
- Instance variables are stored per object (with optimisations for common shapes). Large collections and strings keep their payload separately.
- `object_id` is not a memory address and its allocation is GC-aware; do not use it as a stable external identifier.

## The GVL

The global VM lock (GVL, also called the GIL) allows only one thread to execute Ruby bytecode at a time in MRI.

- Threads still interleave: the VM switches at defined points (timer interrupts, blocking operations, explicit yields).
- Blocking I/O releases the GVL, so threads overlap waiting on sockets, files or database calls.
- Many C extensions release the GVL around native work; a badly written extension that holds it blocks everything.
- The GVL does **not** make compound operations atomic. `@count += 1` is read-modify-write and can race across threads.
- CPU parallelism in MRI comes from processes (or the experimental Ractor), not threads.

## C extension boundary

- Extensions are built by `extconf.rb` using `mkmf`, which generates a `Makefile`; the result is a shared object (`.so` on Linux, `.bundle` on macOS, `.dll` on Windows) linked against the Ruby ABI.
- `rb_define_method`, `rb_define_class`, `rb_yield`, `rb_funcall` and the `TypedData` API connect C to Ruby.
- The GC must be told about references held only in C: use `rb_gc_mark`, TypedData with a mark function, or keep values on the Ruby stack. Forgetting this causes use-after-free.
- Use `rb_thread_call_without_gvl` for long native work that does not touch Ruby objects, and `rb_thread_call_with_gvl` when returning to Ruby. Ruby 4.0 changed `rb_thread_call_with_gvl` to work with or without the GVL.
- Extensions are ABI-specific. After a Ruby upgrade, reinstall them (`bundle pristine`, `gem pristine --all`).
- `rb_protect` handles Ruby exceptions inside C code.

## Process model

- `fork` duplicates the process (copy-on-write memory); `spawn`/`exec` starts a new one.
- Servers such as Puma in cluster mode preload the app and fork workers for CPU parallelism; each worker still has one GVL.
- `Process.wait`, `IO.popen`, `Open3` and `Process.spawn` manage children. Always reap children and close pipes.
- `Process.daemon` detaches; prefer a process manager or container init instead.

## Checklist

- Is the observed limit really the GVL, or an application lock or I/O bottleneck?
- Is shared state protected by a lock or made immutable?
- Does a native extension hold the GVL during long work?
- Are extension objects marked correctly?
- Is a benchmark comparing the same process model?
