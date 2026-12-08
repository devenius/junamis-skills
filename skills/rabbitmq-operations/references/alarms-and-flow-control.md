# Alarms and flow control

Load this when publishers are blocked, memory or disk is near a watermark, or you need to understand backpressure.

## Two mechanisms

- **Resource alarms** (memory, disk): a watermark is crossed, so RabbitMQ blocks publishing connections. Cluster-wide: one node over the limit blocks publishers on all nodes.
- **Transient flow control**: a publisher sends faster than the server can accept, so the connection is throttled temporarily.

## Memory alarm

- Triggered when `mem_used` exceeds `vm_memory_high_watermark` (a fraction of available RAM, or an absolute value).
- Publishing connections are blocked; consumers keep receiving.
- Heartbeats are deactivated while blocked.
- Inspect with `rabbitmq-diagnostics memory_breakdown` and the management API memory endpoint.
- Common consumers: message backlog, connections/channels, quorum queue memory, plugins, metrics database.

## Disk alarm

- Triggered when free disk falls below `disk_free_limit`.
- Publishing connections are blocked cluster-wide.
- Common causes: large stream retention, growing backlogs, logs, unrotated files, or a full volume.
- Check stream retention (`x-max-age`, `x-max-length-bytes`) and queue length limits.

## What happens to publishers

- Connections are suspended (TCP backpressure), so publishes eventually time out or fail.
- Clients supporting `connection.blocked` are notified.
- Applications must handle failure and use publisher confirms to know what was accepted.
- Consumers are not blocked, so the backlog can drain if consumers are healthy.

## What not to do

- Do not disable or raise alarms to "fix" a stall; that risks the OOM killer or a full disk.
- Do not purge queues blindly; you lose data and may dead-letter a flood.
- Do not assume a single node's resources; alarms are cluster-wide.

## Recovery

1. Identify the alarm: `rabbitmq-diagnostics alarms`.
2. Find the cause: breakdown, queue depths, stream sizes, disk usage.
3. Free resources: drain backlog with consumers, cap queue/stream retention, rotate logs, move data, add disk or memory.
4. Confirm the alarm clears before republishing.
5. Add alerts on watermark proximity so the next event is caught earlier.

## File descriptors

When file descriptors approach the OS limit, nodes refuse new connections. Track `fd_used` against `fd_total` and raise the system limit deliberately.
