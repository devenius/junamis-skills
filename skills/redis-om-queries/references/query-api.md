# Query API across implementations

## When to load this reference

Load when translating an access path into a concrete query in Node, Python, .NET or Spring, or when an operator behaves differently from expectation.

Exact method names change between releases. Confirm against the installed package; anything below marked "verify" must be checked.

## Python (`redis-om` 1.2.0)

Expressions are Django-like and compose with operators:

```python
from redis_om import NotFoundError

# equality and ranges
q = (Product.find(Product.category == "books")
     & (Product.price >= 10)
     & (Product.price < 50))

# alternatives, negation, prefix/contains, "in"
q2 = Product.find((Product.status == "active") | (Product.status == "draft"))
q3 = Product.find(~(Product.status == "archived"))
q4 = Product.find(Product.name % "redis")      # LIKE / wildcard
q5 = Product.find(Product.sku << ["A-1", "A-2"])  # membership-style

rows = q.sort_by("-price").all()
one = q.first()
page = q.page(offset=0, limit=20)  # verify signature in the installed version
```

Notes:

- A comparison on a field whose index type is wrong compiles but matches by the index semantics, not the Python operator.
- `sort_by("-field")` needs a sortable index field.
- `.all()` materializes every hit; prefer a page for large result sets.
- Models expose the underlying client (for example through `Meta.database`); use it for raw commands.

## Node.js (`redis-om` 0.4.7)

```js
const repo = client ? new Repository(schema, client) : null;

const page = await repo.search()
  .where('category').equals('books')
  .and('price').greaterThan(10)
  .and('status').equals('active')
  .sortBy('price', 'DESC')
  .return.page(0, 20);

const one = await repo.search().where('sku').equals('A-1').return.first();
const all = await repo.search().where('name').matches('redis').return.all();
```

- `.where(field)` starts a predicate; `.and(field)` / `.or(field)` continue it.
- Operators include `equals`, `matches`, `greaterThan`, `lessThan`, `between`, `in`, `contains`, and negation variants (verify names for the installed version).
- `.return.all()`, `.return.page(offset, count)` and `.return.first()` are the retrieval methods.
- The repository is constructed from an existing node-redis client; the client owns connection settings.

## .NET (`Redis.OM` 1.3.0)

```csharp
var provider = new RedisConnectionProvider(multiplexer);
var products = provider.RedisCollection<Product>();

var page = products
    .Where(p => p.Category == "books" && p.Price >= 10)
    .OrderBy(p => p.Price)
    .Skip(0)
    .Take(20)
    .ToList();

var raw = products.Where(p => p.Raw("status:{active}")).ToList();
```

- `RedisCollection<T>` exposes LINQ; supported translations are a subset of C#.
- `Raw(...)` injects a Query Engine filter for what LINQ cannot express.
- Aggregations are available through a separate aggregation API; use raw `FT.AGGREGATE` when it is incomplete.
- `provider.Connection` exposes index creation and the database for direct commands.

## Spring (`redis-om-spring` 2.0.10)

```java
public interface ProductRepository extends RedisDocumentRepository<Product, String> {
    List<Product> findByCategoryAndPriceGreaterThan(String category, double price);
    Page<Product> findByStatus(String status, Pageable pageable);
}

// Fluent/search stream
var stream = entityStream.of(Product.class);
var hits = stream
    .filter(Product$.CATEGORY.eq("books"))
    .sorted(Product$.PRICE)
    .collect(Collectors.toList());
```

- Derived method names translate to index queries; unsupported combinations fail at startup or runtime.
- `Pageable` maps to offset/limit.
- `EntityStream` is the fluent escape hatch; raw Redis commands are available from the template.
- Version compatibility with Spring Boot is strict; a mismatch produces confusing failures.

## Operator semantics

| Operator | Means | Watch out |
|---|---|---|
| `==` / `equals` | Exact match | TAG is exact and case-insensitive by default (`CASESENSITIVE` preserves case); TEXT tokenizes |
| `>` `<` `>=` `<=` | Range | Only meaningful on NUMERIC |
| `|` / `or` | Union | Can be expensive with low selectivity |
| `~` / negation | Exclusion | Missing-field docs may not match |
| `%` / `matches` | LIKE/wildcard pattern matching | TEXT semantics; may be slow |
| `<<` / `in` | Membership | Verify how it is translated |
| `between` | Range shorthand | Inclusive/exclusive differs; verify |

## Sorting and paging

- Sort requires a sortable index field. Add a unique tiebreaker for stable pages.
- Offset paging costs more as offset grows. For deep pages use `FT.AGGREGATE ... WITHCURSOR` or a keyset predicate on `(sortField, id)`.
- Count queries are separate and can double latency; cache or omit.

## Testing a query

```python
assert {p.pk for p in Product.find(Product.category == "books").all()} == expected
assert Product.find(Product.category == "nope").all() == []
```

```bash
redis-cli FT.EXPLAIN <index> '@category:{books} @price:[10 +inf]'
redis-cli FT.PROFILE <index> SEARCH QUERY '@category:{books}'
```

Assert ids, not just counts, and include one negative and one missing-field case.
