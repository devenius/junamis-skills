# Sources and version notes

## When to load this reference

Load when a claim depends on Fastify hook scope, decorator behavior, plugin metadata or TypeScript augmentation, or when recording what an architecture review inspected.

## Version anchors

| Component | Anchor at authoring | Note |
|---|---|---|
| Fastify | 5.12.8 (2026-11-02) | Stable; 6.0.0 at alpha.6 changes content-type and validation behavior |
| fastify-plugin | 6.0.1 | Metadata and peer range must match Fastify 5 |
| Node.js | 26.14.0 | Authoring environment; check the deployed line |
| TypeScript | Resolve from lockfile | Module augmentation semantics depend on the compiler configuration |
| `@fastify/*` plugins | Resolve from lockfile | Majors are not interchangeable across Fastify majors |

Read `package.json`, the lockfile and `npm ls` for the real inventory.

## Sources consulted (opened 2026-12-08)

| Source | Relevant content |
|---|---|
| Fastify, *Plugins* | `register` scope, DAG, inheritance, `fastify-plugin`, prefix caveat, `after`/`ready`. |
| Fastify, *Decorators* | Instance/request/reply decoration, duplicate-name throw, reference-type rejection, `getDecorator`/`setDecorator`. |
| Fastify, *Hooks* | Ten request/reply hooks in order, application hooks, scope, route-level hooks, early reply rules. |
| Fastify, *Server* | `register`, `after`, `ready`, `close`, `pluginTimeout`, `printPlugins`, `printRoutes`. |
| Fastify, *Routes* | Prefix, route options, route-level hooks. |
| Fastify, *TypeScript* | Module augmentation and typed plugins. |
| fastify-plugin | Scope override and version metadata. |

## Claims verified at the checked date

- `register` always creates a new scope; `fastify-plugin` removes it.
- Parent and sibling scopes cannot see a child's decorators; children inherit ancestors.
- Duplicate decorator names in one scope throw; a child may shadow a parent.
- `decorateRequest`/`decorateReply` reject reference types.
- All hooks except `onClose` are encapsulated; `onClose` runs child-first.
- `onListen` does not run under `inject()`/`ready()`.
- Route-level hooks run last in their category.
- `pluginTimeout` defaults to 10 seconds.
- `onError` must not send a response; an async hook that sends must `return reply`.

## Version-sensitive advice

| Advice | Check before use |
|---|---|
| Hook signature or availability | Fastify major; `handlerTimeout` and newer hooks are minor-specific |
| `fastify-plugin` metadata fields | Installed `fastify-plugin` major |
| Type augmentation interface names | Installed Fastify TypeScript declarations |
| `printPlugins()` output | Available in the installed major; treat as diagnostic |
| `preClose` behavior | Confirm in the installed 5.x docs |

## What does not count as evidence

- This file or the skill body as proof that a project's graph behaves a certain way.
- A runtime test that never asserts scope (only the happy route).
- A TypeScript build with `skipLibCheck` hiding declaration conflicts, presented as type safety.
- A shutdown claim without awaiting `close()` and observing `onClose`.
- A plugin tree inferred from filenames rather than `register` calls.
- Example snippets: illustrative, not executed as project tests.

## Recording a review

```text
Skill: fastify-architecture
Versions: <fastify, fastify-plugin, TypeScript, Node>
Tree: <root -> plugins with prefixes and encapsulation>
Mismatch: <owner scope vs consumer scope>
Decision: <encapsulated | fastify-plugin> because <blast radius>
Hooks moved: <hook, from scope, to scope>
Lifecycle: <resource, owner, onClose/preClose>
Evidence: <inject scope tests, shutdown test, typecheck>
Not verified: <runtime path, plugin, platform>
```

Update only with sources actually opened; keep the checked date.
