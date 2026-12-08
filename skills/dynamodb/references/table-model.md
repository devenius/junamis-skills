# Table model

DynamoDB's data model determines which operations are possible. This reference collects the pieces a family-level review must establish before routing.

## Core components

- **Table**: a collection of items. There is no practical limit on table size or item count.
- **Item**: a set of attributes. An item is at most 400 KB (409,600 bytes), counting attribute names and values. Items in one table need not share attributes.
- **Primary key**: either a partition key alone, or a partition key plus a sort key. Every item must carry it, and it is immutable for that item.
- **Partition**: storage and throughput unit selected by a hash of the partition key. Items with the same partition key value live together and are sorted by sort key.
- **Item collection**: all items sharing a partition key value, including their entries in local secondary indexes. It matters because a collection shares a partition and, with an LSI, a 10 GB cap.
- **Secondary index**: an alternate key schema over a subset of attributes. A GSI has its own partition key and capacity; an LSI shares the table partition key and capacity.

## Key limits

| Limit | Value | Notes |
|---|---|---|
| Item size | 400 KB / 409,600 bytes | Includes attribute names and values; binary counted decoded. |
| Partition key value | 2,048 bytes | Applies to table and index key attributes. |
| Sort key value | 1,024 bytes | Applies to table and index key attributes. |
| Partition throughput | ~3,000 read units, 1,000 write units per second | Per physical partition; one hot key cannot exceed it. |
| Query/Scan page | 1 MB | Before filter and projection; paginate with `LastEvaluatedKey`. |
| LSIs per table | 5 | Fixed, created with the table. |
| GSIs per table | 20 default | Adjustable by quota request. |
| Projected non-key attributes | 100 across all indexes | Applies to `INCLUDE` projections. |
| Tables per Region | 2,500 default | Adjustable to 10,000, then multiple accounts recommended. |

DynamoDB uses binary units: 1 KB = 1,024 bytes, 1 MB = 1,024 KB. Re-check quotas at https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ServiceQuotas.html.

## Operations that use the model

- `GetItem` needs the full primary key and returns one item.
- `Query` needs a partition-key equality condition and optionally a sort-key condition; it returns items in sort-key order.
- `Scan` reads the whole table or index and is the fallback when the key cannot express the pattern.
- `PutItem`, `UpdateItem` and `DeleteItem` are atomic per item; `BatchWriteItem` is not atomic across items.
- `TransactWriteItems` / `TransactGetItems` are atomic across up to 100 actions and 4 MB.

## Consistency

- Base table and LSI: eventually consistent by default, strongly consistent with `ConsistentRead=true`.
- GSI and Streams: always eventually consistent; strong reads are not supported.
- A write acknowledged with HTTP 200 is durably persisted; a subsequent eventually consistent read may still return the older value briefly.

## Why the model matters at the family level

A symptom such as "the list is slow" can be a key problem (modeling), a capacity problem (operations), or a query problem (the application asking for a `Scan`). Recording the key schema, index list and access patterns first is what makes the routing decision evidence-based.
