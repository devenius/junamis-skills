# Environments and secrets

Load when adding, scoping, rotating or debugging environment variables and secrets, or when deciding how preview and production should differ.

## Environment model

| Environment | Created by | Variables used | Domain behavior |
|---|---|---|---|
| Local | Developer | Development (pulled to `.env.local`) | Localhost |
| Preview | Branch push, PR, `vercel` without `--prod` | Preview, with branch overrides | Generated URL; protected and `noindex` by default |
| Production | Production branch push, `vercel --prod` | Production | Production domains |
| Custom | Configured by Pro/Enterprise | Imported or its own | Optional attached domain |

The first deployment of a project is production regardless of branch. Preview and production are separate trust domains; a preview should not hold production credentials.

## Config versus Secret

- **Config**: readable to authorized team members. Use for non-sensitive settings such as feature flags or public URLs.
- **Secret**: write-only after saving. Use for API keys, tokens, passwords and signing keys.

From the CLI, `vercel env add` accepts `--type config|secret` (or `--sensitive`/`--no-sensitive`); `vercel env update` accepts `--type` and `--sensitive`. Conflicting flags error.

## Sizing

- Total across all variables per deployment: 64 KB for Node.js, Python, Ruby, Go and similar runtimes; no single variable larger.
- Edge functions and middleware: 5 KB per variable.
- Maximum 1000 variables per environment per project.

A large certificate or JWT may fit the total but exceed the Edge per-variable limit.

## Scope and precedence

- A variable can target one or more environments.
- Preview variables apply to all non-production branches unless a branch is selected.
- Branch-specific Preview values override other Preview values with the same name.
- Custom environments can import values from another environment and then diverge.
- Integration-provided variables follow the environments selected when the resource was connected.

## Changes apply to new deployments only

Editing or removing a variable does not affect a running deployment. Redeploy after any change. When debugging "the variable is wrong", compare the deployment's build time with the variable's update time before anything else.

## Build-time versus runtime

- Next.js inlines `NEXT_PUBLIC_`-prefixed values into the client bundle at build time. Dynamic lookups such as `process.env[name]` are not inlined.
- Server code reads variables at runtime from `process.env`.
- A variable needed by both must be set for the environment that builds and, if read at runtime, the environment that runs.

## Rotation without downtime

1. Add the new value under a new name or update the Secret.
2. Redeploy so the new deployment uses it.
3. Verify the dependent behavior in preview, then production.
4. Revoke the old credential at the provider.
5. Remove the old value.
6. Record what was rotated, when and by whom.

Never paste a secret into a report, log or commit. If a secret is exposed, treat it as compromised: rotate first, then investigate.

## Debugging checklist

- Is the variable present in the correct environment?
- Is the type correct (Config versus Secret) and the value non-empty?
- Was the deployment created after the change?
- Is the name exactly right, including the framework's public prefix?
- Is the code reading it statically?
- Is a branch override or custom environment changing the value?
- Does the Edge runtime's per-variable limit explain a truncation?
