# Spans, pooling and strings

## Span and Memory

`Span<T>` and `ReadOnlySpan<T>` are stack-only views over contiguous memory (array, stackalloc, string, native). They allocate nothing themselves and support slicing without copying.

Rules:

- `Span<T>` cannot be stored in a heap object (only in a `ref struct`), cross `await`, or be captured by an iterator or lambda.
- `Memory<T>` is heap-storable and usable in async code; get a `Span<T>` from it for synchronous work.
- Synchronous API: prefer `Span<T>`; read-only: `ReadOnlySpan<T>`.
- The owner/consumer/lease model applies: a span does not extend the buffer's lifetime. Do not keep using memory after returning a rented buffer or after a method's lease ends.
- `stackalloc` for small, bounded buffers only; large stack buffers overflow the stack.

```csharp
ReadOnlySpan<char> span = text.AsSpan();
while (!span.IsEmpty)
{
    int comma = span.IndexOf(',');
    ReadOnlySpan<char> part = comma < 0 ? span : span[..comma];
    Process(part);
    span = comma < 0 ? default : span[(comma + 1)..];
}
```

C# 14 adds implicit conversions between span types and from arrays, which makes APIs more natural; it does not change the lifetime rules.

## ArrayPool

`ArrayPool<T>.Shared` recycles arrays to relieve GC pressure.

```csharp
byte[] buffer = ArrayPool<byte>.Shared.Rent(minimumLength);
try
{
    // buffer.Length >= minimumLength
    int read = stream.Read(buffer, 0, buffer.Length);
    Consume(buffer.AsSpan(0, read));
}
finally
{
    ArrayPool<byte>.Shared.Return(buffer, clearArray: false);
}
```

Rules:

- Return exactly once, in `finally`.
- The rented array may be larger than requested; never assume its length equals the request.
- Clear sensitive data (`clearArray: true` or explicit wipe) before returning.
- Never use after return, and never return an array you did not rent.
- A custom pool (`ArrayPool<T>.Create`) can be useful for a bounded server; the shared pool is the default.
- Pooling adds complexity; do it only when the allocation is measured as significant.

## StringBuilder and strings

- Strings are immutable; each concatenation in a loop allocates.
- `StringBuilder` for many pieces; give it an initial capacity when the size is known.
- `string.Create` for a span-based build without intermediates.
- `string.Join`, interpolation handlers and `StringBuilder.AppendJoin` avoid intermediate strings.
- `AsSpan`/`AsMemory` avoid substring allocations in parsing.
- `string.Intern` holds strings forever; avoid it for dynamic data.
- Culture matters: use `StringComparison.Ordinal` for protocol data and a culture-aware comparison only for user-facing text.

## Struct versus class

| Use a struct when | Use a class when |
|---|---|
| Small (roughly a few fields), short-lived, value semantics | Identity matters, it is large, or inheritance is needed |
| It avoids a measured allocation | It would be copied often or boxed |
| It is immutable (`readonly struct`) | Mutation is shared across consumers |

Watch for: copying on every call, boxing into interfaces, defensive copies of mutable fields in `readonly` members, and large structs passed by value. Use `in` for large read-only structs, but measure.

## Where to stop

A span or pool change should be justified by an allocation trace and re-measured. Legibility and safety outrank a micro-optimisation that is not on the hot path.
