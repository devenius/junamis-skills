# Entrypoints and monorepo tooling

An entrypoint is where execution actually starts. A lockfile tells you what is available; an entrypoint tells you what runs. In a monorepo, the second question is which package a command belongs to and which tool orchestrates it.

## Finding entrypoints per stack

| Ecosystem | Declared entry | Confirm by |
|---|---|---|
| Node.js | `main`, `module`, `exports`, `bin`, `scripts` | Reading the file, checking the framework's routing convention |
| TypeScript | `exports` map, `tsconfig` paths | Resolving the built or source file, checking the dev runner |
| Python | `[project.scripts]`, `[project.entry-points]`, `if __name__ == "__main__"`, ASGI/WSGI app object | Reading the module, checking the framework config |
| Go | `package main` with `func main`, `cmd/*/main.go` | Listing `main` packages, not every `.go` file |
| Rust | `src/main.rs`, `src/bin/*.rs`, `[[bin]]`, `[lib]` | Reading the manifest and targets |
| Java/Kotlin | `public static void main`, Spring Boot main class, `@SpringBootApplication` | Reading the build plugin config |
| .NET | `Program.cs`, `*.csproj` `OutputType` | Reading the project file |
| Containers | `CMD`, `ENTRYPOINT`, `HEALTHCHECK` | Reading the Dockerfile and compose service |

## Beyond the web server

A repository usually has more than one entrypoint. Enumerate:

- HTTP/API server and its route registration.
- Background workers and queue consumers.
- Scheduled jobs and cron definitions.
- CLI commands and admin tools.
- Database migrations and seed scripts.
- Build and code-generation tasks.
- Webhook handlers.
- Container entry scripts that choose among the above.

If you list only the server, you have half the entrypoints. Search for worker, job, consumer, cron, cli, command, migrate and seed conventions, then confirm each in a manifest or file.

## Framework configuration

Framework config is evidence only when something loads it. For each config file (`next.config.*`, `vite.config.*`, `nuxt.config.*`, `angular.json`, `django` settings, `settings.gradle`, `application.yml`, `pyproject` tool tables):

1. Name the file.
2. Name the entrypoint or script that reads it.
3. Note the runtime-affecting settings (output mode, base path, aliases, server port, environment selection).
4. Distinguish active config from examples or dead copies.

A config file with no loader is a stale artifact, not proof of a framework.

## Monorepo tooling

| Tool | Evidence | Governs |
|---|---|---|
| pnpm workspaces | `pnpm-workspace.yaml`, `workspace:` protocol | Package linking, recursive scripts, shared lockfile |
| npm workspaces | `package.json` `workspaces`, `package-lock.json` | Package linking and root lockfile |
| Yarn workspaces | `package.json` `workspaces`, `yarn.lock`, `.yarnrc.yml` | Package linking, PnP or node-modules linker |
| Bun workspaces | `package.json` `workspaces`, `bun.lock*` | Package linking |
| Nx | `nx.json`, `project.json`, `nx` dependency | Task graph, caching, affected commands |
| Turborepo | `turbo.json`, `turbo` dependency | Task pipeline and caching |
| Lerna | `lerna.json` | Versioning and publishing |
| Rush | `rush.json` | Install and build orchestration |
| Go workspace | `go.work` | Multi-module resolution |
| Cargo workspace | root `Cargo.toml` `[workspace]`, `Cargo.lock` | Shared resolution and target dir |
| Gradle multi-project | `settings.gradle(.kts)`, `include(...)` | Project graph and build lifecycle |
| Maven reactor | root `pom.xml` `<modules>` | Module build order |
| uv workspace | `[tool.uv.workspace]`, shared `uv.lock` | Editable workspace members |
| Nix / Bazel / Buck | `flake.nix`, `WORKSPACE`, `MODULE.bazel`, `BUCK` | Hermetic build graph |

Rules:

- The orchestrator is not the package manager. Nx or Turborepo can sit on top of pnpm; record both.
- The root lockfile may cover every workspace member. Name it once and say which members it covers.
- A package can have its own lockfile in a nested workspace. Report it rather than silently merging.
- `affected` and cached tasks are only as correct as the declared inputs; note if the graph is hand-maintained.

## Commands that actually exist

Repeat a command only after confirming it:

```bash
node -e 'console.log(Object.keys(require("./package.json").scripts||{}))'
# or read the scripts block directly
```

For other ecosystems, read the task section of the manifest (`[tasks]`, Makefile targets, Gradle tasks) rather than assuming a conventional command. If the README and the manifest disagree, report the drift and prefer the manifest.

## Report template

```markdown
# Entrypoints and orchestration: <scope>

## Entrypoints
| Kind | Path | Declared in | Runtime |

## Framework config
| File | Loaded by | Active? | Runtime effect |

## Workspace tooling
| Tool | Evidence | Governs | Notes |

## Existing commands
| Purpose | Command | Source | Verified |
|---|---|---|---|
| install | | | |
| build | | | |
| test | | | |
| run | | | |
```

## Common traps

- Reporting one entrypoint for a multi-process application.
- Treating a config file as active without a loader.
- Confusing the task orchestrator with the package manager.
- Repeating a README command that the manifest does not define.
- Ignoring nested workspaces and their own lockfiles.
- Assuming a `scripts` key exists because the convention usually provides one.
