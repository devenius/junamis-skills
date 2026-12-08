# Eloquent and relationships

## When to load this reference

Load when designing or reviewing models, relationships, scopes, casts or serialization. It assumes the installed Laravel version has been read from `composer.lock`; method availability differs between majors.

## Model shape

- One model per aggregate root. Keep persistence concerns in the model, orchestration in an action or service, and transport mapping in a resource.
- Declare `$fillable` for every field a user may set. Never rely on `$guarded = []`; use `Model::preventSilentlyDiscardingAttributes()` in local and test environments to catch a dropped key.
- Set `$casts` (or the `casts()` method in newer majors) for dates, enums, booleans, decimals, arrays and encrypted values. A cast is a contract with the column type; test the round-trip.
- Prefer a value object or a dedicated cast over a magic accessor that mutates unrelated attributes.
- Do not put authorization in a model accessor. Ownership checks belong in policies (`laravel-security`).

## Relationship checklist

| Relation | Declare both sides | Watch for |
|---|---|---|
| `hasMany` / `belongsTo` | Yes | Missing inverse, foreign key not indexed |
| `belongsToMany` | Usually | Pivot columns, timestamps, duplicate rows |
| `hasOneThrough` / `hasManyThrough` | As needed | Wrong intermediate key |
| `morphMany` / `morphTo` | Yes | `*_type` values that are class names, index on type + id |
| `morphToMany` | Yes | Pivot table and morph map consistency |
| `hasOne` | Yes | Silent `null` when the row is missing |

Rules:

- Name relationships by domain meaning (`invoices`, `owner`), not by table (`invoiceTable`).
- Constrain eager loads with a closure when only a subset is rendered: `with(['comments' => fn ($q) => $q->latest()->limit(5)])`.
- Prefer `withCount`/`withSum` over loading a collection to count it.
- Use `whereBelongsTo($model)` when the installed version supports it, instead of hand-writing the key.
- Define a morph map for polymorphic relations so stored type strings are stable across renames.

## Scopes and query objects

- A local scope (`scopeActive`) is a reusable predicate with a clear name. It must not depend on request state.
- A global scope is a policy-like filter (for example tenant or soft-delete). Document it, allow an escape hatch, and never hide an authorization decision inside one.
- When a query grows beyond a few clauses, move it to a dedicated query object or builder class that returns a typed result. Controllers should not compose joins.

## Serialization

- API responses use a resource or DTO, not the raw model. Select explicit fields.
- Hide internal columns (`$hidden`) as defense in depth, but do not depend on it as the only guard.
- Watch recursive relation serialization and lazy-loaded relations that trigger queries during `toArray()`.
- Dates: choose one time zone at the boundary (UTC storage is the common default) and format at the edge.

## Common mistakes

| Mistake | Consequence | Fix |
|---|---|---|
| Broad `$fillable` | Privilege escalation | Explicit list, validated input |
| Accessor queries another model | Hidden N+1 | Eager-load or compute in SQL |
| Missing inverse relation | Extra queries, wrong counts | Declare `belongsTo` |
| Enum stored as string without cast | Comparisons fail | Cast to the enum |
| Global scope hiding tenant filter | Cross-tenant read | Keep the predicate visible and test it |
| `->get()` on a relation in Blade | Per-row query | `with()` in the controller |

## Verification

- A test that asserts query count for a list page stays constant as rows grow.
- A factory-created graph that exercises each relationship and asserts the inverse.
- A serialization test that asserts the resource shape and omits internal columns.
