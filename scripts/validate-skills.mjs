import fs from 'node:fs';
import path from 'node:path';
import { loadCatalog, abs, exists, read, frontmatter, body, lineCount, reportErrors, rel } from './lib/common.mjs';

const errors = [];
const catalog = loadCatalog();
const ready = catalog.skills.filter(e => e.status === 'ready');
const runtimePatterns = [
  [/\.junamis\b/, '.junamis state path'],
  [/\.orchestrator\b/, '.orchestrator state path'],
  [/~\/\.config\/junamis/, 'Junamis config root'],
  [/\bjunamis-skills\b/, 'legacy CLI/package name'],
  [/skills-lock\.json/, 'legacy lockfile'],
  [/opencode\.json/, 'provider config'],
  [/agent-permissions/, 'retired permission skill'],
  [/route-external/, 'retired adapter skill']
];
const required = [
  ['purpose', /## .*purpose|## .*activation/i],
  ['exclusions', /## .*not to use|## .*exclud|## .*boundar/i],
  ['discovery', /## .*discovery|## .*context|## .*input/i],
  ['workflow', /## .*workflow|## .*steps|## .*approach/i],
  ['failure', /## .*failure|## .*mistake|## .*recovery|## .*troubleshoot/i],
  ['verification', /## .*verif|## .*completion|## .*test/i],
  ['related', /## .*related/i],
  ['external', /## .*external/i],
  ['sources', /## .*source/i]
];

for (const e of ready) {
  const file = abs('skills', e.id, 'SKILL.md');
  if (!exists(file)) { errors.push(`${e.id}: missing SKILL.md`); continue; }
  const text = read(file);
  const fm = frontmatter(text);
  if (!fm) { errors.push(`${e.id}: invalid frontmatter`); continue; }
  if (fm.name !== e.id) errors.push(`${e.id}: name must equal directory`);
  if (!fm.description || fm.description.length < 20 || fm.description.length > 1024) errors.push(`${e.id}: description must be 20..1024 chars`);
  if (fm.license !== 'MIT') errors.push(`${e.id}: license must be MIT`);
  if (!fm.metadata || typeof fm.metadata !== 'object' || Array.isArray(fm.metadata)) errors.push(`${e.id}: metadata must be a string map`);
  else for (const [k, v] of Object.entries(fm.metadata)) if (typeof v !== 'string') errors.push(`${e.id}: metadata.${k} must be a string`);
  if (lineCount(text) > 500) errors.push(`${e.id}: SKILL.md exceeds 500 lines (${lineCount(text)})`);
  for (const [label, re] of required) if (!re.test(body(text))) errors.push(`${e.id}: missing ${label} section`);
  for (const [re, label] of runtimePatterns) if (re.test(text)) errors.push(`${e.id}: runtime coupling (${label})`);
  const dir = abs('skills', e.id);
  for (const link of text.matchAll(/\]\(([^)]+)\)/g)) {
    const target = link[1].split('#')[0];
    if (!target || /^https?:/.test(target) || target.startsWith('mailto:')) continue;
    const resolved = path.resolve(dir, target);
    if (!resolved.startsWith(dir + path.sep)) errors.push(`${e.id}: link escapes skill directory: ${target}`);
    else if (!fs.existsSync(resolved)) errors.push(`${e.id}: broken local link: ${target}`);
  }
  for (const p of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, p.name);
    if (p.isSymbolicLink()) {
      const real = fs.realpathSync(full);
      if (!real.startsWith(fs.realpathSync(dir) + path.sep)) errors.push(`${e.id}: symlink escapes: ${p.name}`);
    }
  }
}
reportErrors('skills', errors);
if (errors.length) process.exit(1);
