// Verifies a sandbox profile: marker present, marker key set, and exactly one
// unrestricted permission rule. It never treats a normal checkout as valid.

import { resolve } from "node:path";
import { homeDir } from "../paths.js";
import { sandboxState } from "../sandbox.js";

function fail(message: string): void {
  console.error(`✖ ${message}`);
  process.exitCode = 1;
}

export async function run(argv: readonly string[]): Promise<void> {
  const index = argv.indexOf("--dir");
  const dir = index >= 0 ? resolve(argv[index + 1] ?? "") : process.cwd();
  if (dir === resolve(homeDir(), ".config", "opencode")) {
    fail("refusing to validate the global OpenCode config as a sandbox");
    return;
  }
  const state = await sandboxState(dir);
  if (!state.marker) fail(`missing marker ${dir}/.junamis/sandbox.json`);
  if (state.profile !== "sandbox") fail(`${state.configPath} must set _junamis_profile to "sandbox"`);
  if (!state.unrestricted) {
    fail(`${state.configPath} permissions must be exactly [{action:"*",resource:"*",effect:"allow"}]`);
  }
  if (process.exitCode) return;
  console.log(`✔ sandbox profile valid: ${dir}`);
}
