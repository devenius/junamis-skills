import { abs, exists, listFiles, read, reportErrors } from './lib/common.mjs';
const errors = [];
const forbidden = ['src','bin','library','test','opencode.json','junamis-skills.yml','CLAUDE.md','skills-lock.json','.npmrc.example','tsconfig.json','tsconfig.build.json','tsconfig.types.json','eslint.config.js','pnpm-workspace.yaml','.github/workflows/publish.yml','.github/workflows/release.yml','.github/workflows/ci.yml','schemas/opencode.restrictions.schema.json'];
for (const p of forbidden) if (exists(abs(p))) errors.push(`forbidden legacy path exists: ${p}`);
const allow = new Set(['catalog/aliases.yaml']);
const patterns = [
  [/\.junamis\b/, '.junamis state path'],
  [/\.orchestrator\b/, '.orchestrator state path'],
  [/~\/\.config\/junamis/, 'Junamis config root'],
  [/skills-lock\.json/, 'legacy lockfile'],
  [/junamis-orchestrator/, 'legacy orchestrator CLI'],
];
for (const file of [...listFiles(abs('skills'), '.md'), ...listFiles(abs('plans'), '.md'), ...listFiles(abs('catalog'), '.yaml')]) {
  if (!exists(file)) continue;
  const rel = file.replace(abs('') + '/','');
  if (allow.has(rel)) continue;
  const text = read(file);
  for (const [re,label] of patterns) if (re.test(text)) errors.push(`${rel}: ${label}`);
}
reportErrors('no-runtime', errors);
if (errors.length) process.exit(1);
