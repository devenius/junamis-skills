# Keys and indexes

## Partition key

- Choose high cardinality and even access. User ID, tenant ID, order ID and device ID are usually good; status, day and a single tenant are usually bad.
- One partition serves about 3,000 read units and 1,000 write units per second. Adaptive capacity spreads load across partitions, but one hot key stays on one partition.
- A partition key value is at most 2,048 bytes. Keep it short and stable.
- Avoid keys built from mutable or sensitive values. Changing a key means delete plus put; secrets in keys propagate to indexes and streams.

## Sort key

- Sort keys give range queries: `begins_with`, `between`, `<`, `>`, `=`.
- Model hierarchy as a sortable string: `ORDER#<id>`, `LINE#<order>#<line>`, `STATUS#open#<timestamp>`.
- Use zero-padded numbers or ISO-8601 UTC timestamps when lexicographic order must match numeric or time order.
- A sort key value is at most 1,024 bytes.
- Only one sort-key condition is allowed per query, combined with the partition-key equality. Any further predicate is a filter.

## Item collections

Items sharing a partition key form an item collection. `Query` fetches an entire collection efficiently, and `TransactWriteItems` can operate within it atomically. Keep collections bounded; an unbounded collection becomes a hot partition and, with an LSI, is capped at 10 GB.

Adjacency-list pattern:

```text
PK=CUSTOMER#42  SK=PROFILE            # the customer
PK=CUSTOMER#42  SK=ORDER#2026-01-01#1  # an order
PK=CUSTOMER#42  SK=ORDER#...#LINE#1    # a line of that order
```

One query with `begins_with(SK, "ORDER#")` returns the orders; a second with the exact prefix returns the lines.

## GSI versus LSI

| | GSI | LSI |
|---|---|---|
| Partition key | Any attribute, can differ from table | Must equal table partition key |
| Sort key | Optional, any scalar | Exactly one scalar, alternate to table sort key |
| Creation | Any time, online | Only at table creation |
| Consistency | Eventually consistent only | Strongly consistent possible |
| Capacity | Own provisioned/on-demand units | Shares table capacity |
| Size limit | None specific | 10 GB per item collection |
| Limit | 20 per table default | 5 per table |

Choose an LSI only for strong consistency on an alternate sort key within one partition and when the collection will stay under 10 GB. Otherwise choose a GSI.

## Overloading

Use generic attribute names (`GSI1PK`, `GSI1SK`) and give different entities different prefixes. One index can then serve several patterns, but each projection must still be justified. Document which entity prefixes use which index to keep ownership clear.

## Sparse indexes

A GSI contains only items that define its key attributes. Give an optional pattern a key that most items omit:

```text
GSI1PK=STATUS#OPEN   GSI1SK=CREATED#<timestamp>
```

Only open orders carry `GSI1PK`, so the index is small and the query is dense. Remove the attribute when the item leaves the state and the index entry disappears.

## Projections

- `KEYS_ONLY`: smallest, cheapest to write; a follow-up `BatchGetItem` is needed for other attributes.
- `INCLUDE`: project exactly the attributes the query returns.
- `ALL`: convenient and expensive; it duplicates storage and multiplies write cost.

Compare projected attributes with the attributes actually read in the query code before keeping `ALL`. The 100-attribute `INCLUDE` quota is shared across all indexes on a table.

## Capacity consequences

- Every GSI write consumes its own WCU; a key change can mean a delete plus a put.
- A GSI with less write capacity than the base table throttles base-table writes.
- Reads on a GSI are eventually consistent and cost 0.5 RCU per 4 KB; LSIs share table read capacity.

## Anti-patterns

- A date or status partition key for a write-heavy table.
- An index with no owning access pattern.
- `ALL` projection "in case we need it".
- A sort key that encodes a mutable field.
- Storing an unbounded child list inside one item instead of as an item collection.
