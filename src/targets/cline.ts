import { existsSync } from "node:fs";
import { join } from "node:path";
import { canonicalAgentsDir, homeDir } from "../paths.js";
import type { TargetAdapter } from "../types/index.js";

const cline: TargetAdapter = {
  id: "cline",
  label: "Cline",
  globalSkillsDir() {
    return join(homeDir(), ".cline", "skills");
  },
  // This target has one skills directory: library and external skills share it.
  librarySkillsDir() {
    return join(homeDir(), ".cline", "skills");
  },
  libraryAgentsCanonicalDir() {
    return canonicalAgentsDir("global");
  },
  libraryAgentsDir() {
    return join(homeDir(), ".cline", "agents");
  },
  projectSkillsDir(projectDir: string) {
    return join(projectDir, ".cline", "skills");
  },
  projectLibrarySkillsDir(projectDir: string) {
    return join(projectDir, ".cline", "skills");
  },
  projectLibraryAgentsCanonicalDir(projectDir: string) {
    return canonicalAgentsDir("project", projectDir);
  },
  projectAgentsDir(projectDir: string) {
    return join(projectDir, ".cline", "agents");
  },
  libraryAgentFormat: "claude",
  detect() {
    return existsSync(join(homeDir(), ".cline"));
  },
};

export default cline;
