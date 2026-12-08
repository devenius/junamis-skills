# Benchmarking

## When to load this reference

Load when someone claims a Fastify route is faster or slower, when a performance regression gate is being designed, or when comparing frameworks, configurations or releases. Load before running the benchmark, not after seeing a number you want to defend.

## Define the question

A benchmark without a question produces a number without a meaning. Choose one:

| Question | Metric | Workload |
|---|---|---|
| Can this route meet a latency budget at expected traffic? | p95/p99 latency at a fixed request rate | Open-loop or rate-limited, representative payload |
| Did this change regress throughput? | Requests per second at a fixed concurrency | Same environment, repeated rounds |
| Is the serializer/validation cost material? | Delta with and without the feature | Identical handler and data |
| How much memory does a connection cost? | RSS and heap per connection | Steady state at several concurrency levels |
| Does the service degrade under overload? | Latency and error rate as rate rises | Step or ramp load beyond capacity |

A framework comparison is a different, much harder question. It requires identical routing, validation, serialization, logging, payloads and runtime configuration.

## Control the variables

Record all of these with the result:

- hardware, CPU model, core count, memory, virtualization and noisy-neighbor conditions;
- operating system, kernel, container limits and CPU quota;
- Node.js version and flags;
- Fastify version and plugins;
- logging level and destination (stdout JSON, pretty transport, no logging);
- validation and response schemas;
- payload size and shape, including realistic field counts and nesting;
- connection count, keep-alive, HTTP version and TLS;
- load generator, its version, and whether it runs on the same host;
- duration, warmup, rounds and cooldown.

If the load generator shares CPU with the server, you are measuring contention. If one side logs and the other does not, you are measuring logging.

## Method

1. **Build the production artifact.** Use the built output and production configuration. Development source maps, debug logging and pretty transports change the result.
2. **Warm up.** Run long enough for the JIT, schema compilation and connection pools to reach steady state. Discard warmup results.
3. **Run multiple rounds.** At least three; report every round, not the best one.
4. **Measure distributions.** Report p50, p95, p99, maximum, throughput, error rate and variance. A mean hides the tail that users feel.
5. **Fix the rate for latency tests.** Closed-loop tools reduce offered load when the server slows, which hides queueing delay (coordinated omission). Use a rate-controlled generator or interpret closed-loop results carefully.
6. **Change one variable at a time.** Framework, logger, schema and payload are separate experiments.
7. **Repeat on a second environment if the decision is expensive.** A single machine is an anecdote.

## Fastify-specific controls

- A response schema changes serialization cost and output. Compare with the same schema, or explicitly measure the schema's effect.
- Ajv validation cost depends on schema complexity, coercion and `allErrors`. A route with no schema is not comparable to one with a full contract.
- Pino at `info` with one line per request is not free. Compare the same log level and destination.
- `trustProxy`, HTTPS termination and compression add work. Match the deployment topology.
- Route parameters, wildcards and regex routes have different router costs. Use the same route shape.
- Autocannon is the tool used in Fastify's own benchmarking guide; that does not make it mandatory. Any generator is acceptable if its behavior and limits are stated.

## Reporting template

```text
Question:      p95 latency at 2,000 req/s for POST /orders
Environment:   <CPU, cores, memory, OS, container limits>
Runtime:       Node <version>, Fastify <version>
Configuration: logging <level/destination>, schemas <yes/no>, HTTP/1.1 keep-alive
Workload:      <payload size/shape>, <connections>, <duration>, <warmup>
Generator:     <tool and version>, <open/closed loop>
Rounds:        3
Results:       p50 ... p95 ... p99 ... max ... req/s ... errors ...
Limitations:   <shared host, synthetic data, no TLS, etc.>
```

Do not present a single run as a stable result. Do not compare numbers from different machines, dates or configurations without saying so.

## Interpreting results

- A throughput increase with a worse p99 may be a regression for users.
- A latency improvement at low load may disappear at the target rate.
- A framework difference smaller than the run-to-run variance is not a difference.
- A benchmark that only exercises a `200` JSON response does not predict a route with database calls, authentication or file streaming.
- A micro-benchmark of the serializer is not a service benchmark.
- Production traffic shape, cache hit rate and data distribution usually dominate micro-optimizations.

## Regression gates

If performance is a release gate:

- fix the workload, environment and metric in a script committed to the repository;
- compare against a stored baseline from the same environment;
- set a threshold larger than observed variance;
- run on dedicated hardware or a stable CI runner;
- fail on a sustained regression, not on one noisy run;
- keep a human review path for intentional trade-offs.

A gate that flakes gets disabled, and a disabled gate protects nothing.

## Sources

- Fastify, *Benchmarking* guide, https://fastify.dev/docs/latest/Guides/Benchmarking/ — accessed 2026-12-08.
- Autocannon, https://github.com/mcollina/autocannon — accessed 2026-12-08.
- Node.js, *Command-line options* and *Diagnostics*, https://nodejs.org/api/cli.html — accessed 2026-12-08.
- web.dev, *Measure performance*, https://web.dev/learn/performance — accessed 2026-12-08; general measurement discipline, not a Node.js benchmark source.
