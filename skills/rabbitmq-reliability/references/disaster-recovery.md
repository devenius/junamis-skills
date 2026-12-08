# Disaster recovery

Load this when backing up, restoring or migrating a RabbitMQ cluster.

## What must be protected

| Asset | Why |
|---|---|
| Definitions (exchanges, queues, bindings, policies, users, vhosts, permissions, parameters) | Rebuilds topology and access |
| Message data | Backlog that cannot be regenerated |
| Configuration (`rabbitmq.conf`, advanced config, enabled plugins file) | Node behaviour |
| Erlang cookie | Cluster and CLI authentication |
| TLS certificates and keys | Secure listeners |
| Stream retention | Large, expensive-to-recreate data |

Definitions and message data are separate. A definitions export restores structure, not the messages inside queues.

## Definitions export

```
rabbitmqctl export_definitions /path/to/definitions.json
```

No management plugin is required. Alternatives: `rabbitmqadmin definitions export`, `GET /api/definitions`, or the management UI.

- Scope can be one vhost or the whole cluster.
- Exported users include password hashes: treat the file as sensitive.
- `rabbitmqadmin` can transform output (strip mirrored-queue keys, exclude users, obfuscate names).
- Export before any policy, upgrade or destructive change.

## Restore / import

```
rabbitmqctl import_definitions /path/to/definitions.json
```

- Import at boot with `definitions.import_backend` and `definitions.local.path`.
- Existing values are not overwritten.
- Import after cluster formation for large files; boot-time import repeats on every node.
- Importing into a blank node suppresses the default vhost and guest user; create a real user.

## Data-directory backup

For message contents, back up the node data directory while the node is stopped, or use volume snapshots consistent with the filesystem. Definitions alone cannot restore unprocessed messages.

## Rebuild procedure

1. Provision a fresh cluster of the target version.
2. Restore configuration, cookie and certificates.
3. Import definitions.
4. Reconnect applications.
5. Replay the backlog from a stream, DLQ or source system if message data was not restored.
6. Verify queues, bindings and consumers before declaring recovery.

## RPO and RTO

- RPO: how much data you can lose. Definitions are cheap to export often; message data depends on backlog value.
- RTO: how long a rebuild plus replay takes. Rehearse it.
- A warm-standby or blue-green cluster improves both at the cost of footprint.

## Drill

Export definitions, destroy a test vhost, import into a fresh vhost and confirm queues, bindings, policies and consumers reproduce. Record the gaps.
