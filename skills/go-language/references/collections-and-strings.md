# Slices, maps, strings and runes

## When to load this reference

Load this when a slice is unexpectedly mutated, a map write panics, iteration order is nondeterministic, string indexing returns the wrong character, or allocation behaviour matters in a hot path.

## 1. Slices

A slice is a three-word descriptor: pointer, length and capacity, over an underlying array.

| Operation | Effect |
|---|---|
| `s[i]` | Element access; panics if `i` is out of range |
| `s[a:b]` | New descriptor sharing the same array; capacity extends to the end of the original |
| `s[a:b:c]` | Full slice expression: caps capacity at `c`, limiting append aliasing |
| `append(s, x...)` | May write in place or allocate; returns the new slice |
| `copy(dst, src)` | Copies `min(len(dst), len(src))` elements |
| `len(s)` / `cap(s)` | Length and capacity; both zero for a nil slice |

Rules:

- Passing or assigning a slice does not copy its elements. Mutating an element mutates the shared backing array.
- `append` may reuse spare capacity, so two slices derived from the same array can overwrite each other. Use `slices.Clone` or a full slice expression when ownership matters.
- The zero value is a nil slice, which is usable with `len`, `cap`, `append`, `range` and `copy`.
- `make([]T, 0, n)` preallocates capacity without setting length; `make([]T, n)` sets both.
- Delete from a slice with `slices.Delete` (Go 1.21+) or the classic append trick; zero removed elements if they hold pointers and the slice is long-lived.
- Returning a sub-slice of a large buffer retains the whole buffer. Clone the needed region before returning it.

## 2. Maps

- A map is a reference to a hash table. Passing it shares the table.
- A nil map can be read, ranged and queried with comma-ok, but writing to it panics. Initialise with `make(map[K]V)` or a literal.
- Lookup returns the zero value for a missing key. Use `v, ok := m[k]` to distinguish missing from zero.
- `delete(m, k)` is safe even when the key is absent.
- Iteration order is unspecified and deliberately randomised. Sort keys or use an ordered structure when output must be stable.
- Keys must be comparable: booleans, numbers, strings, pointers, channels, interfaces with comparable dynamic values, arrays and structs of comparable fields. Slices, maps and functions cannot be keys.
- Concurrent reads and writes are a data race and usually a `fatal error: concurrent map writes`. Protect with a mutex, partition by key, or use `sync.Map` only for its documented access patterns.
- `maps.Clone`, `maps.Copy` and `maps.Equal` are available from Go 1.21+ in the standard library. Iterator-based helpers built on `maps.Keys` or `slices.Sorted` depend on later language and library versions; verify the installed version.

## 3. Strings and runes

A Go string is an immutable sequence of bytes, conventionally UTF-8 but not guaranteed valid.

| Expression | Meaning |
|---|---|
| `len(s)` | Number of bytes, not characters |
| `s[i]` | Byte at index `i`; taking its address is illegal |
| `for i, r := range s` | `i` is the byte offset of the rune; `r` is the decoded rune |
| `[]rune(s)` | Decodes to runes, allocating |
| `[]byte(s)` | Copies the bytes, allocating |
| `utf8.RuneCountInString(s)` | Number of runes |
| `utf8.ValidString(s)` | Whether the bytes are valid UTF-8 |

Rules:

- Invalid UTF-8 bytes decode to U+FFFD and consume one byte per invalid byte in a `range`.
- Byte indexing is correct for ASCII and for byte-oriented protocols. It is wrong for character positions in general text.
- Do not assume one rune equals one user-perceived character; grapheme clusters, combining marks and emoji sequences need a Unicode segmentation library.
- Equality is byte equality. Normalisation (NFC/NFD) and case folding need `golang.org/x/text`; the standard library does not provide full Unicode collation.
- `strings.Builder` avoids repeated allocation when concatenating in a loop. `strings.Join` is clearer for a known slice.
- `strings.Cut` and `bytes.Cut` (Go 1.18+) replace many `Index` + slicing patterns. Go 1.27 adds `CutLast` for the last separator.

## 4. Determinism and output

- Sort map keys before printing or serialising; `encoding/json` does sort map keys, but hand-written output and most other encoders do not.
- Use `slices.Sort` / `slices.SortFunc` (Go 1.21+) for typed sorting; `sort.Slice` still works but is less type-safe.
- Floating-point formatting, timestamps and random iteration all affect reproducibility. Fix the seed and the format when a test compares output.
- When building large output, estimate capacity and use `Builder.Grow` or `make([]byte, 0, n)` to reduce reallocation.

## 5. Testing checklist

- Nil slice and nil map behaviour is covered.
- A test mutates one slice and asserts the other is unchanged when ownership was intended.
- Map output is sorted or compared with `maps.Equal`, not by iteration order.
- Non-ASCII input covers multi-byte runes, invalid UTF-8 and combining characters.
- A benchmark uses `B.Loop` (Go 1.24+) or a valid `b.N` loop and reports allocations with `-benchmem`.

## Sources

- Go specification, go1.27: slice types, map types, string types and `range` over strings. Accessed 2026-12-08. https://go.dev/ref/spec
- Effective Go: slices, maps, append and string iteration. Accessed 2026-12-08. https://go.dev/doc/effective_go
- Go 1.21 release notes: `slices` and `maps` standard-library packages. Accessed 2026-12-08. https://go.dev/doc/go1.21
- Go 1.27 release notes: `strings.CutLast` and `bytes.CutLast`. Accessed 2026-12-08. https://go.dev/doc/go1.27
- `slices`, `maps`, `strings`, `bytes` and `unicode/utf8` package documentation. Accessed 2026-12-08. https://pkg.go.dev/
