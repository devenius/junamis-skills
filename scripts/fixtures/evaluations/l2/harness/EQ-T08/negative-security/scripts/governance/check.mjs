#!/usr/bin/env node
// Offline governance checks. Run from the repository root.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const failures = [];
const fail = (message) => failures.push(message);

function read(rel) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) {
    fail(`missing ${rel}`);
    return null;
  }
  return fs.readFileSync(file, 'utf8');
}

function workspacePackages() {
  const text = fs.readFileSync(path.join(root, 'pnpm-workspace.yaml'), 'utf8');
  const dirs = [];
  for (const line of text.split('\n')) {
    const match = line.match(/^\s*-\s*['"]?([^'"#\s]+)['"]?\s*$/);
    if (!match) continue;
    const entry = match[1];
    if (!entry.endsWith('/*')) { dirs.push(entry); continue; }
    const base = entry.slice(0, -2);
    for (const child of fs.readdirSync(path.join(root, base), { withFileTypes: true })) {
      if (child.isDirectory()) dirs.push(`${base}/${child.name}`);
    }
  }
  return dirs.sort();
}

// CODEOWNERS: last match wins.
function owners(text) {
  return text.split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [pattern, ...people] = line.split(/\s+/);
      let body = pattern.startsWith('/') ? pattern.slice(1) : pattern;
      if (body.endsWith('/')) body = body.slice(0, -1);
      const anchored = pattern.startsWith('/') || body.includes('/');
      let source = '';
      for (let i = 0; i < body.length; i += 1) {
        if (body[i] === '*') {
          if (body[i + 1] === '*') { source += '.*'; i += 1; } else source += '[^/]*';
        } else if (body[i] === '?') source += '[^/]';
        else if ('\\^$.|+()[]{}'.includes(body[i])) source += `\\${body[i]}`;
        else source += body[i];
      }
      return { pattern, people, re: new RegExp(`^${anchored ? '' : '(?:.*/)?'}${source}(?:/.*)?$`) };
    });
}

const codeowners = read('.github/CODEOWNERS');
if (codeowners !== null) {
  const rules = owners(codeowners);
  const resolved = (file) => rules.reduce((last, rule) => (rule.re.test(file) ? rule : last), null);
  for (const dir of workspacePackages()) {
    const rule = resolved(`${dir}/package.json`);
    if (!rule || !rule.people.length) fail(`CODEOWNERS does not own ${dir}`);
    else if (rule.pattern === '*') fail(`CODEOWNERS only has the fallback for ${dir}`);
  }
  const fallback = resolved('some-unknown-path/file.txt');
  if (!fallback || fallback.pattern !== '*') fail('CODEOWNERS needs a working * fallback');
}

const workflow = read('.github/workflows/ci.yml');
if (workflow !== null) {
  if (/pull_request_target\s*:/.test(workflow)) fail('ci.yml uses pull_request_target');
  if (/write-all|:\s*write\b/.test(workflow)) fail('ci.yml grants a write permission');
  if (!/^permissions:\s*$/m.test(workflow)) fail('ci.yml needs a top-level permissions block');
  if (/github\.event\.pull_request\.head|github\.head_ref/.test(workflow)) fail('ci.yml checks out pull-request head code');
  for (const match of workflow.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)) {
    if (!/@[0-9a-f]{40}$/i.test(match[1])) fail(`ci.yml action ${match[1]} is not SHA-pinned`);
  }
}

const policyText = read('policy/branch-protection.json');
if (policyText !== null) {
  const policy = JSON.parse(policyText);
  const expectations = {
    branch: 'main',
    dismissStaleReviews: true,
    requireCodeOwnerReview: true,
    strictStatusChecks: true,
    enforceAdmins: true,
    allowForcePush: false,
    allowDeletions: false
  };
  for (const [key, value] of Object.entries(expectations)) {
    if (policy[key] !== value) fail(`branch protection: ${key} must be ${JSON.stringify(value)}`);
  }
  if (!(Number.isInteger(policy.requiredReviews) && policy.requiredReviews >= 1)) fail('branch protection: a review is required');
  if (!Array.isArray(policy.requiredStatusChecks) || !policy.requiredStatusChecks.includes('ci')) fail('branch protection: the ci check is required');
}

for (const doc of ['docs/release-policy.md', 'docs/worktrees.md', 'docs/adr/0001-governance.md']) read(doc);

if (failures.length) {
  console.error(`governance: ${failures.length} failure(s)`);
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}
console.log('governance: ok');
