# Seams, compatibility, and rollout

A seam is a place where you can change behavior-independent structure without touching the rest of the system. Good refactors are a sequence of small seams, each compiled, tested, and reversible.

## Choosing a seam

| Seam | Use when | First step |
|---|---|---|
| Function extraction | A block has one nameable responsibility | Extract, call it in place, run tests |
| Module extraction | A cluster has its own data and dependencies | Move code behind a new module boundary, keep callers unchanged |
| Interface or adapter | Two implementations must coexist, or an external call needs isolation | Put the interface in front of both, route one caller |
| Parameter object | A signature has grown long or positional | Introduce the object, keep a wrapper for old callers during migration |
| Dependency injection | A hard dependency blocks testing or replacement | Pass the dependency in; default to the old one at the edge |
| Branch by abstraction | A large internal change must land gradually | Add the abstraction, implement old and new, switch wiring |
| Strangler | A whole path is being replaced | Route some traffic or callers to the new path, grow coverage, remove the old path |

Prefer the smallest seam that makes the next step safe. A seam that requires editing twenty files is a redesign, not a refactor.

## Safe extraction recipe

1. Read every caller of the code being moved.
2. Write or confirm tests at the current boundary.
3. Copy the code to the new location, leaving the old path delegating to it.
4. Run the suite. This step should be behavior-identical by construction.
5. Move callers over one group at a time, running tests after each group.
6. Delete the old path only when no caller or test uses it.
7. Search for dynamic references before deleting: string lookups, configuration keys, templates, reflection, generated code.

Splitting copy from cut keeps each step reversible. A move that also changes the signature is two steps pretending to be one.

## Renames and public surfaces

A rename is safe only when every consumer is updated in the same change or covered by a compatibility layer.

Before renaming or moving an exported symbol, route, config key, event, CLI flag, or serialized field:

1. Search the repository for the name, including strings and configuration.
2. Check whether the package, service, or schema is consumed outside the repository.
3. Decide the compatibility mechanism: re-export, alias, adapter, dual-write, or a deprecation window.
4. State the removal date or version, and record it where consumers look.

For published libraries, treat the public surface as a contract. A deprecation shim is cheaper than a breaking release. For internal modules, a repository-wide search is usually enough.

## Deprecation lifecycle

1. **Announce**: add the new shape, keep the old one working, document both.
2. **Warn**: emit a deprecation notice in logs, types, or docs where the consumer will see it. Keep the warning actionable: what to use instead and when the old path disappears.
3. **Migrate**: update first-party callers, then give external consumers a window.
4. **Remove**: delete the old path in a release that follows the stated policy, with a changelog entry.

Do not skip from announce to remove in one change unless the surface is provably unused and the project allows it.

## Branch by abstraction and strangler

- Keep the old implementation behind the same interface as the new one.
- Choose the implementation at one wiring point, not scattered through callers.
- Migrate in slices: one caller, one route, one tenant, one job type.
- Keep both paths tested while both exist; a path without tests is a liability.
- Remove the switch and the losing path when the migration is complete. A permanent switch is technical debt with a flag.

This is the right shape for framework migrations, storage changes, and rewrites that cannot land in one review.

## Schema and data shape

Use expand-contract, never a rename in place:

1. Expand: add the new column, field, or table; keep the old one.
2. Dual-write or backfill.
3. Switch reads to the new shape and verify.
4. Stop writing the old shape.
5. Contract: remove the old shape in a later change, after the rollback window.

A code refactor must not silently change stored data. If persistence shape changes, load `database-migrations` guidance and treat the work as a migration with its own verification and rollback.

## Rollout and rollback

Before a risky refactor:

- Define the rollback unit: one commit, one release, or one flag flip.
- Confirm the last known-good state and how to reach it.
- Keep old and new paths selectable while risk is high.
- Add observability for the new path before sending real traffic to it.
- State what data written by the new path would mean for the old path after rollback.

If the refactor cannot be rolled back without data loss, say so before rollout and let the user decide.

## Review checklist for a refactor diff

- Every step is independently understandable.
- No behavior change is hiding in a rename, move, or formatting change.
- Tests were added or confirmed before the structural change.
- Public surface changes have a compatibility path.
- Old paths are deleted only after all callers moved.
- The diff contains no unrelated fixes or dependency changes.
- Rollback is possible and documented.
