# Rails architecture failure modes

Load this when a structural smell needs a diagnosis and a safe migration path.

## Diagnosis table

| Symptom | Likely cause | Detect | Recovery |
|---|---|---|---|
| Controller action is 50+ lines | Orchestration, validation, persistence and rendering in one place | Read the action; count collaborators | Extract a form object for input, a service for the workflow, a serializer for output |
| Model callback sends email or calls an API | Side effects in `after_save`/`after_create` | `rg "after_(save\|create\|update)" app/models` | Move to `after_commit` or an idempotent job |
| Same rule in model and service | Duplicated invariant | Search for the validation/message | Keep one owner; delete the copy |
| Service classes with one-line bodies | Pattern applied mechanically | Count methods per class | Collapse into model/query or merge related services |
| Models are attribute bags | Anemic domain | `rg "Service" app/services`; models have few methods | Move invariants back to models and value objects |
| Concern used by one class | Premature abstraction | `rg "include ConcernName"` | Make it a private method or drop it |
| Concern assumes host callbacks | Hidden coupling | Test the concern with a minimal host | Declare requirements or use composition |
| Two namespaces require each other | Cyclic dependency | Boot error or load-order fragility | Extract a shared lower-level object or an event |
| Engine reaches into host models | Fake isolation | `rg "::(User\|Account)" components/` | Define a public interface or pass objects in |
| Domain reads `Rails.env` or `Rails.configuration` | Framework leak | `rg "Rails\\.(env\|configuration)" app/models app/services` | Inject the value; keep env checks in adapters |
| Test boots HTTP to check a rule | Boundary in the wrong place | Test setup shows a request | Pass actor/context explicitly; unit-test the rule |
| Presenter triggers queries | Lazy association walking in a view | Query count in a request test | Preload in the query object; use `strict_loading` |
| Initializer autoloads app code | Boot-order assumption | Deprecation or reload error | `config.to_prepare` or lazy reference |
| Configuration grab bag | Domain rules in `config.x` | Search `config.x` usage | Move domain constants into the domain |

## Migration strategies

### From fat controller to form object plus service

1. Add a request test that captures current status codes and side effects.
2. Introduce a form object for parameter parsing and request-shaped validation; keep the controller calling it.
3. Extract the multi-model workflow into a service with one transaction.
4. Keep rendering in the controller (or a serializer).
5. Delete the old private methods one at a time, running the request test after each.
6. Add a unit test for the service with fake adapters.

### From callback to after_commit/job

1. Identify the effect and whether it must be exactly once.
2. Move to `after_commit` first, preserving inline semantics.
3. Add an idempotency key or a unique job constraint.
4. Enqueue a job and test that a rollback does not enqueue.
5. Remove the old callback.

### From monolith to engine

1. Prove the subsystem has its own routes, models, views and tests.
2. Extract the namespace inside the app first; run it for a release.
3. Move files into an engine with `isolate_namespace` and a public API.
4. Install its migrations into the host and verify the release order.
5. Only then consider reusing it elsewhere.

## Unsafe moves

- Renaming a model or table used by a running deploy without an expand/contract plan.
- Moving a callback to a job while old and new code both run; duplicates follow.
- Splitting a transaction into two services without an outbox.
- Changing authorization while extracting a service; keep the policy call on every path.
- Adding an engine whose migrations are not in the release procedure.

## Reporting

State the smell, the evidence, the boundary chosen, the dependency direction before and after, the tests that pass, and the coupling that remains. Do not claim the architecture is "clean"; describe what changed and what did not.
