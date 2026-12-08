---
name: ruby-language
description: "Use when Ruby code itself is the question: object model and method lookup, modules and mixins, blocks/procs/lambdas, metaprogramming boundaries, pattern matching, exception handling, frozen strings, and version-gated syntax. A capability of the ruby family; pair it with ruby-tooling or ruby-runtime only when dependency resolution or execution behaviour is also involved."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ruby
  category: languages
  kind: capability
---

# Ruby language

## Purpose and activation

This capability owns Ruby's semantics as a language: how objects find methods, how modules compose, how blocks become callable objects, when metaprogramming is justified, how exceptions and `ensure` behave, how string mutability works, and which syntax is available at the installed version.

Use it to design or review Ruby code so that behaviour is explicit, dispatch is predictable and version-dependent features are gated on discovery.

Activate when:

- method lookup, `include`/`prepend`/`extend` or singleton-class behaviour is surprising;
- a block, proc or lambda returns, breaks or validates arguments differently than expected;
- a DSL, `method_missing` or `define_method` layer is being designed or reviewed;
- exception handling, retries or `ensure` may be hiding a failure;
- pattern matching or another newer syntax is proposed;
- frozen-string or literal-mutation behaviour matters;
- a review must separate a language guarantee from a framework or runtime assumption.

## When not to use

- **Bundler, gems, RSpec/Minitest, Rake or RuboCop:** use `ruby-tooling`.
- **Threads, GVL, fibers, ractors, GC, YJIT, native extensions or profiling:** use `ruby-runtime`.
- **Rails conventions, Active Record, autoloading or controllers:** use `rails` or `rails-*`.
- **A general refactor, review or debugging method:** use `software-engineering` or its capabilities.
- **Test strategy across levels:** use `testing`; this capability covers the language-level test seams.
- **A security review of untrusted input or secrets:** pair with `security` or `security-*`; do not substitute language style for a threat model.

## Project discovery

Before changing semantics, establish:

| Area | Evidence |
|---|---|
| Version | `ruby -v`; `.ruby-version`; Gemfile `ruby`; gemspec `required_ruby_version`. |
| Engine | `RUBY_ENGINE`; JRuby and TruffleRuby differ in edge behaviour and available features. |
| Style | `.rubocop.yml` (`TargetRubyVersion`), existing conventions, `# frozen_string_literal` usage, RSpec vs Minitest. |
| Object graph | Where classes, modules, concerns and refinements live; autoloading; monkey patches in initializers. |
| Dependencies | Whether a gem already provides the DSL or behaviour before writing metaprogramming. |
| Acceptance | The failing example, the public behaviour, and the version on which it must work. |

Version note: at authoring time (2026-12-08) Ruby 4.0.10 is current and 3.4.13 remains supported. Syntax gates are real: `it` (3.4), Prism as default parser (3.4), `Data` (3.2), endless methods (3.0), hash shorthand (3.1), pattern matching (2.7, extended later), `Set` as a core class (4.0). Always verify a feature against `RUBY_VERSION` before recommending it.

## Workflow

1. **State the behaviour.** Describe the observable contract, not the mechanism: "`find` returns the first matching record or `nil` and never mutates the collection".
2. **Discover version and conventions.** Read the pin and the style config. Note the engine.
3. **Classify the question.** Object model, block semantics, module composition, metaprogramming, exceptions, pattern matching, string mutability or version gate.
4. **Prefer the plain construct.** Use a class, module, method or `Struct`/`Data` before a DSL. Metaprogramming is justified when it removes repetition across many call sites or implements a framework boundary.
5. **Make dispatch explicit.** Keep public APIs intentional; avoid `method_missing` without `respond_to_missing?`.
6. **Handle failure deliberately.** Rescue specific classes, preserve the cause, and use `ensure` only for cleanup that cannot mask the original exception.
7. **Verify.** Run the project's tests, add a regression example, and check the behaviour on the oldest supported version when the syntax is gated.
8. **Report.** State the version, the chosen construct, the tradeoff and what was not verified.

## Correctness, security and operations

### Object model and modules

- Every value is an object; classes and modules are themselves objects. Method lookup walks the singleton class, then included modules in reverse inclusion order, then the superclass chain, then `Object`/`Kernel`/`BasicObject`.
- `include` adds instance methods; `extend` adds them to the receiver's singleton class; `prepend` inserts ahead of the class and is the right tool to wrap an existing method while keeping `super` working.
- `Module#ancestors` is the ground truth for lookup order. Prefer reading it over reasoning from source order.
- Use modules for shared behaviour, not as a bag of unrelated helpers. A module that depends on instance variables it does not define is an implicit contract; document it or use `Data`/`Struct`.
- Refinements (`refine`/`using`) are lexically scoped and avoid global monkey patches, but they surprise readers and interact poorly across files. Use them deliberately.

### Blocks, procs and lambdas

| Form | Arity | `return` | `break` |
|---|---|---|---|
| Block (`yield`) | Lenient | Returns from the enclosing method | Stops the yielding method |
| `Proc.new` / `proc` | Lenient | Returns from the enclosing method | Raises or stops depending on context |
| `lambda` / `->` | Strict | Returns from the lambda | Returns from the lambda |
| Method object (`method(:m)`) | Strict | Returns from the method | n/a |

- `{}` binds tighter than `do...end`; this changes which call receives the block.
- Capture with `&block`, call with `block.call` or `yield`, and check `block_given?` rather than rescuing a missing-block error.
- `Symbol#to_proc` (`&:upcase`) is idiomatic for a single call; a block is clearer for anything with arguments or conditions.
- Return an `Enumerator` when no block is given (`return enum_for(:each) unless block_given?`).
- Do not use `return` inside a proc passed to another method unless you intend to leave that method.

### Metaprogramming boundaries

- Prefer `define_method`, `attr_reader` and modules over `class_eval` with strings.
- `method_missing` must be paired with `respond_to_missing?`, or `respond_to?` lies to callers and to frameworks.
- Use `public_send` when the method name comes from data; `send` bypasses visibility and is a privilege escalation in disguise.
- Avoid `eval`, `instance_eval` and `class_eval` on untrusted strings. Prefer explicit dispatch tables.
- Keep dynamic behaviour testable: expose the generated methods, document the contract and test both the happy path and a missing-method path.

### Exceptions

- Rescue the narrowest class. `StandardError` is the usual root; `Exception` also catches `Interrupt`, `SignalException`, `SystemExit` and `NoMemoryError`.
- Preserve context: `raise` re-raises, `raise MyError, "msg"` sets the cause automatically inside a rescue, and `raise MyError, cause: original` is explicit.
- `ensure` always runs, including on `return` and on exception. A bare `return` or `break` inside `ensure` can swallow the exception; avoid it.
- `retry` re-enters the `begin` block. Always bound retries and add delay/backoff; never retry non-idempotent work blindly.
- `else` runs only when no exception was raised; use it to keep the success path out of the `begin`.
- Do not use exceptions for ordinary control flow.

### Frozen strings and conventions

- Add `# frozen_string_literal: true` to files whose literals must not mutate. It makes literals frozen and shared, reducing allocations.
- In Ruby 3.4+ mutating a literal in a file without the comment emits a deprecation warning (enable with `-W:deprecated`); `--disable-frozen-string-literal` restores the old behaviour for a transition.
- `String#-@` returns a deduplicated frozen string; `+@` returns a mutable copy. Use `+""` or `String.new` when you intend to mutate.
- Prefer `# nil?`-safe code, `Comparable`/`Enumerable` for value types, and consistent `#==`, `#eql?` and `#hash` when objects are used as hash keys.

### Pattern matching and version gates

- `case/in` matches arrays, hashes and objects implementing `deconstruct`/`deconstruct_keys`; `=>` binds without branching; the pin operator `^` matches an existing value.
- Guards (`in ... if ...`) and alternatives (`in Integer | Float`) keep patterns readable.
- Use exhaustive matching only when the value space is closed and a `NoMatchingPatternError` is a useful failure.
- Version-gate every newer construct: check `RUBY_VERSION` and the project's minimum before using it in a library or gem.

Version-dependent advice: `it` (3.4), Prism parser (3.4), `Data` (3.2), hash shorthand (3.1), endless method definitions (3.0), rightward assignment (3.0), pattern matching (2.7+), `Set`/`Pathname` core (4.0), `*nil` no longer calling `nil.to_a` (4.0). Confirm on the installed version.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Wrong method resolved | A mixin overrides a class method unexpectedly | Print `ancestors`; reorder `include`/`prepend`; avoid duplicate method names |
| Block returns from the caller | `return` inside a proc | Use a lambda, or restructure to avoid non-local return |
| Arity not enforced | A proc accepts too few/many arguments | Use a lambda or validate explicitly |
| `method_missing` hides typos | Undefined methods silently "work" | Add `respond_to_missing?`; raise `NoMethodError` for unknown names |
| `rescue Exception` swallows shutdown | Interrupt/Ctrl-C ignored | Rescue `StandardError`; re-raise system exceptions |
| `ensure` masks an error | The original exception disappears | Remove control flow from `ensure`; log and re-raise |
| Unbounded retry | Loop never terminates | Cap attempts; add backoff; surface the final error |
| Frozen string mutation | `FrozenError` or deprecation warning | Duplicate the string, or remove the freeze intentionally |
| Syntax works locally, not in CI | Newer Ruby than the CI pin | Gate on version or rewrite; do not assume the local interpreter |

When a version, parser or dependency is unavailable, stop and report the blocker with the exact command and error. Do not claim a test or parse succeeded when it did not run.

## Verification and completion criteria

```bash
ruby -v
ruby -c path/to/file.rb
bundle exec ruby -e 'p RUBY_VERSION'
# run the project suite; use whichever exists
bundle exec rspec
bundle exec rake test
bundle exec rubocop path/to/file.rb
```

Add a focused regression example for every semantic change. For version-gated syntax, at least parse it with the oldest supported interpreter declared in CI or the gemspec, or state that you could not.

Complete when:

- the version, engine and relevant style constraint are recorded;
- the construct is the simplest that expresses the contract;
- dispatch, block semantics and exception boundaries are explicit;
- a regression test or example demonstrates the change;
- version-gated syntax is justified against the project's minimum;
- remaining risk and unverified versions are listed.

## Related first-party skills

- `ruby` — family entry when the task also spans dependencies or runtime.
- `ruby-tooling` — when the language change needs a gem, test runner or lint configuration.
- `ruby-runtime` — when the behaviour depends on the GVL, fibers, GC or JIT rather than semantics.
- `software-engineering`, `software-engineering-code-review` — general change and review discipline.
- `testing-unit` — unit-test structure beyond the Ruby runner.
- `rails`, `rails-architecture` — when the question is really Rails convention rather than Ruby.

## External recommendations

None. Ruby's official documentation and the project's own conventions are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Ruby 4.0 documentation: core classes, language reference and exceptions. Accessed 2026-12-08. https://docs.ruby-lang.org/en/4.0/
- Ruby 4.0.0 release notes: language changes, `Set`/`Pathname` core, `Ruby` module, `Ractor::Port`. Posted 2025-12-25. Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2025/12/25/ruby-4-0-0-released/
- Ruby 3.4.0 release notes: `it`, Prism default, frozen-string deprecation, keyword/index changes. Posted 2024-12-25. Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2024/12/25/ruby-3-4-0-released/
- Ruby maintenance branches for supported-version context. Accessed 2026-12-08. https://www.ruby-lang.org/en/downloads/branches/

## Reference map

| File | Load when |
|---|---|
| [Language model](references/language-model.md) | Method lookup, module composition, singleton classes and value objects |
| [Blocks and metaprogramming](references/blocks-and-metaprogramming.md) | Proc/lambda semantics, enumerators, DSL and dynamic dispatch design |
| [Exceptions and conventions](references/exceptions-and-conventions.md) | Error hierarchies, `ensure`/`retry`, frozen strings and idiomatic style |
| [Version gates](references/version-gates.md) | Checking whether a syntax or core-class feature exists on the installed Ruby |
| [Sources](references/sources.md) | Dating a version-dependent statement or recording what was checked |
