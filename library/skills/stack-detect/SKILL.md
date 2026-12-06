---
name: stack-detect
version: "1.0.0"
idempotent: true
description: Use when a request names a stack or language the library does not cover directly, such as Python, Go, Rust, Vue, or Svelte. Detects the real stack from the repo, then routes to an installed skill or names the missing capability. Read-only.
---

# stack-detect

Detect the stack before routing. Do not guess from a word in the request.

## Steps

1. Read the manifests and config files: `package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, lockfiles, framework config.
2. Report the language, framework, package manager, test runner, and build command you can prove.
3. Check the inventory for an internal or installed external skill that fits.
4. If one fits, return it as `next` with its owner.
5. If none fits, return `status: blocked` with one named capability gap. Do not improvise.

## Rules

- Read-only.
- One stack per run unless the repo is explicitly polyglot.
- Never install a tool to prove a claim.
- Never route a Python, Go, or Rust project to a JavaScript skill just because no better skill exists.

## Finish

```yaml
agent: stack-detect
job: detect the stack and route it
status: complete | blocked
artifacts: []
findings: []
decisions_owed: []
next: <skill, agent, user, or none>
```
