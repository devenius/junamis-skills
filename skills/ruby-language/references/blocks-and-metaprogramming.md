# Blocks, procs, lambdas and metaprogramming

## When to load this reference

Load this when the task involves `yield`, `&block`, `Proc`, `lambda`, enumerators, DSL design, `method_missing`, `define_method` or dynamic dispatch.

## Block semantics

A block is not an object; it is captured by a method and can be materialised as a `Proc`.

```ruby
def each_pair
  return enum_for(:each_pair) unless block_given?
  yield :a, 1
  yield :b, 2
end

each_pair { |key, value| p [key, value] }
each_pair.to_a # => [[:a, 1], [:b, 2]]
```

- `yield` calls the block; `block_given?` tests for it.
- `&block` captures it; `block.call(...)` invokes it; passing `&:sym` converts a symbol to a proc.
- `{}` binds to the nearest call, `do...end` to the outer call. Parenthesise when mixing.
- A method may accept at most one block.
- Ruby 3.4 added `it` as an implicit single parameter; `_1`, `_2` remain available.

## Proc, lambda and method

| Form | Created by | Arity | `return` | `break` |
|---|---|---|---|---|
| Proc | `proc {}`, `Proc.new {}` | Lenient | Returns from the method where the block was defined | Can raise `LocalJumpError` or stop the yielding method |
| Lambda | `lambda {}`, `-> {}` | Strict | Returns from the lambda | Returns from the lambda |
| Method | `method(:name)`, `obj.method(:m)` | Strict | Returns from the method | n/a |
| Block | implicit | Lenient | Returns from the yielding method | Stops the yielding method |

```ruby
def with_proc
  p = proc { return :from_proc }
  p.call
  :after_proc # not reached
end

def with_lambda
  l = -> { return :from_lambda }
  l.call
  :after_lambda # reached
end
```

Prefer a lambda when you want method-like argument checking and local `return`.

## Enumerators

- `Enumerator` wraps an iteration and supports `next`, `peek`, `rewind`, lazy chains and external iteration.
- Return `enum_for(:method, *args)` when no block is given; this makes your method composable with `map`, `each_slice`, `lazy`, and so on.
- `Enumerator::Lazy` avoids building intermediate arrays for large or infinite sequences.

## Metaprogramming boundaries

Use metaprogramming when it removes real repetition across many call sites or implements a framework boundary. Do not use it to make a one-off method shorter.

Acceptable:

```ruby
class Config
  %i[host port user].each do |name|
    define_method(name) { @values.fetch(name) }
  end
end
```

```ruby
class QuerySet
  def method_missing(name, *args, &block)
    if name.to_s.start_with?("find_by_")
      find_by(name.to_s.delete_prefix("find_by_"), *args)
    else
      super
    end
  end

  def respond_to_missing?(name, include_private = false)
    name.to_s.start_with?("find_by_") || super
  end
end
```

Risky:

- `eval` or `class_eval` with interpolated user input.
- `method_missing` without `respond_to_missing?` or without calling `super`.
- `send` with a method name derived from request parameters.
- `instance_variable_get`/`set` to reach into another object's state.
- Global monkey patches in libraries; use refinements or a dedicated module.
- `define_method` closures that capture loop variables unexpectedly (Ruby block scope usually does what you want, but verify).

## Dynamic dispatch safety

- Whitelist method names against a known set; never pass raw input to `send`.
- Prefer `public_send` so private methods stay private.
- Keep a non-metaprogramming fallback path and test it.
- Raise a clear `NoMethodError`/`ArgumentError` for unknown names rather than returning `nil` silently.

## Testing the dynamic layer

- Test the generated or dispatched method as public behaviour.
- Test the missing case (`respond_to?` false, `NoMethodError`).
- Test with an object that does not respond, to catch leaked assumptions.
- Prefer a small explicit interface when the metaprogramming grows branches.

## Review checklist

- Is `super` called in `method_missing` and `respond_to_missing?`?
- Is the block's `return`/`break` behaviour intentional?
- Does the method return an `Enumerator` without a block?
- Is `eval` receiving only trusted, static strings?
- Would an explicit method be clearer?
