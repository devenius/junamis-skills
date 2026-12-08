# Monitoring and health

Load this when setting up metrics, dashboards, alerts or readiness probes.

## Options

| Option | Port | Use |
|---|---|---|
| Prometheus plugin | 15692 (`/metrics`) | Production metrics; low overhead |
| Management plugin | 15672 (`/api`) | Development, ad-hoc inspection, HTTP API |
| CLI observer | n/a | Interactive troubleshooting (`rabbitmq-diagnostics observer`) |
| Kubernetes Operator | n/a | Prometheus enabled automatically |

Enable with `rabbitmq-plugins enable rabbitmq_prometheus` or `rabbitmq_management`.

## Collection cadence

- Production: 30 seconds (15–30 seconds is the designed range).
- Development: 5 seconds minimum.
- Use rate ranges spanning at least four scrape intervals to tolerate scrape failures.

## Metrics that matter

**Node**
- `mem_used`, `mem_limit`, `mem_alarm`
- `disk_free`, `disk_free_limit`, `disk_free_alarm`
- `fd_used`, `fd_total`
- scheduler run queue, GC, Erlang process count

**Queue**
- `messages`, `messages_ready`, `messages_unacknowledged`
- publish/deliver rates
- consumer count and consumer capacity
- redeliveries
- oldest message age

**Cluster**
- object totals (connections, channels, queues, consumers)
- message rates
- detected partitions / cluster links
- quorum queue and stream replica health

**Host**
- CPU, memory, page cache, disk I/O and free space
- file descriptors, TCP states, network latency

**Application**
- connection/channel churn, publish/delivery rate, ack/nack rate, processing latency

## Health checks

```
rabbitmq-diagnostics -q ping
rabbitmq-diagnostics -q status
rabbitmq-diagnostics -q check_running && rabbitmq-diagnostics -q check_local_alarms
rabbitmq-diagnostics -q check_port_connectivity
rabbitmq-diagnostics -q check_virtual_hosts
```

Use a TCP check on the AMQP port as the readiness probe. A CLI-based probe that assumes a fully booted node can deadlock a cluster-wide restart. The Kubernetes Operator uses a TCP AMQP readiness probe and no liveness probe; treat that as best practice.

## Alerting

- Page on user-visible symptoms: publish failures, growing oldest-message age, queue unavailability.
- Ticket on trends: disk consumption, connection growth, memory creep.
- Alert on alarm state and on approach to watermarks.
- Every alert needs an owner, runbook and tested route.
- Review after incidents and quiet periods; delete rules nobody acts on.

## Access

Restrict management and Prometheus ports by network and authentication. Do not expose them publicly.
