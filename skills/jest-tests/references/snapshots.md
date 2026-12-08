# Snapshots

A snapshot records serialized output and compares it on later runs. It is a change detector, not an oracle.

## Types

- `toMatchSnapshot()`: external `.snap` file beside the test.
- `toMatchInlineSnapshot()`: written into the test file (requires Prettier for updates).
- `toMatchFileSnapshot(path)`: writes to a named file (where available).
- Property matchers for volatile fields:

```
expect(user).toMatchSnapshot({
  id: expect.any(String),
  createdAt: expect.any(Date),
})
```

## Review policy

- Every snapshot diff is reviewed like code. `--ci` prevents new snapshots from being written silently; `-u` updates them.
- Delete obsolete snapshots (`--ci` reports them; `-u` removes them) rather than letting them rot.
- Keep snapshots small. A 2000-line serialized object is never read and therefore never reviewed.
- Prefer explicit assertions for contract-critical values; use snapshots for stable, wide, low-risk output.

## Failure modes

| Failure | Cause | Fix |
|---|---|---|
| Snapshot absorbed a regression | Blind `-u` | Revert, assert the contract explicitly |
| Huge diff on unrelated change | Over-broad snapshot | Narrow the subject or assert fields |
| Volatile fields | IDs, dates, random values | Property matchers or fixed inputs |
| Obsolete snapshot | Code removed, snapshot kept | Update and verify removal |
| Platform diff | Path separators, locale | Normalize input or use matchers |
| Snapshot on first run | No baseline | Review the created file before committing |

## Anti-patterns

- Snapshotting a whole page or store when one field matters.
- Using a snapshot to avoid deciding what the contract is.
- Committing generated snapshots without reading them.
- Mixing snapshot updates with behaviour changes in one commit.

## Inline versus external

Inline snapshots keep the expectation next to the test and make diffs visible in review. External snapshots suit large or many-case output. Pick one per suite; do not mix arbitrarily.

## Determinism

Snapshots fail on nondeterminism: time, random IDs, ordering, absolute paths. Pin the inputs (fake time, seeded IDs, sorted output) or use matchers for the unstable parts. A flaky snapshot usually means a nondeterministic subject, which is itself worth fixing.
