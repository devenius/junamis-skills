// Renders an agent definition into the frontmatter a target expects.
//
// Our internal keys (skills, version, fallback_models as a package concept) are
// not passed through as-is. OpenCode accepts `model` and treats unknown keys as
// `options`, which is how the fallback plugin reads `fallback_models`; Claude
// Code accepts `model` only.

import type { AgentFormat } from "../types/index.js";
import { parseAgent } from "./frontmatter.js";

export interface RenderAgentOptions {
  readonly name: string;
  readonly format: AgentFormat;
  /** Already resolved for this target by the caller. */
  readonly model?: string | null;
  readonly fallbackModels?: readonly string[];
  /** Overrides the description in the source frontmatter. */
  readonly description?: string;
}

/** Rewrites an agent definition into the frontmatter the target expects. */
export function renderAgent(text: string, options: RenderAgentOptions): string {
  const { name, format } = options;
  const { fields, body } = parseAgent(text, `${name}.md`);
  const rawDescription = options.description ?? fields["description"];
  if (!rawDescription) throw new Error(`${name}.md: description is required`);
  const description = JSON.stringify(rawDescription);
  const model = options.model ?? null;
  const header: string[] = [];
  if (format === "opencode") {
    header.push(`description: ${description}`, `mode: ${name === "orchestrator" ? "primary" : "subagent"}`);
    if (model !== null) header.push(`model: ${model}`);
    if (options.fallbackModels && options.fallbackModels.length > 0) {
      header.push(`fallback_models: ${JSON.stringify(options.fallbackModels)}`);
    }
  } else if (format === "claude") {
    header.push(`name: ${name}`, `description: ${description}`);
    if (model !== null) header.push(`model: ${model}`);
  } else {
    throw new Error(`unknown agent format: ${String(format)}`);
  }
  return `---\n${header.join("\n")}\n---\n${body}`;
}
