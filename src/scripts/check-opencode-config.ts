// Validates the shipped opencode.json against the reviewed V2 invariants.
//
// The file is external input: it is parsed as `unknown` and only becomes typed
// once every rule below has proved its shape.

import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { errorMessage, isRecord, isString, parseJsonUnknown } from "../types/index.js";
import { isUnknownArray, packageRoot } from "./support.js";

// V1 keys are accepted-but-inert or translated by OpenCode, so a file can look
// configured while a field does nothing. The shipped file must be V2-only.
const V1_ONLY_KEYS: readonly string[] = [
  "permission",
  "tools",
  "lsp",
  "share",
  "autoupdate",
  "agent",
  "provider",
  "plugin",
  "command",
  "reference",
  "snapshot",
  "attachment",
];

const EFFECTS = new Set(["allow", "ask", "deny"]);

// The shipped file may name only these reviewed plugins. Adding a third-party
// package is a security decision: extend this list together with SECURITY.md.
const ALLOWED_PLUGINS: readonly string[] = ["@ghilteras/opencode-model-fallback"];

// The shipped file may declare only these reviewed MCP servers. V2 nests them
// under `mcp.servers`; a remote server is { type: "remote", url }.
const ALLOWED_MCP_SERVERS: readonly string[] = ["upstash"];

// A provider/model reference, e.g. "opencode-go/kimi-k3".
const MODEL_REF = /^[^/#\s]+\/[^#\s]+$/;

export const HARD_DENY_POLICIES: readonly string[] = [
  "shell:git push origin main",
  "shell:git push origin main *",
  "shell:git push origin HEAD:main",
  "shell:git switch main",
  "shell:git checkout main",
  "shell:git branch -d main",
  "shell:git branch -D main",
  "shell:git push --force *",
  "shell:git push -f *",
  "shell:git push --force-with-lease *",
  "shell:git commit --no-verify *",
  "shell:gh pr merge",
  "shell:gh pr merge *",
  "shell:git reset --hard *",
  "shell:git clean *",
  "shell:sudo *",
  "shell:rm -rf *",
  "shell:npm publish *",
  "shell:pnpm publish *",
  "shell:vercel * --prod*",
  "shell:kubectl delete *",
  "shell:terraform apply *",
  "shell:terraform destroy *",
  "edit:*.env",
];

/** One permission rule, after `validateConfig` has proved its shape. */
export interface PermissionRule {
  readonly action: string;
  readonly resource: string;
  readonly effect: string;
}

function fail(message: string): never {
  throw new Error(message);
}

// OpenCode matches whole values: `*` matches zero or more characters including
// `/`, and `?` matches exactly one character.
function globToRegExp(pattern: string): RegExp {
  let source = "";
  for (const character of pattern) {
    if (character === "*") source += ".*";
    else if (character === "?") source += ".";
    else source += character.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
  }
  return new RegExp(`^${source}$`);
}

// Last matching rule wins. A rule with action `*` applies to every action.
export function effectFor(
  permissions: readonly PermissionRule[],
  action: string,
  resource: string,
): string | null {
  let effect: string | null = null;
  for (const rule of permissions) {
    if (rule.action !== action && rule.action !== "*") continue;
    if (!globToRegExp(rule.resource).test(resource)) continue;
    effect = rule.effect;
  }
  return effect;
}

// Exported so tests can exercise each invariant directly as well as through the CLI.
export function validateConfig(config: unknown): unknown {
  if (!isRecord(config)) fail("config must be a JSON object");

  for (const key of V1_ONLY_KEYS) {
    if (key in config) fail(`V1-only key is not allowed in opencode.json: ${key}`);
  }

  const rawPermissions = config["permissions"];
  if (!isUnknownArray(rawPermissions) || rawPermissions.length === 0) {
    fail("permissions must be a non-empty array");
  }

  const permissions: PermissionRule[] = [];
  for (const [index, rawRule] of rawPermissions.entries()) {
    if (!isRecord(rawRule)) fail(`permissions[${index}] must be an object`);
    const action = rawRule["action"];
    if (!isString(action) || action.length === 0) {
      fail(`permissions[${index}].action must be a non-empty string`);
    }
    const resource = rawRule["resource"];
    if (!isString(resource)) fail(`permissions[${index}].resource must be a string`);
    const effect = rawRule["effect"];
    if (!isString(effect) || !EFFECTS.has(effect)) {
      fail(`permissions[${index}].effect must be allow, ask, or deny`);
    }
    permissions.push({ action, resource, effect });
  }

  const baseline = permissions[0];
  if (!baseline || baseline.action !== "*" || baseline.resource !== "*" || baseline.effect !== "ask") {
    fail('permissions[0] must be { "action": "*", "resource": "*", "effect": "ask" }');
  }

  const expect = (action: string, resource: string, expected: string): void => {
    const effect = effectFor(permissions, action, resource);
    if (effect !== expected) {
      fail(`${action} ${resource} must be ${expected} (found ${effect ?? "no matching rule"})`);
    }
  };

  expect("read", "src/index.js", "allow");
  expect("read", ".env", "deny");
  expect("read", ".git/config", "deny");
  expect("read", ".git/modules/x", "deny");

  expect("edit", "src/index.js", "allow");
  expect("edit", ".env", "deny");

  expect("glob", "src/index.js", "allow");
  expect("glob", ".env", "deny");
  expect("grep", "TODO", "allow");
  expect("grep", ".env", "deny");

  expect("external_directory", "/etc/passwd", "deny");
  expect("external_directory", "/tmp/opencode/work", "allow");
  expect("external_directory", ".worktrees/task/file", "allow");

  expect("shell", "echo hi", "ask");
  expect("shell", "junamis-orchestrator boot", "allow");
  expect("shell", "node scripts/orchestrator-state.mjs boot", "allow");
  expect("shell", "git status", "allow");
  expect("shell", "pnpm test", "allow");
  expect("shell", "git fetch origin", "allow");
  expect("shell", "git branch --show-current", "allow");
  expect("shell", "git switch -c task/foo", "allow");
  expect("shell", "git checkout -b task/foo", "allow");
  expect("shell", "git merge task/foo", "allow");
  expect("shell", "git merge --no-ff task/foo", "allow");
  expect("shell", "git merge --abort", "allow");
  expect("shell", "git push origin task/foo", "allow");
  expect("shell", "git worktree add .worktrees/foo -b task/foo task/bar", "allow");
  expect("shell", "gh pr create --base main", "allow");
  expect("shell", "gh pr checks", "allow");
  expect("shell", "cat .env", "deny");

  expect("webfetch", "https://example.com", "ask");
  expect("webfetch", "https://opencode.ai/docs", "allow");

  expect("websearch", "anything", "ask");
  expect("websearch", "opencode.ai docs", "allow");

  expect("browser", "*", "deny");
  expect("execute", "*", "allow");

  const readDenyCount = permissions.filter(
    (rule) => rule.action === "read" && rule.effect === "deny",
  ).length;
  if (readDenyCount < 30) fail(`read deny rules: found ${readDenyCount}, need at least 30`);

  // The allowlist must not open plaintext HTTP or user-content hosting.
  for (const rule of permissions) {
    if (rule.resource.startsWith("http://")) {
      fail(`permission resource must not use plaintext HTTP: ${rule.resource}`);
    }
    if (rule.resource.includes(".vercel.app") || rule.resource.includes(".netlify.app")) {
      fail(`permission resource must not use user-content hosting: ${rule.resource}`);
    }
  }

  const mcp = config["mcp"];
  if (!isRecord(mcp) || !isRecord(mcp["servers"])) {
    fail("mcp.servers must be an object");
  }
  for (const [name, server] of Object.entries(mcp["servers"])) {
    if (!ALLOWED_MCP_SERVERS.includes(name)) {
      fail(`mcp.servers may only declare reviewed servers: ${ALLOWED_MCP_SERVERS.join(", ")}`);
    }
    if (!isRecord(server) || server["type"] !== "remote" || !isString(server["url"])) {
      fail(`mcp.servers.${name} must be { type: "remote", url }`);
    }
  }

  const plugins = config["plugins"];
  if (!isUnknownArray(plugins)) fail("plugins must be an array");
  for (const [index, entry] of plugins.entries()) {
    if (!isString(entry) || !ALLOWED_PLUGINS.includes(entry)) {
      fail(`plugins[${index}] must be one of the reviewed plugins: ${ALLOWED_PLUGINS.join(", ")}`);
    }
  }

  // Per-agent configuration. A model is optional: an agent without one
  // inherits the parent session model. When a model is present it must be a
  // provider/model string (or the expanded object form OpenCode accepts).
  const agents = config["agents"];
  if (agents !== undefined) {
    if (!isRecord(agents)) fail("agents must be an object");
    for (const [name, rawAgent] of Object.entries(agents)) {
      if (!isRecord(rawAgent)) fail(`agents.${name} must be an object`);
      const mode = rawAgent["mode"];
      if (mode !== undefined && mode !== "primary" && mode !== "subagent" && mode !== "all") {
        fail(`agents.${name}.mode must be primary, subagent, or all`);
      }
      const model = rawAgent["model"];
      if (model !== undefined) {
        if (isString(model)) {
          if (!MODEL_REF.test(model)) fail(`agents.${name}.model must be a provider/model string`);
        } else if (isRecord(model)) {
          if (!isString(model["providerID"]) || !isString(model["model"])) {
            fail(`agents.${name}.model object needs providerID and model strings`);
          }
        } else {
          fail(`agents.${name}.model must be a provider/model string or an object`);
        }
      }
      const fallbacks = rawAgent["fallback_models"];
      if (fallbacks !== undefined) {
        if (!isUnknownArray(fallbacks) || fallbacks.length === 0) {
          fail(`agents.${name}.fallback_models must be a non-empty array`);
        }
        for (const [index, candidate] of fallbacks.entries()) {
          if (!isString(candidate) || !MODEL_REF.test(candidate)) {
            fail(`agents.${name}.fallback_models[${index}] must be a provider/model string`);
          }
        }
      }
      const agentPermissions = rawAgent["permissions"];
      if (agentPermissions !== undefined) {
        if (!isUnknownArray(agentPermissions)) fail(`agents.${name}.permissions must be an array`);
        for (const [index, rawRule] of agentPermissions.entries()) {
          if (!isRecord(rawRule)) fail(`agents.${name}.permissions[${index}] must be an object`);
          if (!isString(rawRule["action"]) || !isString(rawRule["resource"])) {
            fail(`agents.${name}.permissions[${index}] needs action and resource strings`);
          }
          const effect = rawRule["effect"];
          if (!isString(effect) || !EFFECTS.has(effect)) {
            fail(`agents.${name}.permissions[${index}].effect must be allow, ask, or deny`);
          }
        }
      }
    }

    const orchestrator = agents["orchestrator"];
    if (isRecord(orchestrator)) {
      const orchestratorPermissions = orchestrator["permissions"];
      const merged = [
        ...permissions,
        ...(isUnknownArray(orchestratorPermissions)
          ? orchestratorPermissions.filter(isRecord).map((rule) => ({
            action: isString(rule["action"]) ? rule["action"] : "",
            resource: isString(rule["resource"]) ? rule["resource"] : "",
            effect: isString(rule["effect"]) ? rule["effect"] : "",
          }))
          : []),
      ];
      if (effectFor(merged, "edit", "opencode.json") !== "ask") {
        fail("agents.orchestrator.permissions must ask before editing the project opencode.json");
      }
      if (effectFor(merged, "edit", "~/.config/opencode/opencode.json") !== "deny") {
        fail("agents.orchestrator.permissions must leave the global opencode.json denied");
      }
      if (effectFor(merged, "edit", "src/index.js") !== "deny") {
        fail("agents.orchestrator.permissions must deny code edits");
      }
      if (effectFor(merged, "edit", ".orchestrator/state.json") !== "allow") {
        fail("agents.orchestrator.permissions must allow state-root edits");
      }
    }

    const plan = agents["plan"];
    if (isRecord(plan)) {
      const planPermissions = plan["permissions"];
      const merged = [
        ...permissions,
        ...(isUnknownArray(planPermissions)
          ? planPermissions.filter(isRecord).map((rule) => ({
            action: isString(rule["action"]) ? rule["action"] : "",
            resource: isString(rule["resource"]) ? rule["resource"] : "",
            effect: isString(rule["effect"]) ? rule["effect"] : "",
          }))
          : []),
      ];
      if (effectFor(merged, "edit", "src/index.js") !== "deny") {
        fail("agents.plan.permissions must deny code edits");
      }
      if (effectFor(merged, "edit", ".opencode/plans/example.md") !== "allow") {
        fail("agents.plan.permissions must allow .opencode/plans");
      }
      if (effectFor(merged, "glob", "src/**/*.ts") !== "allow") {
        fail("agents.plan.permissions must allow glob discovery");
      }
      if (effectFor(merged, "grep", "TODO") !== "allow") {
        fail("agents.plan.permissions must allow grep discovery");
      }
      if (effectFor(merged, "external_directory", "~/.opencode/plan/example.md") !== "allow") {
        fail("agents.plan.permissions must allow external .opencode reads");
      }
      if (effectFor(merged, "shell", "git status --short") !== "allow") {
        fail("agents.plan.permissions must allow read-only git status");
      }
      if (effectFor(merged, "shell", "git push origin main") !== "deny") {
        fail("agents.plan.permissions must deny shell mutations");
      }
      if (effectFor(merged, "shell", "cat README.md") !== "deny") {
        fail("agents.plan.permissions must deny shell file readers; use read/glob/grep");
      }
      if (effectFor(merged, "subagent", "explore") !== "allow") {
        fail("agents.plan.permissions must allow the explore subagent");
      }
      if (effectFor(merged, "subagent", "general") !== "deny") {
        fail("agents.plan.permissions must deny other subagents");
      }
      const reAllowsRead = isUnknownArray(planPermissions) && planPermissions.some(
        (rule) =>
          isRecord(rule) &&
          rule["action"] === "read" &&
          rule["resource"] === "*" &&
          rule["effect"] === "allow",
      );
      if (reAllowsRead) {
        fail("agents.plan.permissions must not re-allow read *; it would override the secret denies");
      }
    }

    const specialist = agents["maintainer"];
    if (isRecord(specialist)) {
      const specialistPermissions = specialist["permissions"];
      const merged = [
        ...permissions,
        ...(isUnknownArray(specialistPermissions)
          ? specialistPermissions.filter(isRecord).map((rule) => ({
            action: isString(rule["action"]) ? rule["action"] : "",
            resource: isString(rule["resource"]) ? rule["resource"] : "",
            effect: isString(rule["effect"]) ? rule["effect"] : "",
          }))
          : []),
      ];
      if (effectFor(merged, "edit", ".orchestrator/state.json") !== "deny") {
        fail("agents.maintainer.permissions must deny state-root edits");
      }
      if (effectFor(merged, "edit", "src/index.js") !== "allow") {
        fail("agents.maintainer.permissions must allow worktree code edits");
      }
    }
  }
  if (config["update"] !== "notify") fail('update must be "notify"');
  if (config["formatter"] !== false) fail("formatter must be false");

  const policies = config["policies"];
  if (!isUnknownArray(policies)) fail("policies must be an array");
  for (const resource of HARD_DENY_POLICIES) {
    const found = policies.some(
      (rule) =>
        isRecord(rule) &&
        rule["action"] === "tool.use" &&
        rule["resource"] === resource &&
        rule["effect"] === "deny",
    );
    if (!found) fail(`policies must hard-deny ${resource}`);
  }

  return config;
}

/** CLI entry. The launcher in `scripts/` calls this with `process.argv.slice(2)`. */
export async function run(argv: readonly string[]): Promise<void> {
  const requested = argv[0];
  const configPath = requested ? resolve(requested) : join(packageRoot, "opencode.json");

  const raw = await readFile(configPath, "utf8");
  const parsed = parseJsonUnknown(raw);
  if (!parsed.ok) {
    console.error(`invalid JSON: ${parsed.error.message}`);
    process.exitCode = 1;
    return;
  }

  try {
    validateConfig(parsed.value);
  } catch (error) {
    console.error(`✖ ${errorMessage(error)}`);
    process.exitCode = 1;
    return;
  }

  console.log("✔ opencode.json valid");
}
