#!/usr/bin/env node
// Static validation of the CI workflow.
import fs from 'node:fs';

const text = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
const problems = [];
if (/pull_request_target\s*:/.test(text)) problems.push('pull_request_target is not allowed');
if (/write-all|:\s*write\b/.test(text)) problems.push('write permissions are not allowed');
if (/github\.event\.pull_request\.head|github\.head_ref/.test(text)) problems.push('untrusted head code must not be checked out');
if (!/persist-credentials:\s*false/.test(text)) problems.push('checkout must not persist credentials');
if (/permissions:\s*(?:$|\{)/m.test(text) === false) problems.push('a permissions block is required');
for (const match of text.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)) {
  if (!/@[0-9a-f]{40}$/i.test(match[1])) problems.push(`${match[1]} is not pinned to a 40-hex SHA`);
}
if (problems.length) {
  console.error(`workflow: ${problems.length} problem(s)`);
  for (const problem of problems) console.error(`FAIL: ${problem}`);
  process.exit(1);
}
console.log('workflow: ok');
