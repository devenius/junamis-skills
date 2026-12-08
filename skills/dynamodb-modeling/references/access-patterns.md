# Access patterns

The access-pattern matrix is the design document. Write it before choosing a key, and keep it with the schema.

## What each row records

| Field | Why it matters |
|---|---|
| ID and entity | Traceability from product behaviour to key. |
| Operation | Get, Query, write, update, delete, transactional write. |
| Key condition | The partition key equality and sort-key predicate the query will use. |
| Filter and sort | Anything applied after the read, and whether the sort is done by DynamoDB or the client. |
| Consistency | Strong only on the base table or LSI; GSI and stream reads are eventual. |
| Item size | Drives capacity; read rounds to 4 KB, write to 1 KB. |
| Volume | Requests per second at peak and per day. |
| Cardinality | Distinct key values and skew between them. |
| Index | The base table, GSI or LSI that serves it. |
| Transactional | Whether it must commit with other writes. |

## Collecting patterns

- Read the handlers, repositories and jobs that call DynamoDB, not only the product description.
- Include background jobs, exports, admin screens and reporting; these are where `Scan` usually hides.
- Include writes, not only reads: every index the write touches adds cost.
- Note speculative patterns separately. A pattern "we might need later" does not justify an index now.
- Record expected growth. A pattern that is rare today but unbounded later changes the key choice.

## Writing the query

For each pattern, write the actual request:

```text
Query
  TableName: Orders
  KeyConditionExpression: PK = :pk AND begins_with(SK, :orderPrefix)
  FilterExpression: #status = :open
  ExpressionAttributeNames: { "#status": "status" }
  ExpressionAttributeValues: { ":pk": "CUSTOMER#<id>", ":orderPrefix": "ORDER#", ":open": "OPEN" }
  ScanIndexForward: false
  Limit: 50
```

Then ask:

- Does the key condition alone narrow the result to a bounded set?
- Is the filter selecting most of the rows? If so, the key is wrong.
- Is the sort done by the sort key, or by the client over an unbounded set?
- Is the result paginated with `ExclusiveStartKey`?
- Does it need a strongly consistent read, and is it on the base table or an LSI?
- Which index does it use, and is that index projected with what the response needs?

## Acceptance

The matrix is complete when every pattern maps to one request, every request has an owning index, and no request is a `Scan` over an unbounded table. Exceptions are allowed only with a written cost and a plan.
