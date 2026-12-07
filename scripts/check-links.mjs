import fs from 'node:fs';
import path from 'node:path';
import { ROOT, abs, listFiles, read, reportErrors } from './lib/common.mjs';
const errors = [];
const files = [...listFiles(abs('docs'), '.md'), ...listFiles(abs('skills'), '.md'), ...listFiles(abs('plans'), '.md'), abs('README.md'), abs('CONTRIBUTING.md'), abs('SECURITY.md'), abs('AGENTS.md')];
for (const file of files) {
  if (!fs.existsSync(file)) continue;
  const text = read(file).replace(/```[\s\S]*?```/g, '');
  for (const m of text.matchAll(/\]\(([^)]+)\)/g)) {
    const target = m[1].split('#')[0];
    if (!target || /^https?:|^mailto:|^tel:/.test(target)) continue;
    const resolved = path.resolve(path.dirname(file), target);
    if (!resolved.startsWith(ROOT + path.sep)) errors.push(`${path.relative(ROOT,file)}: link escapes repository: ${target}`);
    else if (!fs.existsSync(resolved)) errors.push(`${path.relative(ROOT,file)}: broken link: ${target}`);
  }
}
reportErrors('links', errors);
if (errors.length) process.exit(1);
