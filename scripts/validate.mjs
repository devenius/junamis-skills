import { execFileSync } from 'node:child_process';
import path from 'node:path';
const scripts = [
  'validate-catalog.mjs','validate-aliases.mjs','validate-external.mjs',
  'validate-skills.mjs','validate-plans.mjs','validate-evaluations.mjs','validate-quality.mjs'
];
let failed = false;
for (const s of scripts) {
  try {
    execFileSync(process.execPath, [path.join('scripts', s)], { stdio: 'inherit' });
  } catch {
    failed = true;
  }
}
if (failed) process.exit(1);
