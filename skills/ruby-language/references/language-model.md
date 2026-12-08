# Ruby object model

## When to load this reference

Load this when method lookup, module composition, singleton behaviour or value-object design is the question.

## Everything is an object

- Every value is an instance of a class; `BasicObject` is the root, `Object` includes `Kernel`.
- Classes are objects (`Class < Module < Object`), so they can receive methods, be passed around and be extended.
- `self` is the implicit receiver. At top level it is `main`, an instance of `Object`.

```ruby
1.class          # => Integer
Integer.class    # => Class
Integer.superclass # => Numeric
```

## Method lookup order

For `receiver.name`:

1. The receiver's singleton class (methods defined with `def receiver.name`, `extend`, or `class << receiver`).
2. Modules `prepend`ed to the class, most recent first.
3. The class itself.
4. Modules `include`d, in reverse inclusion order.
5. The superclass and its prepended/included modules.
6. `Object`, `Kernel`, `BasicObject`.
7. `method_missing` (private, on `BasicObject`).

`Module#ancestors` prints the chain; use it instead of guessing.

```ruby
module A; def who = "A"; end
module B; def who = "B"; end
class C
  include A
  include B
end
C.ancestors # => [C, B, A, Object, Kernel, BasicObject]
C.new.who   # => "B"
```

`prepend` puts the module before the class, which lets it wrap the original and call `super`:

```ruby
module Loud
  def greet = super.upcase
end
class Person
  prepend Loud
  def greet = "hello"
end
Person.new.greet # => "HELLO"
```

## Modules and mixins

| Operation | Effect | Use for |
|---|---|---|
| `include M` | Adds `M` to instance lookup | Shared instance behaviour |
| `extend M` | Adds `M` to the receiver's singleton class | Class-level or per-object behaviour |
| `prepend M` | Inserts `M` before the class | Wrapping with `super` |
| `module_function` | Copies a method as a private instance method and a module method | Utility namespaces |
| `refine` + `using` | Lexically scoped override | Avoiding global monkey patches |

Hooks: `included`, `extended`, `prepended` receive the extending object. `Class#inherited` fires on subclassing. Use hooks to register or configure, not to hide required arguments.

`Enumerable` needs `each`; `Comparable` needs `<=>`. Both are preferable to reimplementing sorting or comparison.

## Value objects

- `Struct.new` is mutable and positional; keyword_init is available.
- `Data.define` (Ruby 3.2+) creates immutable value objects with value equality and keyword/positional constructors. Prefer it for records that should not change after construction.
- When defining your own value type, define `==`, `eql?` and `hash` consistently if instances are hash keys or set members.

```ruby
Point = Data.define(:x, :y)
a = Point.new(x: 1, y: 2)
b = Point.new(x: 1, y: 2)
a == b      # => true
a.frozen?   # => true
```

## Visibility

- `public`, `protected` and `private` affect explicit receivers. `protected` allows calls from another instance of the same family; `private` does not allow an explicit receiver (except setters and some literals).
- `send` bypasses visibility; `public_send` does not.
- Visibility is part of the API. Do not use `send` to reach into another object's internals without a documented reason.

## Singleton behaviour

```ruby
obj = Object.new
def obj.special = "only this object"
class << obj
  def another = "also only this object"
end
obj.extend(SomeModule)
```

Singletons are the mechanism behind `extend`, class methods and per-object overrides. They are also a common source of surprising lookup; inspect `obj.singleton_class.ancestors` when in doubt.

## Review checklist

- Is the module cohesive, or a bag of helpers with hidden instance-variable contracts?
- Is `include` order intentional and documented where it matters?
- Is `method_missing` paired with `respond_to_missing?`?
- Does a value object define equality and hashing consistently?
- Is `send` used on untrusted method names?
- Would a plain class, `Struct` or `Data` be clearer than metaprogramming?
