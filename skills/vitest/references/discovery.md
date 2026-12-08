# Discovery

Establish these facts before recommending anything. A Vitest answer that does not name the versions and the authoritative config is a guess.

## Version matrix

| Tool | How to read it | Why it matters |
|---|---|---|
| Vitest | `npx vitest --version`, lockfile, `package.json` | Config keys, pool defaults, projects/workspace, coverage and mock APIs change by major |
| Vite | `npx vite --version`, lockfile, peer range | Vitest uses Vite's transform and resolution; Vite majors change plugin and environment APIs |
| Node.js | `node -v`, `.nvmrc`, `engines`, CI image | Pools, ESM loader behaviour and native modules depend on it |
| TypeScript | `npx tsc --version`, `tsconfig*.json` | Paths, project references and type tests |
| Package manager | lockfile, `packageManager` | Workspace layout and script invocation |
| DOM/test libs | `package.json` | jsdom vs happy-dom vs browser mode; Testing Library and user-event versions |

Verified anchors on 2026-12-08: Vitest 5.1.2, Vite 8.4.2, Node.js 26.14.0 LTS. These are anchors for the documentation, not assumptions about the project.

## Config precedence

Check, in this order:

1. CLI flags (`--config`, `--environment`, `--pool`, `--project`, `--coverage`).
2. The explicitly loaded config file, or the discovered `vitest.config.*` / `vite.config.*` with a `test` block.
3. Project-level configuration (inline `projects`, project config files, or a legacy workspace file).
4. Defaults from the installed Vitest version.
5. Plugin-injected values (`config` and `configResolved` hooks can change aliases, define values and environments).

Vitest resolves `vitest.config.*` before `vite.config.*`. If both exist, the `test` block in `vite.config.*` may be ignored. Confirm rather than assume: run with `--config` explicitly, or print the resolved config.

## Questions

1. Which file does the CLI load? Which file does the IDE load?
2. Does the app define aliases in Vite, in tsconfig, or in both? Do they agree?
3. Which environment runs each test file, and does the code need real layout, only DOM APIs, or plain Node?
4. Which pool, isolation and worker count does CI use? Are they the same locally?
5. Which command reproduces the failure with the fewest files?
6. Is the failure in resolution/configuration, or in test behaviour?
7. What would count as fixed: a named test passing, a project passing, or the CI command passing?

## Useful probes

```bash
npx vitest --version
npx vite --version
npx vitest run --project <name> <file>       # one project, one file
npx vitest run --no-file-parallelism          # order dependence
npx vitest run --no-isolate                  # diagnostic only
npx vitest run --reporter=verbose
DEBUG=vitest:projects npx vitest run          # project resolution
```

Record the exact command and output. "It works locally" is not evidence when CI uses a different config, pool or Node version.
