# AGENTS.md: contributor guidance

This file guides contributors and coding agents working on the repository. It is not an orchestration contract and does not define agents or runtime behavior.

## Repository purpose

`junamis-skills` is a standalone first-party Agent Skills library. Ready skills live in `skills/`; future skills live as real plans in `plans/skills/`. There is no installer, runtime, state engine, communication service or provider configuration.

## Working rules

- Read the closest `AGENTS.md` and the repository documentation before editing.
- Use a branch or worktree; never commit directly to `main`.
- Keep one skill per directory. A skill has exactly one implementation owner during a contribution.
- Do not edit another contributor's skill or plan while they are active on it.
- Do not edit `catalog/`, `schemas/`, `templates/`, root documentation or CI unless you own that shared resource.
- Preserve useful engineering knowledge. Remove runtime coupling, not the underlying technique.
- Never copy or bundle external skill content. External recommendations are links, not payloads.
- Do not add secrets, provider configuration, `.junamis/` paths, `.orchestrator/` paths, installer commands or mandatory agent personas.

## Validation

```bash
pnpm install --frozen-lockfile
pnpm check
```

Run the narrow validator for the area you changed first, then the full gate. Do not claim an unrun check passed.

## Plans and ready skills

- A planned skill is `plans/skills/<id>/PLAN.md` and contains no `SKILL.md`.
- A ready skill is `skills/<id>/SKILL.md` with metadata, sources, related IDs and an evaluation.
- A plan is promoted only after implementation, validation and independent review.
- The catalog status and path must match the actual artifact.

## Git

- Work on the current contribution branch. Do not force-push, rewrite history, move tags, modify releases or publish packages.
- Use the owner-supplied Git identity. Never read or write global Git configuration.
- Preserve unrelated changes in the working tree.

## License

By contributing, you agree that your contribution is licensed under the repository's MIT license.
