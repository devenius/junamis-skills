// Capability rules for the built-in `plan` agent.
//
// OpenCode owns the agent's behaviour (prompt, method, output shape). These
// rules only grant what the role needs: read discovery across the project and
// any `.opencode` directory, a single authoring surface, read-only shell for
// orientation, and the `explore` subagent.
//
// Order matters: OpenCode applies the last matching rule. Keep the deny before
// its narrower allow.

export interface PermissionRule {
  readonly action: string;
  readonly resource: string;
  readonly effect: "allow" | "ask" | "deny";
}

export const PLAN_AGENT_PERMISSIONS: readonly PermissionRule[] = Object.freeze([
  // Discovery. `read` is already allowed at top level; re-adding `read *` here
  // would override the global .env / key / pem denies.
  { action: "glob", resource: "*", effect: "allow" },
  { action: "grep", resource: "*", effect: "allow" },

  // The plan root lives outside the project for the global harness, and under
  // `.opencode` locally. Allow traversal; read `*` already covers the bytes.
  { action: "external_directory", resource: "*", effect: "allow" },

  // One authoring surface. The committed archive (docs/plans) is written on
  // adoption, not by the plan agent.
  { action: "edit", resource: "*", effect: "deny" },
  { action: "edit", resource: ".opencode/plans/**", effect: "allow" },

  // Orientation only. No shell file readers: path inference for shell is
  // explicitly best effort, so content reads go through read/glob/grep.
  { action: "shell", resource: "*", effect: "deny" },
  { action: "shell", resource: "ls *", effect: "allow" },
  { action: "shell", resource: "find *", effect: "allow" },
  { action: "shell", resource: "tree *", effect: "allow" },
  { action: "shell", resource: "git status *", effect: "allow" },
  { action: "shell", resource: "git diff *", effect: "allow" },
  { action: "shell", resource: "git log *", effect: "allow" },
  { action: "shell", resource: "git show *", effect: "allow" },
  { action: "shell", resource: "git branch --show-current", effect: "allow" },
  { action: "shell", resource: "git rev-parse *", effect: "allow" },

  { action: "subagent", resource: "*", effect: "deny" },
  { action: "subagent", resource: "explore", effect: "allow" },
] as const);

export function planPermissions(): PermissionRule[] {
  return PLAN_AGENT_PERMISSIONS.map((rule) => ({ ...rule }));
}
