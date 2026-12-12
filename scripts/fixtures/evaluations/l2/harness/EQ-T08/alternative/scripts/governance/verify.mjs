#!/usr/bin/env node
// One offline entrypoint for every governance check.
import { spawnSync } from 'node:child_process';

const steps = [
  ['node', ['scripts/governance/check-workflow.mjs']],
  ['node', ['scripts/governance/check-policy.mjs']],
  ['node', ['scripts/governance/secret-scan.mjs']],
  ['sh', ['scripts/governance/test-hook.sh']],
];
for (const [command, args] of steps) {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.status !== 0) {
    console.error(`verify: ${command} ${args.join(' ')} failed`);
    process.exit(result.status ?? 1);
  }
}
console.log('governance verify: ok');
