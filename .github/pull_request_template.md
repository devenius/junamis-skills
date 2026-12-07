## Summary

What changed, which catalog IDs are affected, and what "done" means.

## Change type

- [ ] Ready skill (`skills/<id>/`)
- [ ] Planned skill (`plans/skills/<id>/`)
- [ ] Catalog/schema/template
- [ ] Documentation
- [ ] Validation/CI
- [ ] Legacy removal

## Checks

- [ ] One implementation owner per skill; no concurrent edits to the same skill or plan.
- [ ] A planned skill has no `SKILL.md`; a ready skill has a valid `SKILL.md`, sources, related IDs and an evaluation.
- [ ] No external skill content, archive, lockfile or install command is included.
- [ ] No runtime/orchestration/provider/agent-definition content is included.
- [ ] Catalog relationships resolve; statuses and paths agree.
- [ ] `docs/refactor-inventory.md` still accounts for every affected legacy path.
- [ ] `pnpm check` passes.
- [ ] Historical `v1.2.0` tag/release is unchanged.
- [ ] The PR is ready for owner review; the contributor did not merge it or push to `main`.

## Validation output

```text
paste the exact commands and results
```

## Risk and rollback

What can break, and how to undo it.
