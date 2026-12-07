# Async and messaging

## When to load this reference

Load this when a trace crosses a queue, topic, worker, cron job or batch consumer, or when spans start a new trace instead of continuing the causal chain. It covers producer and consumer structure, context carriers, batch links and at-least-once delivery. General span design is in [context-and-spans.md](context-and-spans.md).

## 1. Why async is different

A synchronous call has one obvious parent: the caller waiting for the response. A message may be produced once and consumed by many independent consumers, consumed in a batch drawn from several traces, retried, delayed, dead-lettered, or processed long after the producer finished. Do not invent a parent-child relationship to make the graph look tidy. Use the message creation context and links to represent causality without claiming containment.

## 2. Producer and consumer spans

Current messaging semantic conventions define these operations:

| Operation | Meaning | Span kind |
|---|---|---|
| `create` | A single message is created; its context becomes the creation context | `PRODUCER` |
| `send` | One or more messages are sent to the broker | `PRODUCER` when it is the creation context, otherwise `CLIENT` |
| `receive` | A consumer pulls messages | `CLIENT` |
| `process` | A consumer handles messages | `CONSUMER` |
| `settle` | Acknowledge, reject or dead-letter | `CLIENT` |

The producer attaches a creation context to each message. The consumer extracts it and either:

- makes the process span a child of the creation context (common for a single message with no other ambient context), or
- keeps the ambient context (for example an HTTP push request) as parent and adds a link to the creation context.

For batches, links are the only consistent model: a span has one parent but a batch may contain twenty unrelated traces.

## 3. Context carriers

| System | Common carrier | Verify |
|---|---|---|
| Kafka | Record headers | Producer and consumer clients both preserve headers |
| RabbitMQ | Message headers | Broker does not strip unknown headers |
| SQS/SNS | Message attributes or body envelope | Attribute limits and type restrictions |
| NATS / Pulsar | Headers or properties | Client library support |
| Redis streams | Field map | Serialization preserves string keys |
| HTTP webhook | Request headers | Gateway forwards `traceparent` |
| Cron/scheduler | Job metadata or payload | Worker extracts before starting the span |

The carrier must be on the message itself, not in a process-local map. A broker that strips headers silently breaks the trace. Test with a real publish and consume, not a unit test that mocks the client.

## 4. At-least-once delivery

Messaging usually guarantees at-least-once, not exactly-once. Traces must reflect that:

- A redelivery is a new process span, linked to the original attempt and carrying the attempt count.
- The message ID belongs in `messaging.message.id`; the conversation or correlation ID belongs in `messaging.message.conversation_id`.
- Do not use trace topology to claim a side effect happened once. Idempotency is a data-layer property, owned by the consumer.
- A dead-letter move is its own span, linked to the failed processing span, with the failure reason.
- A retry that creates a new message should link to the creation context of the original and record the retry count.

Otherwise a trace shows three successful processes for one order and invites a duplicate-charge conclusion that may be false.

## 5. Polling loops and long-lived consumers

- Create a span per message or per batch, not per poll iteration. An idle poll loop creates thousands of empty spans.
- Do not keep a process span open across the visibility timeout or lease renewal. End it when the handler returns, then settle separately if needed.
- For a long-running stream processor, use one process span per record or micro-batch; record offsets and partition as attributes, not as span names.
- A consumer that batches for efficiency should record `messaging.batch.message_count` and link each message's creation context.

Queue depth, consumer lag and age are metrics. Tracing explains one message's path; it does not replace a lag dashboard.

## 6. Fan-out and pub-sub

A single publish can produce several independent traces. That is correct:

- The producer trace ends at the send span.
- Each consumer starts a process span linked to the message creation context.
- A service map will show one producer and several consumers; it will not show a single parent-child tree.

If the product needs "all consumers for this event" as one view, correlate by message ID or conversation ID in the backend, not by forcing a shared parent.

## 7. Scheduled and background work

- Start a root span for the job run, with a link to the scheduler or trigger context if one exists.
- Name the span for the job, not the schedule expression.
- Record the schedule, attempt and target count as bounded attributes.
- For a fan-out job, create a child span per unit of work or a small number of batch spans with links; do not create one parent with thousands of children.
- Propagate context into the worker's thread, goroutine or async task; a new thread that starts from an empty context is a new trace.

Use the SDK's async context manager; never capture context at module load or in a singleton.

## 8. Illustrative Node.js shape

The API below is stable across recent `@opentelemetry/api` versions; confirm the SDK setup separately.

```js
import { context, propagation, trace, SpanKind, SpanStatusCode } from '@opentelemetry/api';

const tracer = trace.getTracer('orders');

async function publishOrder(order, send) {
  const span = tracer.startSpan('publish orders', {
    kind: SpanKind.PRODUCER,
    attributes: {
      'messaging.system.name': 'kafka',
      'messaging.operation.type': 'send',
      'messaging.destination.name': 'orders',
      'messaging.message.id': order.id,
    },
  });
  const carrier = {};
  propagation.inject(trace.setSpan(context.active(), span), carrier);
  try {
    await send({ ...order, headers: carrier });
  } catch (error) {
    span.recordException(error);
    span.setStatus({ code: SpanStatusCode.ERROR });
    throw error;
  } finally {
    span.end();
  }
}

async function consumeOrder(message, handle) {
  const creation = propagation.extract(context.active(), message.headers);
  const span = tracer.startSpan(
    'process orders',
    {
      kind: SpanKind.CONSUMER,
      attributes: {
        'messaging.system.name': 'kafka',
        'messaging.operation.type': 'process',
        'messaging.destination.name': 'orders',
        'messaging.message.id': message.id,
      },
    },
    creation, // for a batch, omit this parent and add one link per message
  );
  try {
    await context.with(trace.setSpan(creation, span), () => handle(message));
  } catch (error) {
    span.recordException(error);
    span.setStatus({ code: SpanStatusCode.ERROR });
    throw error;
  } finally {
    span.end();
  }
}
```

The attribute keys above follow the development messaging conventions. Older instrumentations may emit `messaging.system`, `messaging.operation` and `messaging.destination`; check a real span and the installed instrumentation version before querying.

Record `messaging.system.name`, `messaging.operation.type`, `messaging.destination.name`, `messaging.message.id` and, where available, the conversation ID, consumer group and batch count. Do not put the full payload, headers or partition key in an attribute; record sizes and identifiers only.

## 9. Checklist

- [ ] Producer injects a creation context into the message itself.
- [ ] Consumer extracts before starting the process span.
- [ ] Batch consumption uses links, not one fabricated parent.
- [ ] Redelivery and dead-letter paths are represented and linked.
- [ ] Message and conversation IDs are recorded for correlation.
- [ ] No span per idle poll; no span held across a lease timeout.
- [ ] Context crosses threads, promises and worker pools correctly.
- [ ] The carrier was tested against a real broker, not a mock.
- [ ] Old and new messaging attribute keys were checked on a real span.
- [ ] Queue lag and depth are measured as metrics, not inferred from traces.

## Sources

- OpenTelemetry semantic conventions, *Messaging spans* (development; checked 2026-12-07): https://opentelemetry.io/docs/specs/semconv/messaging/messaging-spans/
- OpenTelemetry documentation, *Context propagation* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/context-propagation/
- W3C, *Trace Context*, W3C Recommendation 23 November 2021 (accessed 2026-12-07): https://www.w3.org/TR/trace-context/
- OpenTelemetry documentation, *Traces* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/signals/traces/
- OpenTelemetry semantic conventions, *Messaging attributes* (checked 2026-12-07; stability varies by attribute): https://opentelemetry.io/docs/specs/semconv/registry/attributes/messaging/
