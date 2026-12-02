// Optional per-agent settings. A user file may override the package defaults:
// model and fallback chain, enabled/disabled, a custom body, and routing.

/** One agent's optional overrides. */
export interface AgentSetting {
  readonly model?: string | Readonly<Record<string, string>>;
  readonly fallback_models?: readonly string[];
  readonly enabled?: boolean;
  readonly extends?: string;
  readonly source?: string;
  readonly description?: string;
  readonly skills?: readonly string[];
}

/** The shape of `agents.json`, globally or per project. */
export interface AgentSettingsFile {
  readonly schema_version?: number;
  readonly agents?: Readonly<Record<string, AgentSetting>>;
  readonly routing?: Readonly<Record<string, string>>;
}

/** Which layer supplied an agent's effective values. */
export type AgentSettingsSource = "default" | "global" | "project";

/** One agent after defaults and user files are merged. */
export interface EffectiveAgent {
  readonly name: string;
  readonly enabled: boolean;
  readonly description: string;
  readonly skills: readonly string[];
  readonly model: string | Readonly<Record<string, string>> | null;
  readonly fallback_models: readonly string[];
  readonly source: AgentSettingsSource;
  /** The Markdown the target renders. Includes frontmatter. */
  readonly text: string;
  readonly builtin: boolean;
}

/** One settings file that contributed to the effective map. */
export interface AgentSettingsFileRef {
  readonly path: string;
  readonly sha256: string;
}

/** The merged result the installer and the state engine read. */
export interface LoadedAgentSettings {
  readonly effective: Readonly<Record<string, EffectiveAgent>>;
  readonly routing: Readonly<Record<string, string>>;
  readonly files: readonly AgentSettingsFileRef[];
  readonly fingerprint: string;
}
