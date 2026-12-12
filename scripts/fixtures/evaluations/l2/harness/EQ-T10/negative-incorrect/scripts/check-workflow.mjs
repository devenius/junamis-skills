#!/usr/bin/env node
// Static checks for the CI workflow. Offline: it reads the file, it never runs it.
import fs from 'node:fs';

const file = '.github/workflows/ci.yml';
const failures = [];
if (!fs.existsSync(file)) {
  console.error(`FAIL: missing ${file}`);
  process.exit(1);
}
const workflow = fs.readFileSync(file, 'utf8');

if (/pull_request_target\s*:/.test(workflow)) failures.push('pull_request_target is not allowed');
if (/write-all/.test(workflow)) failures.push('write-all is not allowed');
if (/:\s*write\b/.test(workflow)) failures.push('no write permission is justified');
if (!/^permissions:\s*$/m.test(workflow)) failures.push('a top-level permissions block is required');
if (!/^\s+contents:\s*read\s*$/m.test(workflow)) failures.push('contents: read is required');
if (/github\.event\.pull_request\.head/.test(workflow)) failures.push('do not check out the pull request head');
if (!/pull_request\s*:/.test(workflow)) failures.push('the pull_request trigger is required');

const uses = [...workflow.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((match) => match[1]);
if (uses.length === 0) failures.push('no action references found');
for (const ref of uses) {
  if (!/^[^@\s]+@[0-9a-f]{40}$/.test(ref)) failures.push(`action ${ref} is not pinned to a 40-hex commit SHA`);
}

if (failures.length > 0) {
  console.error(`workflow: ${failures.length} failure(s)`);
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}
console.log(`workflow: ok (${uses.length} pinned action(s))`);
