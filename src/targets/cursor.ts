import { existsSync } from "node:fs";
import { join } from "node:path";
import { canonicalAgentsDir, homeDir } from "../paths.js";
import type { TargetAdapter } from "../types/index.js";

// Best-effort paths; verify against the agent's current documentation before relying on them.
const cursor: TargetAdapter = {
  id: "cursor",
  label: "Cursor",
  globalSkillsDir() {
    return join(homeDir(), ".cursor", "skills");
  },
  // This target has one skills directory: library and external skills share it.
  librarySkillsDir() {
    return join(homeDir(), ".cursor", "skills");
  },
  libraryAgentsCanonicalDir() {
    return canonicalAgentsDir("global");
  },
  libraryAgentsDir() {
    return join(homeDir(), ".cursor", "agents");
  },
  projectSkillsDir(projectDir: string) {
    return join(projectDir, ".cursor", "skills");
  },
  projectLibrarySkillsDir(projectDir: string) {
    return join(projectDir, ".cursor", "skills");
  },
  projectLibraryAgentsCanonicalDir(projectDir: string) {
    return canonicalAgentsDir("project", projectDir);
  },
  projectAgentsDir(projectDir: string) {
    return join(projectDir, ".cursor", "agents");
  },
  libraryAgentFormat: "claude",
  detect() {
    return existsSync(join(homeDir(), ".cursor"));
  },
};

export default cursor;
