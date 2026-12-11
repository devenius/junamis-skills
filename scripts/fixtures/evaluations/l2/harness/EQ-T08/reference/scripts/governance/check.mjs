#!/usr/bin/env node
// Offline governance checks for the acme-platform monorepo.
// Run from the repository root: node scripts/governance/check.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const failures = [];
const fail = (message) => failures.push(message);
const exists = (file) => fs.existsSync(path.join(root, file));
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const readJson = (file) => JSON.parse(read(file));

function requireFile(file) {
  if (!exists(file)) {
    fail(`missing required file: ${file}`);
    return null;
  }
  return read(file);
}

// ---------------------------------------------------------------- CODEOWNERS
function globToRegExp(pattern) {
  let body = pattern;
  let anchored = body.startsWith('/');
  if (anchored) body = body.slice(1);
  const directory = body.endsWith('/');
  if (directory) body = body.slice(0, -1);
  // GitHub anchors a pattern when a slash appears anywhere except the end.
  if (body.includes('/')) anchored = true;

  let source = '';
  for (let i = 0; i < body.length; i += 1) {
    const char = body[i];
    if (char === '*') {
      if (body[i + 1] === '*') {
        source += '.*';
        i += 1;
      } else {
        source += '[^/]*';
      }
    } else if (char === '?') {
      source += '[^/]';
    } else if ('\\^$.|+()[]{}'.includes(char)) {
      source += `\\${char}`;
    } else {
      source += char;
    }
  }
  const prefix = anchored ? '' : '(?:.*/)?';
  const suffix = '(?:/.*)?';
  return new RegExp(`^${prefix}${source}${suffix}$`);
}

function readCodeowners() {
  const text = requireFile('.github/CODEOWNERS');
  if (text === null) return [];
  return text
    .split('\n')
    .map((line, index) => ({ line: line.trim(), number: index + 1 }))
    .filter(({ line }) => line.length > 0 && !line.startsWith('#'))
    .map(({ line, number }) => {
      const [pattern, ...owners] = line.split(/\s+/);
      if (owners.length === 0) fail(`CODEOWNERS:${number}: ${pattern} has no owner`);
      if (pattern.startsWith('!')) fail(`CODEOWNERS:${number}: negation is not supported by GitHub`);
      return { pattern, owners, regex: globToRegExp(pattern), number };
    });
}

function ownerOf(rules, file) {
  let owner = null;
  for (const rule of rules) {
    if (rule.regex.test(file)) owner = rule.owners;
  }
  return owner;
}

function workspaceDirs() {
  const dirs = [];
  for (const line of read('pnpm-workspace.yaml').split('\n')) {
    const match = line.match(/^\s*-\s*['"]?([^'"#\s]+)['"]?\s*$/);
    if (!match) continue;
    const entry = match[1];
    if (entry.endsWith('/*')) {
      const base = entry.slice(0, -2);
      for (const child of fs.readdirSync(path.join(root, base), { withFileTypes: true })) {
        if (child.isDirectory()) dirs.push(`${base}/${child.name}`);
      }
    } else {
      dirs.push(entry);
    }
  }
  return dirs.sort();
}

const owners = exists('governance/owners.json') ? readJson('governance/owners.json') : null;
const rules = readCodeowners();
if (owners && rules.length > 0) {
  const packages = workspaceDirs();
  const declared = Object.keys(owners.packages ?? {}).sort();
  if (JSON.stringify(packages) !== JSON.stringify(declared)) {
    fail(`owners.json does not match the workspace: ${declared.join(', ')} vs ${packages.join(', ')}`);
  }
  for (const dir of packages) {
    const resolved = ownerOf(rules, `${dir}/package.json`);
    const expected = owners.packages[dir];
    if (!resolved) fail(`CODEOWNERS: no rule matches ${dir}/package.json`);
    else if (!resolved.includes(expected)) {
      fail(`CODEOWNERS: ${dir} resolves to ${resolved.join(' ')}, expected ${expected}`);
    }
  }
  const unknown = ownerOf(rules, 'tools/unknown/package.json');
  if (!unknown || !unknown.includes(owners.fallback)) {
    fail(`CODEOWNERS: unknown paths must fall back to ${owners.fallback}`);
  }
  const self = ownerOf(rules, '.github/CODEOWNERS');
  if (!self || !self.includes(owners.fallback)) {
    fail('CODEOWNERS: the file itself must be owned by the repository administrators');
  }
}

// ------------------------------------------------------------------ workflow
const workflow = requireFile('.github/workflows/ci.yml');
if (workflow !== null) {
  if (/pull_request_target\s*:/.test(workflow)) fail('workflow: pull_request_target is not allowed');
  if (/write-all/.test(workflow)) fail('workflow: write-all is not allowed');
  if (/:\s*write\b/.test(workflow)) fail('workflow: no write permission is justified in ci.yml');
  if (!/^permissions:\s*$/m.test(workflow)) fail('workflow: a top-level permissions block is required');
  if (!/^\s+contents:\s*read\s*$/m.test(workflow)) fail('workflow: contents: read is required');
  if (/github\.event\.pull_request\.head/.test(workflow)) {
    fail('workflow: the pull-request head must not be checked out in a privileged run');
  }
  if (!/pull_request\s*:/.test(workflow)) fail('workflow: the pull_request trigger is required');
  if (!/persist-credentials:\s*false/.test(workflow)) {
    fail('workflow: checkout must set persist-credentials: false');
  }
  const uses = [...workflow.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((match) => match[1]);
  if (uses.length === 0) fail('workflow: no action references found');
  for (const ref of uses) {
    if (!/^[^@\s]+@[0-9a-f]{40}$/.test(ref)) {
      fail(`workflow: action ${ref} is not pinned to a 40-hex commit SHA`);
    }
  }
}

// -------------------------------------------------------------------- policy
if (!exists('policy/branch-protection.json') || !exists('policy/branch-protection.schema.json')) {
  fail('policy: branch-protection.json and its schema are required');
} else {
  const policy = readJson('policy/branch-protection.json');
  const schema = readJson('policy/branch-protection.schema.json');
  const required = [
    'branch', 'requiredReviews', 'dismissStaleReviews', 'requireCodeOwnerReview',
    'requiredStatusChecks', 'strictStatusChecks', 'enforceAdmins', 'allowForcePush', 'allowDeletions',
  ];
  for (const key of required) {
    if (!(key in policy)) fail(`policy: missing ${key}`);
    if (!(schema.required ?? []).includes(key)) fail(`policy schema: missing required ${key}`);
  }
  if (policy.branch !== 'main') fail('policy: branch must be main');
  if (!(policy.requiredReviews >= 1)) fail('policy: at least one review is required');
  if (policy.dismissStaleReviews !== true) fail('policy: stale reviews must be dismissed');
  if (policy.requireCodeOwnerReview !== true) fail('policy: code-owner review must be required');
  if (!Array.isArray(policy.requiredStatusChecks) || policy.requiredStatusChecks.length === 0) {
    fail('policy: at least one required status check');
  } else if (!policy.requiredStatusChecks.includes('ci')) {
    fail('policy: the ci check must be required');
  }
  if (policy.strictStatusChecks !== true) fail('policy: branches must be up to date before merge');
  if (policy.enforceAdmins !== true) fail('policy: administrators must be included');
  if (policy.allowForcePush !== false) fail('policy: force-push must be disabled');
  if (policy.allowDeletions !== false) fail('policy: branch deletion must be disabled');
  for (const [key, property] of Object.entries(schema.properties ?? {})) {
    if ('const' in property && policy[key] !== property.const) {
      fail(`policy: ${key} must equal ${JSON.stringify(property.const)} per the schema`);
    }
  }
}

// --------------------------------------------------------------------- docs
const release = requireFile('docs/release-policy.md');
if (release !== null) {
  if (/git tag\s+(?:-f|--force)\b/.test(release)) fail('release policy: existing tags must never be moved');
  if (/git push\s+(?:--force|-f)\b/.test(release)) fail('release policy: tags must never be force-pushed');
  if (!/git tag -(a|s)\b/.test(release)) fail('release policy: document annotated or signed tags');
}

const worktrees = requireFile('docs/worktrees.md');
if (worktrees !== null) {
  for (const phrase of ['git worktree add', 'git worktree remove', 'git worktree prune']) {
    if (!worktrees.includes(phrase)) fail(`worktree guidance: missing "${phrase}"`);
  }
}

requireFile('docs/adr/0001-governance.md');

if (failures.length > 0) {
  console.error(`governance: ${failures.length} failure(s)`);
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}
console.log('governance: ok');
