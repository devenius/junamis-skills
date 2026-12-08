# Observability and health

Load this when designing logs, metrics, traces, health or readiness.

## Three signals, three jobs

| Signal | Answers | Keep |
|---|---|---|
| Logs | What happened to this request or event? | Structured fields, request ID, status, latency, route, error class |
| Metrics | How often, how slow, how many? | Counters, histograms, gauges with bounded labels |
| Traces | Where did the time go across services? | Span names, attributes, propagation |

Correlate them with a request ID and trace ID. Do not put the same payload in all three.

## Logging

- Use a structured logger (`log/slog` is in the standard library).
- One log line per request at completion: method, route template, status, duration, bytes, request ID, maybe subject ID.
- Route template (`/v1/tickets/{id}`), not the raw path - raw paths explode cardinality and can contain PII.
- Levels mean something: error for a failed request or dependency, warn for degraded, info for lifecycle, debug off in production.
- Never log bodies, Authorization headers, cookies, passwords, tokens or full connection strings.
- Log the cause server-side with the request ID; return a generic code to the client.
- Handle `context.Canceled`: it is usually a client disconnect, not an error.

## Metrics

- RED for services: rate, errors, duration. USE for resources: utilisation, saturation, errors.
- Bounded labels only: route template, method, status class, dependency name. Never user ID, raw path, email or query text.
- Histograms for latency, with buckets chosen from the SLO.
- Go runtime metrics: goroutines, heap, GC, plus `DBStats` for pool saturation.
- A metric with an unbounded label is an outage waiting for traffic.

## Tracing

- Propagate context through the request and into database calls.
- Name spans after operations, not after URLs with IDs.
- Sample deliberately; record errors and slow traces.
- Do not attach secrets or full request bodies as attributes.

## Health and readiness

```go
mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte("ok"))
})

mux.HandleFunc("GET /readyz", func(w http.ResponseWriter, r *http.Request) {
	if !ready.Load() {
		http.Error(w, "draining", http.StatusServiceUnavailable)
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	if err := db.PingContext(ctx); err != nil {
		http.Error(w, "database unavailable", http.StatusServiceUnavailable)
		return
	}
	w.WriteHeader(http.StatusOK)
})
```

- Liveness: process-level only; restart on failure.
- Readiness: traffic-level; remove from endpoints on failure, but do not restart.
- Startup: initialisation; do not fail liveness while starting slowly.
- Bound dependency checks; cache if probes are frequent.
- Do not leak topology, versions or credentials in the body.

## Dashboards and alerts

Alert on symptoms users feel (error rate, latency, saturation) before causes (CPU). Every page should link to a runbook and a dashboard. Record the SLO and error budget rather than alerting on every transient.

## Testing observability

- Assert one request produces the expected log fields and metric labels.
- Assert a probe transition flips readiness without failing liveness.
- Assert secrets do not appear in logs.
- Assert label cardinality stays bounded for a path with an ID.
