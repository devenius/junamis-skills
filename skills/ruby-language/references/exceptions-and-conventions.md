# Exceptions, frozen strings and conventions

## When to load this reference

Load this when error handling, `ensure`/`retry`, string mutability or idiomatic style is the question.

## Exception hierarchy

```
Exception
├── NoMemoryError
├── ScriptError
│   ├── LoadError
│   ├── NotImplementedError
│   └── SyntaxError
├── SecurityError
├── SignalException
│   └── Interrupt
├── StandardError          # rescue this by default
│   ├── ArgumentError
│   ├── TypeError
│   ├── NameError
│   │   └── NoMethodError
│   ├── RangeError
│   ├── IOError
│   ├── FrozenError
│   ├── KeyError
│   ├── IndexError
│   ├── ZeroDivisionError
│   └── RuntimeError
├── SystemExit
├── SystemStackError
└── fatal
```

Rescuing `Exception` also catches `Interrupt`, `SignalException`, `SystemExit` and `NoMemoryError`. Rescue `StandardError` or a specific subclass unless you are at a boundary that logs and re-raises.

## begin / rescue / else / ensure

```ruby
def fetch(url)
  response = client.get(url)
  response.body
rescue Net::OpenTimeout, Net::ReadTimeout => e
  logger.warn("timeout: #{e.class}")
  raise
rescue ClientError => e
  raise FetchError, "cannot fetch #{url}", cause: e
else
  # runs only when no exception was raised
ensure
  # always runs: cleanup that must not swallow the exception
  client.close
end
```

Rules:

- `rescue` clauses are tested in order; put specific classes before general ones.
- `else` keeps the success path outside the protected block, so its own errors are not caught by the same rescue.
- `ensure` runs on normal return, `return`, `break` and exception. A `return` or `break` inside `ensure` discards the in-flight exception; avoid control flow there.
- Bare `raise` inside a rescue re-raises the current exception (`$!`) with its backtrace.
- `raise MyError, cause: original` preserves the chain; Ruby sets `cause` automatically when raising inside a rescue.
- `retry` restarts the `begin` block. Always bound attempts and add backoff; never retry non-idempotent side effects blindly.

## Custom errors

```ruby
module Billing
  class Error < StandardError; end
  class InvalidAmount < Error; end
  class Declined < Error
    attr_reader :code
    def initialize(code)
      @code = code
      super("declined: #{code}")
    end
  end
end
```

- Namespace errors under the domain (`Billing::Error`).
- Give a base class per domain so callers can rescue the family.
- Add structured data as readers rather than parsing the message.
- Do not subclass `Exception` for application errors.

## Frozen strings

```ruby
# frozen_string_literal: true

name = "ruby"          # frozen
mutable = +"ruby"      # unfrozen copy
mutable << "!"        # => "ruby!"

interned = -"ruby"     # deduplicated frozen string
```

- Add the magic comment at the top of files whose literals are not mutated. It reduces allocations and prevents accidental mutation.
- Ruby 3.4+ warns on mutating a literal in a file without the comment (`-W:deprecated`), and `--disable-frozen-string-literal` restores the old behaviour during migration.
- Use `+""`/`String.new` when building a string incrementally.
- Symbols are not strings; `to_sym`/`to_s` convert. Since Ruby 2.2 symbols are garbage-collected, but unbounded `to_sym` on user input is still a memory risk.
- Hash keys that are strings are frozen/copied by Ruby when inserted; do not rely on mutating a key after insertion.

## Conventions that prevent bugs

- Use `==` for value comparison and `equal?` for identity; define `eql?`/`hash` for hash keys.
- Prefer `nil` checks with `&.` or explicit branches; do not rescue `NoMethodError` to handle `nil`.
- Use `fetch` when a missing key is an error, `dig` for nested optional data, and `[]` when `nil` is acceptable.
- Prefer `attr_reader` over exposing instance variables; use `private` for internals.
- Use `Comparable`/`Enumerable` instead of reimplementing sorting or iteration.
- Keep `#initialize` free of I/O and heavy work; use factory methods.
- Use keyword arguments for booleans and anything with more than two or three positional parameters.
- Prefer `format`/`%` or interpolated strings deliberately; never build SQL or shell with interpolation.
- `tap` for debugging chains, `then` for transforms.

## Anti-patterns

- `rescue => e; nil` (silently swallowing errors).
- `rescue Exception`.
- Using exceptions for expected control flow (`raise` to break a loop).
- Mutating a shared constant or literal.
- Monkey-patching core classes in a library.
- `eval` on data.
- `method_missing` without `respond_to_missing?`.
