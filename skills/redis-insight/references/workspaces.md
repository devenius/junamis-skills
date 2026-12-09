# Workspaces

## When to load this reference

Load when using the Redis Insight browser, Workbench, CLI, Search workspace, Profiler, Slow Log, Pub/Sub or memory analysis, or when a GUI view disagrees with server metrics.

## Workspace map

| Workspace | What it does | Safe default |
|---|---|---|
| Browser | List keys by namespace, inspect and edit values, format output | Read-only ACL user; avoid huge values and full scans on production |
| Workbench | Run commands with schema-aware autocomplete or raw mode | Know the command before running it; destructive commands need a separate connection |
| CLI | Raw command line | Same as Workbench |
| Search workspace | List and create indexes, edit queries, Profile/Explain, Query Library, saved queries | Query authoring depth belongs to `redis-search` |
| Profiler | Real-time stream of commands | Short sessions only; it adds overhead |
| Slow Log | Recent slow commands | Bounded by server slow-log settings |
| Pub/Sub | Inspect channels and messages | Payloads may be sensitive |
| Memory analysis | Type distribution, expiry, top keys/namespaces, history | Remember the 10,000-key sample |

Module-specific views (JSON, search, time series, vector sets) appear only when the connected server exposes the module.

## Browser

- Supports strings, lists, hashes, sets, sorted sets, streams, arrays, vector sets and JSON where the server does.
- Namespace grouping is a view over key names, not an index; a space or separator choice changes the tree.
- Formatters (Unicode, JSON, MessagePack, HEX, ASCII) change display, and editing in a non-Unicode format can rewrite the stored bytes; 3.10 warns before saving.
- The key-size column runs `MEMORY USAGE`, which can block on a large key. In 3.10 it is hidden for databases labeled production.
- Editing a value is a real write. Use a read-only ACL user unless the task needs a change.
- Avoid loading very large collections or streams into the UI.

## Workbench and CLI

- Commands run with the connected user's ACL; the GUI adds no authorization.
- Autocomplete suggests commands and arguments but does not validate intent.
- `FLUSHALL`, `FLUSHDB`, `DEL` with wildcards, `FT.DROPINDEX ... DD`, `CONFIG SET`, `MODULE`, `DEBUG` and `SHUTDOWN` are as dangerous here as in a shell. Keep them off shared connections.
- Workbench history is stored in `/data` and may contain data and credentials; treat it as sensitive.
- Workbench results can be large; limit with `LIMIT`, `COUNT` or a specific key.

## Search workspace

- Lists indexes (`FT._LIST`-style), shows schema and stats, and creates indexes through a form or commands.
- Query editor supports Profile and Explain for a query, which is the fastest way to see the iterator tree and timing.
- Query Library and saved queries are stored locally; they may contain tenant names or data.
- The GUI cannot substitute for the index and query reasoning in `redis-search`; use it to inspect, not to decide semantics.

## Profiler and Slow Log

- Profiler streams live commands and adds server overhead. Use it in short bursts on a busy instance.
- Slow Log shows what the server already recorded; tune `slowlog-log-slower-than` and `slowlog-max-len` on the server, not in the GUI.
- Both can display arguments that contain personal data or secrets. Scrub before sharing screenshots or exports.
- Use them to find the slow command, then reproduce and measure with server-side metrics, not only the GUI.

## Memory analysis limits

Database analysis reports type distribution, memory allocation, expiry summary, top keys and namespaces, and historical reports. It analyzes at most 10,000 keys and extrapolates from that sample.

Consequences:

- The numbers are an estimate for a large keyspace, not an exact byte count.
- A rare but huge key can be missed by the sample.
- Use `INFO memory`, `MEMORY STATS`, `MEMORY USAGE` and `--bigkeys` on the server for exact or targeted accounting.
- Hand capacity decisions to `redis-operations`.

## Docker API

The Docker build serves an API documented at `/api/docs`. It is another interface with the same lack of built-in authentication; a proxy must protect it as well as the UI. Do not assume the UI is the only entry point.

## Operational limits

- Reverse-proxy timeout must exceed 30 seconds for long requests.
- Path-rewriting proxies are unsupported; use `RI_PROXY_PATH`.
- The connection form's default timeout is 30 seconds and is configurable.
- Telemetry is opt-in.
- A disconnected or stale connection shows old data; confirm the target and freshness before acting.

## Triage: GUI disagrees with the server

| Symptom | Check |
|---|---|
| Key count looks different from `INFO keyspace` | Wrong database index, replica endpoint, or a filtered/namespace view. |
| Value looks stale | Connection is to a replica, or the write went elsewhere. |
| Memory numbers differ from `INFO memory` | The 10,000-key sample and extrapolation. |
| Command fails in Workbench but works in `redis-cli` | ACL difference, TLS/serialization, or a different server. |
| UI is blank behind a proxy | Path rewriting, WebSocket path, or timeout. |
| Search view missing | The connected server does not expose the Query Engine. |

When in doubt, reproduce with `redis-cli` against the same endpoint and ACL user.
