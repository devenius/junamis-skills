# Composition model

The catalog uses six kinds: `language`, `framework`, `integration`, `domain`, `workflow` and `capability`. Families are entry points; capabilities are independently selectable children. Relationships are advisory and never trigger automatic recursive loading.

## Selection rules

1. Discover the actual stack, versions and task before selecting skills.
2. Load a family when the task is broad or the technology is not yet identified.
3. Load a capability when the task is narrow and the technology is known.
4. Add cross-domain capabilities only when the task requires them. A navigation component does not need state management, backend or deployment.
5. A framework skill owns adaptations and differences, not a copy of its dependencies. For example, `nextjs-backend` links to backend validation, authorization and transaction guidance instead of restating it.
6. Project, owner and platform safety rules take precedence. A specific skill may supersede a general recommendation only when it says so and gives the reason.

## Canonical homes

Some canonical homes are planned at this refactor. When a named home is not ready, use the family/ready-skill fallback and record the gap; do not present the missing guidance as implemented.

| Concern | Canonical home |
|---|---|
| Destructive actions and approvals | `software-engineering` (`references/safe-operations.md`) |
| Correctness review and severity | `software-engineering-code-review` |
| Test strategy | `testing` |
| Secret handling | `security-secrets` |
| Authorization | `authentication-authorization` |
| Database transactions | `database-transactions` |
| Deployment verification | `devops-deployment` |
| Incident response / rollback | `reliability-incident-response`, `reliability-rollback` |
| Documentation provenance | `technical-documentation-research` |
| Skill authoring | `technical-documentation-skill-authoring` |

## Examples

- Accessible responsive navigation → `frontend-navigation`, `frontend-accessibility`, `frontend-layout`, plus the detected framework component skill. Do not load state management, backend or deployment.
- Checkout server action in Next.js → `nextjs-backend`, `backend-validation`, `authentication-authorization`, `database-transactions`. Do not load the whole backend catalog.
- UI loading skeleton → `frontend-feedback`, `frontend-components`, plus the detected framework. Do not load backend.
- NestJS queue worker → `nestjs-workers`, `bullmq-jobs`, `message-queues-design`, `observability-logging`. Do not load unrelated frontend skills.

## Anti-patterns

- Loading every child of a family.
- Copying shared rules into each framework skill.
- Treating `related` as a transitive dependency.
- Creating a skill whose only content is a link to another skill.
