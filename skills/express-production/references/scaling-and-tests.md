# Scaling, HTTP tests and load measurement

Load this when choosing a process model, fixing multi-replica breakage, or claiming capacity.

## Process models

| Model | How | Trade-offs |
|---|---|---|
| Single process | `node server.js` | Simplest; one core; platform replicas do the scaling |
| Container replicas | Orchestrator runs N pods | Preferred with a stateless app; needs shared state |
| Node `cluster` | Primary forks workers | Uses multiple cores in one host; workers do not share memory |
| PM2 cluster mode | Process manager forks | Operational dependency; still needs shared state |
| Worker threads | `worker_threads` pool | For CPU-bound work, not for serving HTTP by itself |

Rule: horizontal scaling requires statelessness or shared stores for sessions, rate limits, caches and uploads. Sticky sessions hide, rather than fix, in-memory state.

## Shared state

Inventory anything held in process memory:

- sessions; 
- rate-limit counters;
- caches;
- websocket connection registries;
- in-flight job queues;
- uploaded files on local disk.

Move to a shared store, external service, or make the feature explicitly replica-local and acceptable. Size each replica's DB pool against the database's connection limit: `replicas × poolSize` must fit.

## HTTP integration tests

- Use the real app (real middleware stack), not a stripped router.
- Use an isolated test database or transaction rollback; never staging/production data.
- Use Supertest or fetch against an ephemeral listener.
- Close every server, pool, timer and open handle in teardown; assert the runner exits.
- Cover success, validation failure, unauthorized, forbidden, not found, unexpected error, oversized body and (where relevant) shutdown/health.
- Do not mock the middleware stack in an end-to-end test; mock external dependencies only.

```js
// illustrative, not executed
import request from 'supertest';
import { app } from '../src/app.js';

test('rejects unauthenticated', async () => {
  const res = await request(app).get('/api/orders');
  expect(res.status).toBe(401);
});
```

## Load measurement

Before claiming capacity:

- state the environment (hardware, replicas, Node/Express versions);
- use a realistic payload mix and connection behavior;
- warm up, then measure;
- report percentile latencies (p50/p95/p99) and error rate, not only throughput;
- be aware of coordinated omission when the client is closed-loop;
- compare configurations only when one variable changed;
- record saturation (CPU, event-loop lag, DB connections).

A single local run is not a capacity model. If you did not measure, mark the claim unverified. Do not invent numbers.

## Deployment verification

Check the built artifact, start command, signal forwarding, readiness gate, log/trace presence, and rollback constraints (schema migrations, backward compatibility, drain behavior). Rollout strategy belongs to `devops-deployment`.
