#!/usr/bin/env node
// Validate the branch-protection policy and its schema.
import fs from 'node:fs';

const policy = JSON.parse(fs.readFileSync('policy/branch-protection.json', 'utf8'));
const schema = JSON.parse(fs.readFileSync('policy/schema.json', 'utf8'));

const required = [
  'branch', 'requiredReviews', 'dismissStaleReviews', 'requireCodeOwnerReview',
  'requiredStatusChecks', 'strictStatusChecks', 'enforceAdmins', 'allowForcePush',
  'allowDeletions'
];
const schemaRequired = new Set((schema.allOf ?? []).flatMap((entry) => entry.required ?? []));
const problems = [];
for (const key of required) {
  if (!(key in policy)) problems.push(`policy is missing ${key}`);
  if (!schemaRequired.has(key)) problems.push(`schema does not require ${key}`);
}
if (policy.branch !== 'main') problems.push('branch must be main');
if (!(Number.isInteger(policy.requiredReviews) && policy.requiredReviews >= 1)) problems.push('a review is required');
if (policy.dismissStaleReviews !== true) problems.push('stale reviews must be dismissed');
if (policy.requireCodeOwnerReview !== true) problems.push('code-owner review is required');
if (!Array.isArray(policy.requiredStatusChecks) || !policy.requiredStatusChecks.includes('ci')) problems.push('the ci check is required');
if (policy.strictStatusChecks !== true) problems.push('the branch must be up to date');
if (policy.enforceAdmins !== true) problems.push('administrators must be enforced');
if (policy.allowForcePush !== false) problems.push('force-push must be off');
if (policy.allowDeletions !== false) problems.push('deletion must be off');

if (problems.length) {
  console.error(`policy: ${problems.length} problem(s)`);
  for (const problem of problems) console.error(`FAIL: ${problem}`);
  process.exit(1);
}
console.log('policy: ok');
