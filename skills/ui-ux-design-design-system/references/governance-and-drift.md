# Governance and drift

## When to load this reference

Load when setting review, versioning, deprecation, adoption or drift-detection policy, or when design and code disagree and someone must decide which is authoritative.

## Governance model

A design system without an owner decays into a style guide. Define:

| Decision | Who decides | Evidence required |
|---|---|---|
| Add a primitive | Foundation owner | Real need in at least two consumers |
| Add or change a semantic token | System maintainer + review | Use case, contrast check, migration note |
| Add a component | System maintainer + accessibility review | Anatomy, states, docs, tests |
| Add a variant | Component owner | Why tokens or composition cannot express it |
| Deprecate or remove | Maintainer, announced | Consumer count, migration path, window |
| Breaking release | Release owner | Changelog, codemod or alias period |

Keep the group small and the process written down. A system that anyone can change without review is a shared folder, not a system.

## Versioning

Treat the token file and the component library as public APIs:

- **Major** for a rename or removal that breaks consumers, a changed token meaning, or a removed variant.
- **Minor** for new tokens, components or variants that are backward compatible.
- **Patch** for value corrections that do not change intent (a broken contrast fix is a patch; changing `color-danger` to mean warning is a major).

Every release needs a changelog entry: what changed, why, who is affected, and how to migrate. Generated artifacts should be marked generated and never edited by hand.

## Deprecation

1. Mark the old token/component `$deprecated` (with a reason and a replacement where the format supports it).
2. Emit a build or lint warning in consumer projects.
3. Publish a migration note and, where feasible, a codemod.
4. Measure remaining consumers.
5. Remove only after the window closes and the count is acceptable.

Never delete in the same release that announces a replacement.

## Adoption

- Publish an allowlist of approved components and tokens.
- Measure adoption by counting references to old names, not by asking teams.
- Make the approved path the easy path: good docs, working examples, codemods.
- Distinguish "not adopted yet" from "intentionally exempt"; record exemptions with an owner and a review date.

## Drift

Drift is any divergence between the design source, the token file and the shipped code. It is normal; unmeasured drift is the problem.

Sources of drift:

- A designer changes a value in the design file without a token update.
- An engineer hard-codes a hex "temporarily".
- A token is renamed in code but not in design.
- A theme overrides a layer it was not supposed to.
- A dependency upgrades and changes a default.

Detection:

- Diff design exports against the token file on a schedule.
- Lint for raw literals in product code where a token should be used.
- Snapshot rendered surfaces per theme and compare.
- Generate documentation from the source so docs cannot drift silently.

Reconciliation: name the authoritative source for each artifact, produce a concrete diff, and decide per item to update the source or the consumer. "Design is right" and "code is right" are both answers, but only with evidence.

## Metrics

Useful, honest measures:

- percentage of product code using semantic tokens;
- number of raw literals in product code;
- consumers of deprecated names over time;
- drift items open, with age;
- time from proposed token to released token.

Avoid vanity metrics such as total token count, which reward duplication.

## Checklist

- [ ] Ownership and approval rules are written.
- [ ] Semantic versioning and changelog are in use.
- [ ] Deprecation has a warning, a migration path and a window.
- [ ] Adoption and exemption are measured.
- [ ] Drift is detected automatically and reconciled with a diff.
