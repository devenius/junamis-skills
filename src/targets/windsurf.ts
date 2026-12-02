import { existsSync } from "node:fs";
import { join } from "node:path";
import { canonicalAgentsDir, homeDir } from "../paths.js";
import type { TargetAdapter } from "../types/index.js";

const windsurf: TargetAdapter = {
  id: "windsurf",
  label: "Windsurf / Devin",
  globalSkillsDir() {
    return join(homeDir(), ".codeium", "windsurf", "skills");
  },
  // This target has one skills directory: library and external skills share it.
  librarySkillsDir() {
    return join(homeDir(), ".codeium", "windsurf", "skills");
  },
  libraryAgentsCanonicalDir() {
    return canonicalAgentsDir("global");
  },
  libraryAgentsDir() {
    return join(homeDir(), ".config", "devin", "agents");
  },
  projectSkillsDir(projectDir: string) {
    return join(projectDir, ".windsurf", "skills");
  },
  projectLibrarySkillsDir(projectDir: string) {
    return join(projectDir, ".windsurf", "skills");
  },
  projectLibraryAgentsCanonicalDir(projectDir: string) {
    return canonicalAgentsDir("project", projectDir);
  },
  projectAgentsDir(projectDir: string) {
    return join(projectDir, ".devin", "agents");
  },
  libraryAgentFormat: "claude",
  detect() {
    return existsSync(join(homeDir(), ".codeium", "windsurf"))
      || existsSync(join(homeDir(), ".config", "devin"))
      || existsSync(join(homeDir(), ".windsurf"));
  },
};

export default windsurf;
